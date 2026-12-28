package dev.prumo.agenda.service;

import dev.prumo.conta.service.AcessoGoogleAgenda;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import org.springframework.web.client.RestClientException;

/**
 * O calendário principal de um usuário. Cada chamada pede o acesso sozinha: assim, renovar o token
 * no meio de uma operação não repete o que o Google já gravou.
 */
final class AgendaDoUsuario {

  private final AcessoGoogleAgenda acesso;
  private final GoogleCalendario google;
  private final long usuarioId;

  AgendaDoUsuario(AcessoGoogleAgenda acesso, GoogleCalendario google, long usuarioId) {
    this.acesso = acesso;
    this.google = google;
    this.usuarioId = usuarioId;
  }

  /** Vazio quando o evento não existe ou já foi excluído. */
  Optional<EventoDoGoogle> buscar(String id) {
    return chamar(token -> google.buscar(token, id))
        .filter(evento -> !"cancelled".equals(evento.status()));
  }

  Optional<Map<String, Object>> buscarCompleto(String id) {
    return chamar(token -> google.buscarCompleto(token, id));
  }

  /** As que começam antes de {@code ate}, inclusive as excluídas. */
  List<EventoDoGoogle> ocorrencias(String serieId, ZonedDateTime ate) {
    return chamar(token -> google.ocorrencias(token, serieId, ate));
  }

  EventoDoGoogle inserir(CorpoDoEvento corpo) {
    return chamar(token -> google.inserir(token, corpo));
  }

  EventoDoGoogle alterar(String id, CorpoDoEvento corpo) {
    return chamar(token -> google.alterar(token, id, corpo));
  }

  void excluir(String id) {
    chamar(token -> {
      google.excluir(token, id);
      return id;
    });
  }

  private <T> T chamar(Function<String, T> chamada) {
    try {
      return acesso.comAcesso(usuarioId, chamada);
    } catch (RestClientException e) {
      throw FalhasDoGoogle.indisponivel(e);
    }
  }
}
