package dev.prumo.agenda.service;

import dev.prumo.agenda.model.Alcance;
import dev.prumo.agenda.model.DadosDoEvento;
import dev.prumo.agenda.model.Evento;
import dev.prumo.agenda.model.Horario;
import dev.prumo.agenda.model.Repeticao;
import dev.prumo.comum.CamposInvalidosException;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Editar e excluir um evento repetido, no alcance escolhido. */
final class EscritaDeSerie {

  private static final Logger LOG = LoggerFactory.getLogger(EscritaDeSerie.class);

  /** O que a série nova herda da antiga e o Prumo não edita. */
  private static final List<String> HERDADOS =
      List.of(
          "attendees",
          "reminders",
          "conferenceData",
          "attachments",
          "visibility",
          "transparency",
          "guestsCanInviteOthers",
          "guestsCanModify",
          "guestsCanSeeOtherGuests",
          "anyoneCanAddSelf",
          "extendedProperties",
          "source");

  private final AgendaDoUsuario agenda;
  private final EventoDoGoogle alvo;
  private final EventoDoGoogle serie;
  private final Alcance alcance;

  private EscritaDeSerie(
      AgendaDoUsuario agenda, EventoDoGoogle alvo, EventoDoGoogle serie, Alcance alcance) {
    this.agenda = agenda;
    this.alvo = alvo;
    this.serie = serie;
    this.alcance = alcance;
  }

  /** {@code alvo} é uma ocorrência ou a própria série. */
  static EscritaDeSerie de(AgendaDoUsuario agenda, EventoDoGoogle alvo, Alcance pedido) {
    if (pedido == null) {
      throw recusa("alcance", "Informe o que mudar: somente este, este e os seguintes ou todos.");
    }
    if (alvo.recurringEventId() == null) {
      if (pedido != Alcance.TODOS) {
        throw recusa("alcance", "Escolha uma ocorrência para mudar só uma parte da série.");
      }
      return new EscritaDeSerie(agenda, alvo, alvo, pedido);
    }
    EventoDoGoogle serie =
        agenda.buscar(alvo.recurringEventId()).orElseThrow(EventoNaoEncontradoException::new);
    // Da primeira em diante é a série inteira: encerrá-la antes não deixaria ocorrência alguma.
    boolean tudo =
        pedido == Alcance.ESTE_E_SEGUINTES
            && lugar(serie, alvo).comeco().isEqual(horario(serie).comeco());
    return new EscritaDeSerie(agenda, alvo, serie, tudo ? Alcance.TODOS : pedido);
  }

  void excluir() {
    switch (alcance) {
      case SOMENTE_ESTE -> agenda.excluir(alvo.id());
      case TODOS -> agenda.excluir(serie.id());
      case ESTE_E_SEGUINTES -> encerrar();
    }
  }

  Evento editar(DadosDoEvento dados) {
    Repeticao atual = RegraDeRepeticao.de(serie.recurrence());
    // Repetir a mesma escolha não é mudar: regravar a regra perderia a data final dela.
    boolean mudou = dados.repeticao() != null && dados.repeticao() != atual;
    return switch (alcance) {
      case SOMENTE_ESTE -> somenteEste(dados, atual, mudou);
      case TODOS -> todos(dados, atual, mudou);
      case ESTE_E_SEGUINTES -> seguintes(dados, atual, mudou);
    };
  }

  private Evento somenteEste(DadosDoEvento dados, Repeticao atual, boolean mudou) {
    if (mudou) {
      throw recusa("repeticao", "Para mudar a repetição, escolha este e os seguintes ou todos.");
    }
    return TraducaoDeEventos.traduzir(agenda.alterar(alvo.id(), CorpoDoEvento.de(dados)), atual);
  }

