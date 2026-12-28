package dev.prumo.agenda.service;

import dev.prumo.agenda.model.Evento;
import dev.prumo.agenda.model.Horario;
import dev.prumo.agenda.model.Repeticao;
import dev.prumo.comum.Calendario;
import dev.prumo.comum.CamposInvalidosException;
import dev.prumo.conta.service.AcessoGoogleAgenda;
import dev.prumo.conta.service.UsoDaAgendaException;
import dev.prumo.conta.service.UsoDaAgendaException.Motivo;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

/** Os eventos vêm do Google a cada consulta; nada é guardado. */
@Service
public class EventoService {

  /** A grade de um mês tem no máximo seis semanas. */
  private static final int MAXIMO_DE_DIAS = 42;

  private static final Logger LOG = LoggerFactory.getLogger(EventoService.class);

  private final AcessoGoogleAgenda acesso;
  private final GoogleCalendario google;

  EventoService(AcessoGoogleAgenda acesso, GoogleCalendario google) {
    this.acesso = acesso;
    this.google = google;
  }

  /** Os eventos que caem entre as duas datas, inclusive, por ordem de início. */
  public List<Evento> consultar(long usuarioId, LocalDate inicio, LocalDate fim) {
    validar(inicio, fim);
    try {
      return acesso.comAcesso(usuarioId, token -> doPeriodo(token, inicio, fim));
    } catch (RestClientException e) {
      // Só o status: a mensagem da falha pode trazer dados da agenda.
      LOG.warn(
          "Falha ao consultar o Google Agenda (status: {})",
          e instanceof RestClientResponseException resposta
              ? resposta.getStatusCode().value()
              : "sem resposta legível");
      throw new UsoDaAgendaException(Motivo.GOOGLE_INDISPONIVEL);
    }
  }

  private static void validar(LocalDate inicio, LocalDate fim) {
    if (fim.isBefore(inicio)) {
      throw new CamposInvalidosException(Map.of("fim", "O fim não pode ser antes do início."));
    }
    if (ChronoUnit.DAYS.between(inicio, fim) >= MAXIMO_DE_DIAS) {
      throw new CamposInvalidosException(
          Map.of("fim", "O período pode ter no máximo " + MAXIMO_DE_DIAS + " dias."));
    }
  }

  private List<Evento> doPeriodo(String token, LocalDate inicio, LocalDate fim) {
    var de = inicio.atStartOfDay(Calendario.FUSO);
    var ate = fim.plusDays(1).atStartOfDay(Calendario.FUSO);
    List<EventoDoGoogle> ocorrencias = google.listar(token, de, ate, true);
    Map<String, Repeticao> series =
        series(token, ocorrencias, () -> google.listar(token, de, ate, false));
    return ocorrencias.stream()
        .filter(evento -> !"cancelled".equals(evento.status()))
        .map(evento ->
            TraducaoDeEventos.traduzir(
                evento,
                evento.recurringEventId() == null
                    ? Repeticao.NAO_REPETE
                    : series.get(evento.recurringEventId())))
        .filter(evento -> caiNoPeriodo(evento.horario(), inicio, fim))
        .sorted(
            Comparator.comparing((Evento evento) -> evento.horario().comeco().toInstant())
                .thenComparing(evento -> evento.horario() instanceof Horario.ComHora))
        .toList();
  }

  /**
   * A regra fica na série, não na ocorrência. Uma consulta traz as séries do período de uma vez; a
   * que faltar é buscada pelo id.
   */
  private Map<String, Repeticao> series(
      String token, List<EventoDoGoogle> ocorrencias, Supplier<List<EventoDoGoogle>> doLote) {
    List<String> pedidas =
        ocorrencias.stream()
            .map(EventoDoGoogle::recurringEventId)
            .filter(Objects::nonNull)
            .distinct()
            .toList();
    if (pedidas.isEmpty()) {
      return Map.of();
    }
    Map<String, List<String>> regras =
        doLote.get().stream()
            .filter(evento -> evento.recurrence() != null)
            .collect(
                Collectors.toMap(
                    EventoDoGoogle::id, EventoDoGoogle::recurrence, (um, outro) -> outro));
    return pedidas.stream()
        .collect(
            Collectors.toMap(
                Function.identity(),
                id ->
                    RegraDeRepeticao.de(
                        regras.containsKey(id)
                            ? regras.get(id)
                            : google
                                .buscar(token, id)
                                .map(EventoDoGoogle::recurrence)
                                .orElse(null))));
  }

  /**
   * O Google já filtra pelo horário. O dia inteiro ele mede no fuso do calendário, e pode trazer o
   * dia vizinho.
   */
  private static boolean caiNoPeriodo(Horario horario, LocalDate inicio, LocalDate fim) {
    return !(horario instanceof Horario.DiaInteiro dias)
        || (!dias.primeiro().isAfter(fim) && !dias.ultimo().isBefore(inicio));
  }
}
