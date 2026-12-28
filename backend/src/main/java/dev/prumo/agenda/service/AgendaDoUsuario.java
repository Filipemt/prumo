package dev.prumo.agenda.service;

import dev.prumo.conta.service.AcessoGoogleAgenda;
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

  EventoDoGoogle inserir(CorpoDoEvento corpo) {
    return chamar(token -> google.inserir(token, corpo));
  }

  private <T> T chamar(Function<String, T> chamada) {
    try {
      return acesso.comAcesso(usuarioId, chamada);
    } catch (RestClientException e) {
      throw FalhasDoGoogle.indisponivel(e);
    }
  }
}
