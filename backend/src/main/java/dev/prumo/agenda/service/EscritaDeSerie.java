package dev.prumo.agenda.service;

import dev.prumo.agenda.model.Alcance;
import dev.prumo.agenda.model.DadosDoEvento;
import dev.prumo.agenda.model.Evento;
import dev.prumo.agenda.model.Horario;
import dev.prumo.agenda.model.Repeticao;
import dev.prumo.comum.CamposInvalidosException;
import java.util.List;
import java.util.Map;

/** Editar e excluir um evento repetido, no alcance escolhido. */
final class EscritaDeSerie {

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
    return new EscritaDeSerie(agenda, alvo, serie, pedido);
  }

  /** Da primeira em diante é a série inteira. */
  private boolean daPrimeira() {
    return HorariosDaSerie.lugar(serie, alvo).comeco().isEqual(HorariosDaSerie.de(serie).comeco());
  }

  void excluir() {
    switch (alcance) {
      case SOMENTE_ESTE -> agenda.excluir(alvo.id());
      case TODOS -> agenda.excluir(serie.id());
      case ESTE_E_SEGUINTES -> {
        // Encerrar antes da primeira não deixaria ocorrência alguma.
        if (daPrimeira()) {
          agenda.excluir(serie.id());
        } else {
          encerrar();
        }
      }
    }
  }

  Evento editar(DadosDoEvento dados) {
    Repeticao atual = RegraDeRepeticao.de(serie.recurrence());
    // Repetir a mesma escolha não é mudar: regravar a regra perderia a data final dela.
    boolean mudou = dados.repeticao() != null && dados.repeticao() != atual;
    return switch (alcance) {
      case SOMENTE_ESTE -> somenteEste(dados, atual, mudou);
      case TODOS -> todos(dados, atual, mudou);
      case ESTE_E_SEGUINTES ->
          // Alterar a série inteira no lugar, só se a escolhida é a primeira, não está movida e
          // nada muda de horário nem de regra.
          !mudou && daPrimeira() && !movida() && mantido(dados)
              ? todos(dados, atual, false)
              : new DivisaoDaSerie(agenda, serie, alvo).dividir(dados, atual, mudou);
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
    Horario antes = HorariosDaSerie.de(serie);
    Horario depois = antes;
    // Como em este e os seguintes, a série recebe só o que o dono mudou na escolhida.
    if (!mantido(dados)) {
      Horario atualDaEscolhida = HorariosDaSerie.de(alvo);
      Horario lugar =
          alvo.recurringEventId() == null ? atualDaEscolhida : HorariosDaSerie.lugar(serie, alvo);
      depois =
          HorariosDaSerie.deslocada(
              antes, lugar, HorariosDaSerie.comMudancas(lugar, atualDaEscolhida, dados.horario()));
    }
    if (depois.equals(antes)) {
      corpo.keySet().removeAll(List.of("start", "end"));
    } else {
      corpo.horario(depois);
    }
    List<String> regras =
        mudou
            ? RegrasDaSerie.nova(dados.repeticao())
            : RegrasDaSerie.movida(serie.recurrence(), antes, depois, atual, false);
    if (!regras.equals(serie.recurrence())) {
      corpo.put("recurrence", regras);
    }
    Repeticao repeticao = mudou ? dados.repeticao() : atual;
    EventoDoGoogle gravado = agenda.alterar(serie.id(), corpo);
    // Série parada e escolhida movida: o que o dono mudou é só dela (devolvê-la ao lugar).
    boolean soAEscolhida =
        alvo.recurringEventId() != null
            && !mantido(dados)
            && !corpo.containsKey("start")
            && !corpo.containsKey("recurrence");
    if (soAEscolhida) {
      gravado = agenda.alterar(alvo.id(), CorpoDoEvento.de(dados));
    }
    return TraducaoDeEventos.traduzir(gravado, repeticao);
  }

  private boolean mantido(DadosDoEvento dados) {
    return dados.horario().equals(HorariosDaSerie.de(alvo));
  }

  /** A escolhida está fora do lugar que a série lhe dá. */
  private boolean movida() {
    return !HorariosDaSerie.de(alvo).equals(HorariosDaSerie.lugar(serie, alvo));
  }

  private void encerrar() {
    agenda.alterar(
        serie.id(),
        CorpoDoEvento.repeticao(
            RegrasDaSerie.encerradaAntes(serie.recurrence(), HorariosDaSerie.lugar(serie, alvo))));
  }

  private static CamposInvalidosException recusa(String campo, String mensagem) {
    return new CamposInvalidosException(Map.of(campo, mensagem));
  }
}
