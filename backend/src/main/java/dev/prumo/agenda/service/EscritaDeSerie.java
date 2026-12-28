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
          // Alterar a série inteira no lugar, só quando nada muda de horário nem de regra.
          !mudou && daPrimeira() && dados.horario().equals(HorariosDaSerie.lugar(serie, alvo))
              ? todos(dados, atual, false)
              : new DivisaoDaSerie(agenda, serie, alvo, dados).dividir(dados, atual, mudou);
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
    if (dados.horario().equals(HorariosDaSerie.de(alvo))) {
      corpo.keySet().removeAll(List.of("start", "end"));
    } else {
      depois = HorariosDaSerie.deslocada(antes, HorariosDaSerie.de(alvo), dados.horario());
      corpo.horario(depois);
    }
    List<String> regras =
        mudou
            ? RegrasDaSerie.nova(dados.repeticao())
            : RegrasDaSerie.movida(serie.recurrence(), antes, depois, atual);
    if (!regras.equals(serie.recurrence())) {
      corpo.put("recurrence", regras);
    }
    return TraducaoDeEventos.traduzir(
        agenda.alterar(serie.id(), corpo), mudou ? dados.repeticao() : atual);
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
