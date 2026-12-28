package dev.prumo.agenda.service;

import dev.prumo.agenda.config.EnderecoDaAgenda;
import dev.prumo.comum.Calendario;
import dev.prumo.conta.service.UsoDaAgendaException;
import dev.prumo.conta.service.UsoDaAgendaException.Motivo;
import java.net.http.HttpClient;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

/** O calendário principal na API do Google Agenda. */
@Component
class GoogleCalendario {

  private static final String EVENTOS = "/calendars/primary/events";

  /** O máximo que o Google aceita por página. */
  private static final int POR_PAGINA = 2500;

  /** Impede que uma paginação que não acaba prenda a requisição. */
  private static final int MAXIMO_DE_PAGINAS = 50;

  /** Quem foi convidado é avisado do que mudou. */
  private static final String AVISAR = "sendUpdates=all";

  private final RestClient http;

  GoogleCalendario(EnderecoDaAgenda endereco) {
    var factory =
        new JdkClientHttpRequestFactory(
            HttpClient.newBuilder().connectTimeout(endereco.conexao()).build());
    factory.setReadTimeout(endereco.leitura());
    this.http =
        RestClient.builder().baseUrl(endereco.base().toString()).requestFactory(factory).build();
  }

  /**
   * Todas as páginas. Com {@code ocorrencias}, cada evento repetido vem aberto em ocorrências; sem,
   * vem a série, que é quem tem a regra.
   */
  List<EventoDoGoogle> listar(
      String token, ZonedDateTime de, ZonedDateTime ate, boolean ocorrencias) {
    return todas(proxima -> pagina(token, de, ate, ocorrencias, proxima));
  }

  /** As ocorrências de uma série, inclusive as excluídas. */
  List<EventoDoGoogle> ocorrencias(String token, String serieId, ZonedDateTime ate) {
    return todas(proxima ->
        http.get()
            .uri(
                EVENTOS
                    + "/{id}/instances?showDeleted=true&timeMax={ate}&maxResults="
                    + POR_PAGINA
                    + (proxima == null ? "" : "&pageToken={pagina}"),
                Map.of(
                    "id",
                    serieId,
                    "ate",
                    DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(ate),
                    "pagina",
                    proxima == null ? "" : proxima))
            .headers(cabecalhos -> cabecalhos.setBearerAuth(token))
            .retrieve()
            .body(Pagina.class));
  }

  private static List<EventoDoGoogle> todas(Function<String, Pagina> buscarPagina) {
    List<EventoDoGoogle> eventos = new ArrayList<>();
    String proxima = null;
    for (int pagina = 0; pagina < MAXIMO_DE_PAGINAS; pagina++) {
      Pagina resposta = buscarPagina.apply(proxima);
      if (resposta.items() != null) {
        eventos.addAll(resposta.items());
      }
      proxima = resposta.nextPageToken();
      if (proxima == null) {
        return eventos;
      }
    }
    throw new UsoDaAgendaException(Motivo.GOOGLE_INDISPONIVEL);
  }

  /** Vazio quando o evento já não existe. */
  Optional<EventoDoGoogle> buscar(String token, String id) {
    return buscar(token, id, new ParameterizedTypeReference<EventoDoGoogle>() {});
  }

  /** Com todos os campos, para copiar os que o Prumo não lê. */
  Optional<Map<String, Object>> buscarCompleto(String token, String id) {
    return buscar(token, id, new ParameterizedTypeReference<Map<String, Object>>() {});
  }

  EventoDoGoogle inserir(String token, CorpoDoEvento corpo) {
    // Sem os dois últimos, o Google descartaria o Meet e os anexos copiados.
    return http.post()
        .uri(EVENTOS + "?" + AVISAR + "&conferenceDataVersion=1&supportsAttachments=true")
        .headers(cabecalhos -> cabecalhos.setBearerAuth(token))
        .contentType(MediaType.APPLICATION_JSON)
        .body(corpo)
        .retrieve()
        .body(EventoDoGoogle.class);
  }

  EventoDoGoogle alterar(String token, String id, CorpoDoEvento corpo) {
    try {
      return http.patch()
          .uri(EVENTOS + "/{id}?" + AVISAR, id)
          .headers(cabecalhos -> cabecalhos.setBearerAuth(token))
          .contentType(MediaType.APPLICATION_JSON)
          .body(corpo)
          .retrieve()
          .body(EventoDoGoogle.class);
    } catch (HttpClientErrorException.NotFound | HttpClientErrorException.Gone e) {
      throw new EventoNaoEncontradoException();
    }
  }

  void excluir(String token, String id) {
    try {
      http.delete()
          .uri(EVENTOS + "/{id}?" + AVISAR, id)
          .headers(cabecalhos -> cabecalhos.setBearerAuth(token))
          .retrieve()
          .toBodilessEntity();
    } catch (HttpClientErrorException.NotFound | HttpClientErrorException.Gone e) {
      throw new EventoNaoEncontradoException();
    }
  }

  private <T> Optional<T> buscar(String token, String id, ParameterizedTypeReference<T> formato) {
    try {
      return Optional.ofNullable(
          http.get()
              .uri(EVENTOS + "/{id}", id)
              .headers(cabecalhos -> cabecalhos.setBearerAuth(token))
              .retrieve()
              .body(formato));
    } catch (HttpClientErrorException.NotFound | HttpClientErrorException.Gone e) {
      return Optional.empty();
    }
  }

  private Pagina pagina(
      String token, ZonedDateTime de, ZonedDateTime ate, boolean ocorrencias, String proxima) {
    // Os valores entram como variáveis para serem codificados por inteiro.
    Map<String, Object> valores =
        Map.of(
            "de", DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(de),
            "ate", DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(ate),
            "fuso", Calendario.FUSO.getId(),
            "pagina", proxima == null ? "" : proxima);
    return http.get()
        .uri(
            EVENTOS
                + "?timeMin={de}&timeMax={ate}&timeZone={fuso}&maxResults="
                + POR_PAGINA
                + "&singleEvents="
                + ocorrencias
                + (proxima == null ? "" : "&pageToken={pagina}"),
            valores)
        .headers(cabecalhos -> cabecalhos.setBearerAuth(token))
        .retrieve()
        .body(Pagina.class);
  }

  private record Pagina(List<EventoDoGoogle> items, String nextPageToken) {}
}