  private Evento todos(DadosDoEvento dados, Repeticao atual, boolean mudou) {
    var corpo = CorpoDoEvento.de(dados);
    Horario antes = horario(serie);
    Horario depois = antes;
    if (dados.horario().equals(horario(alvo))) {
      corpo.keySet().removeAll(List.of("start", "end"));
    } else {
      depois = HorariosDaSerie.deslocada(antes, horario(alvo), dados.horario());
      corpo.horario(depois);
    }
    List<String> regras =
        mudou
            ? RegrasDaSerie.nova(dados.repeticao())
            : RegrasDaSerie.movida(serie.recurrence(), antes, depois, simples(atual));
    if (!regras.equals(serie.recurrence())) {
      corpo.put("recurrence", regras);
    }
    return TraducaoDeEventos.traduzir(
        agenda.alterar(serie.id(), corpo), mudou ? dados.repeticao() : atual);
  }

  /** O Google não divide uma série: cria-se a nova e encerra-se a antiga antes dela. */
  private Evento seguintes(DadosDoEvento dados, Repeticao atual, boolean mudou) {
    Horario lugar = lugar(serie, alvo);
    Horario depois = dados.horario().equals(horario(alvo)) ? lugar : dados.horario();
    var corpo = herdado();
    corpo.putAll(CorpoDoEvento.de(dados).semNulos());
    corpo.horario(depois);
    corpo.semNulos();
    List<String> regras =
        mudou ? RegrasDaSerie.nova(dados.repeticao()) : continuacao(lugar, depois, atual);
    if (!regras.isEmpty()) {
      corpo.put("recurrence", regras);
    }
    // A nova vem primeiro: se ela falhar, nada foi apagado.
    EventoDoGoogle nova = agenda.inserir(corpo);
    try {
      encerrar();
    } catch (RuntimeException falha) {
      desfazer(nova.id());
      throw falha;
    }
    return TraducaoDeEventos.traduzir(nova, mudou ? dados.repeticao() : atual);
  }

  private List<String> continuacao(Horario lugar, Horario depois, Repeticao atual) {
    long antes =
        RegrasDaSerie.contada(serie.recurrence())
            ? agenda.ocorrencias(serie.id()).stream()
                .filter(o -> lugar(serie, o).comeco().isBefore(lugar.comeco()))
                .count()
            : 0;
    return RegrasDaSerie.movida(
        RegrasDaSerie.aPartirDe(serie.recurrence(), lugar, antes), lugar, depois, simples(atual));
  }

  private CorpoDoEvento herdado() {
    var original = agenda.buscarCompleto(serie.id()).orElseThrow(EventoNaoEncontradoException::new);
    var corpo = new CorpoDoEvento();
    HERDADOS.stream()
        .filter(original::containsKey)
        .forEach(campo -> corpo.put(campo, original.get(campo)));
    return corpo;
  }

  private void encerrar() {
    agenda.alterar(
        serie.id(),
        CorpoDoEvento.repeticao(
            RegrasDaSerie.encerradaAntes(serie.recurrence(), lugar(serie, alvo))));
  }

  /**
   * Só apaga a série nova se a antiga continua inteira; na dúvida, ficam as duas, que o dono vê e
   * apaga, em vez de nenhuma.
   */
  private void desfazer(String novaId) {
    try {
      boolean intacta =
          agenda
              .buscar(serie.id())
              .map(agora -> serie.recurrence().equals(agora.recurrence()))
              .orElse(true);
      if (intacta) {
        agenda.excluir(novaId);
      }
    } catch (RuntimeException e) {
      LOG.warn("A série nova não pôde ser desfeita no Google Agenda");
    }
  }

  private static boolean simples(Repeticao repeticao) {
    return repeticao != Repeticao.PERSONALIZADA;
  }

  private static Horario horario(EventoDoGoogle evento) {
    return TraducaoDeEventos.horario(evento.start(), evento.end());
  }

  private static Horario lugar(EventoDoGoogle serie, EventoDoGoogle ocorrencia) {
    return HorariosDaSerie.lugar(horario(serie), ocorrencia.originalStartTime());
  }

  private static CamposInvalidosException recusa(String campo, String mensagem) {
    return new CamposInvalidosException(Map.of(campo, mensagem));
  }
}
