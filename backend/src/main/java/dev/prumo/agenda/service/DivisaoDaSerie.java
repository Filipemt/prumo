package dev.prumo.agenda.service;

import dev.prumo.agenda.model.DadosDoEvento;
import dev.prumo.agenda.model.Evento;
import dev.prumo.agenda.model.Horario;
import dev.prumo.agenda.model.Repeticao;
import dev.prumo.conta.service.UsoDaAgendaException;
import dev.prumo.conta.service.UsoDaAgendaException.Motivo;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Editar "este e os seguintes". O Google não divide uma série: cria-se a nova e só depois se
 * encerra a antiga, para nenhuma falha no meio apagar o que ainda não foi recriado.
 */
final class DivisaoDaSerie {

  private static final Logger LOG = LoggerFactory.getLogger(DivisaoDaSerie.class);

  /** Até onde se procuram ocorrências excluídas: uma série sem fim não tem última. */
  private static final int ANOS_DE_EXCLUSOES = 5;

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
  private final EventoDoGoogle serie;
  private final Horario lugar;
  private final boolean horarioMantido;

  /** {@code alvo} é a ocorrência escolhida, a primeira das que mudam. */
  DivisaoDaSerie(
      AgendaDoUsuario agenda, EventoDoGoogle serie, EventoDoGoogle alvo, DadosDoEvento dados) {
    this.agenda = agenda;
    this.serie = serie;
    this.lugar = HorariosDaSerie.lugar(serie, alvo);
    this.horarioMantido = dados.horario().equals(HorariosDaSerie.de(alvo));
  }

  Evento dividir(DadosDoEvento dados, Repeticao atual, boolean mudou) {
    Repeticao repeticao = mudou ? dados.repeticao() : atual;
    boolean repete = repeticao != Repeticao.NAO_REPETE;
    // Sem mudança de horário, a série continua no lugar dela, mesmo que a escolhida esteja movida.
    Horario comeco = horarioMantido && repete ? lugar : dados.horario();
    var corpo = herdado();
    corpo.putAll(CorpoDoEvento.de(dados).semNulos());
    corpo.horario(comeco);
    corpo.semNulos();
    if (repete) {
      corpo.put("recurrence", regras(comeco, repeticao, mudou));
    }
    // O id vai daqui: se a resposta do Google se perder, ainda dá para apagar a série nova.
    String novaId = UUID.randomUUID().toString().replace("-", "");
    corpo.put("id", novaId);

    EventoDoGoogle gravado;
    try {
      gravado = agenda.inserir(corpo);
      if (!comeco.equals(dados.horario())) {
        gravado = ajustarEscolhida(novaId, comeco, dados);
      }
    } catch (RuntimeException falha) {
      // A antiga ainda está inteira.
      apagar(novaId);
      throw falha;
    }
    try {
      encerrar();
    } catch (RuntimeException falha) {
      if (antigaIntacta()) {
        apagar(novaId);
      }
      throw falha;
    }
    return TraducaoDeEventos.traduzir(gravado, repeticao);
  }

  /** As linhas da série nova, sem as ocorrências que já tinham sido excluídas. */
  private List<String> regras(Horario comeco, Repeticao repeticao, boolean mudou) {
    List<EventoDoGoogle> ocorrencias =
        agenda.ocorrencias(serie.id(), lugar.comeco().plusYears(ANOS_DE_EXCLUSOES));
    long antes =
        ocorrencias.stream()
            .filter(o -> HorariosDaSerie.lugar(serie, o).comeco().isBefore(lugar.comeco()))
            .count();
    List<Horario> excluidas =
        ocorrencias.stream()
            .filter(o -> "cancelled".equals(o.status()))
            .map(o -> HorariosDaSerie.lugar(serie, o))
            .filter(o -> !o.comeco().isBefore(lugar.comeco()))
            .toList();
    List<String> herdadas = RegrasDaSerie.aPartirDe(serie.recurrence(), lugar, antes);
    List<String> linhas =
        mudou
            ? Stream.concat(
                    RegrasDaSerie.nova(repeticao).stream(),
                    herdadas.stream().filter(RegrasDaSerie::excluiDatas))
                .toList()
            : herdadas;
    return RegrasDaSerie.movida(
        RegrasDaSerie.excluindo(linhas, excluidas), lugar, comeco, repeticao);
  }

  /** A escolhida fica no horário enviado, como ocorrência própria da série nova. */
  private EventoDoGoogle ajustarEscolhida(String novaId, Horario comeco, DadosDoEvento dados) {
    EventoDoGoogle primeira =
        agenda.ocorrencias(novaId, comeco.comeco().plusDays(1)).stream()
            .filter(o -> HorariosDaSerie.lugar(comeco, o.originalStartTime()).equals(comeco))
            .findFirst()
            .orElseThrow(() -> new UsoDaAgendaException(Motivo.GOOGLE_INDISPONIVEL));
    return agenda.alterar(primeira.id(), CorpoDoEvento.de(dados));
  }

  private CorpoDoEvento herdado() {
    var original = agenda.buscarCompleto(serie.id()).orElseThrow(EventoNaoEncontradoException::new);
    var corpo = new CorpoDoEvento();
    HERDADOS.stream()
        .filter(original::containsKey)
        .forEach(campo -> corpo.put(campo, original.get(campo)));
    return corpo;
  }

  /** Da primeira em diante não sobra nada na antiga: ela sai. */
  private void encerrar() {
    if (lugar.comeco().isEqual(HorariosDaSerie.de(serie).comeco())) {
      agenda.excluir(serie.id());
    } else {
      agenda.alterar(
          serie.id(),
          CorpoDoEvento.repeticao(RegrasDaSerie.encerradaAntes(serie.recurrence(), lugar)));
    }
  }

  /** Só com certeza: na dúvida ficam as duas, que o dono vê e apaga, em vez de nenhuma. */
  private boolean antigaIntacta() {
    try {
      return agenda
          .buscar(serie.id())
          .map(agora -> serie.recurrence().equals(agora.recurrence()))
          .orElse(false);
    } catch (RuntimeException e) {
      return false;
    }
  }

  private void apagar(String novaId) {
    try {
      agenda.excluir(novaId);
    } catch (EventoNaoEncontradoException nuncaFoiCriada) {
      // Nada a desfazer.
    } catch (RuntimeException e) {
      LOG.warn("A série nova não pôde ser desfeita no Google Agenda");
    }
  }
}
