package dev.prumo.conta.controller;

import dev.prumo.conta.service.UsoDaAgendaException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Vale para qualquer rota que use a agenda. Nunca responde 401: perder o acesso do Google não é
 * perder a sessão do Prumo.
 */
@RestControllerAdvice
class GoogleAgendaErros {

  @ExceptionHandler
  ProblemDetail usoDaAgenda(UsoDaAgendaException e) {
    return switch (e.motivo()) {
      case DESCONECTADA ->
          problema(HttpStatus.CONFLICT, "AGENDA_DESCONECTADA", "Conecte o Google Agenda.");
      case RECONECTAR ->
          problema(HttpStatus.CONFLICT, "AGENDA_RECONECTAR", "Conecte o Google Agenda de novo.");
      case GOOGLE_INDISPONIVEL ->
          problema(
              HttpStatus.SERVICE_UNAVAILABLE,
              "GOOGLE_INDISPONIVEL",
              "O Google Agenda não respondeu. Tente de novo.");
    };
  }

  private static ProblemDetail problema(HttpStatus status, String codigo, String detalhe) {
    ProblemDetail problema = ProblemDetail.forStatusAndDetail(status, detalhe);
    problema.setProperty("codigo", codigo);
    return problema;
  }
}
