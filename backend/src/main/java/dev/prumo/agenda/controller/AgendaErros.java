package dev.prumo.agenda.controller;

import dev.prumo.agenda.service.EventoNaoEncontradoException;
import dev.prumo.agenda.service.EventoSomenteLeituraException;
import dev.prumo.comum.ErrosDeRequisicao;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Os erros da agenda. As recusas de acesso do Google são tratadas pela área conta. */
@RestControllerAdvice(assignableTypes = EventoController.class)
@Order(Ordered.HIGHEST_PRECEDENCE)
class AgendaErros extends ErrosDeRequisicao {

  @ExceptionHandler
  ProblemDetail naoEncontrado(EventoNaoEncontradoException e, HttpServletRequest request) {
    return recusa(HttpStatus.NOT_FOUND, "EVENTO_NAO_ENCONTRADO", "Evento não encontrado.", request);
  }

  @ExceptionHandler
  ProblemDetail somenteLeitura(EventoSomenteLeituraException e, HttpServletRequest request) {
    return recusa(
        HttpStatus.FORBIDDEN,
        "EVENTO_SOMENTE_LEITURA",
        "Só quem organizou o evento pode mudá-lo.",
        request);
  }

  private static ProblemDetail recusa(
      HttpStatus status, String codigo, String detalhe, HttpServletRequest request) {
    ProblemDetail problema = problema(status, detalhe, request);
    problema.setProperty("codigo", codigo);
    return problema;
  }
}
