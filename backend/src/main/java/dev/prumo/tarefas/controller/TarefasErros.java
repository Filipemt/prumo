package dev.prumo.tarefas.controller;

import dev.prumo.comum.ErrosDeRequisicao;
import dev.prumo.tarefas.service.DiaEncerradoException;
import dev.prumo.tarefas.service.ListaDesatualizadaException;
import dev.prumo.tarefas.service.TarefaNaoEncontradaException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** As recusas próprias das tarefas. Vem antes do tratador padrão do Spring. */
@RestControllerAdvice(assignableTypes = {TarefaController.class, HistoricoController.class})
@Order(Ordered.HIGHEST_PRECEDENCE)
class TarefasErros extends ErrosDeRequisicao {

  @ExceptionHandler
  ProblemDetail naoEncontrada(TarefaNaoEncontradaException e, HttpServletRequest request) {
    return problema(HttpStatus.NOT_FOUND, "Tarefa não encontrada.", request);
  }

  @ExceptionHandler
  ProblemDetail diaEncerrado(DiaEncerradoException e, HttpServletRequest request) {
    return conflito("DIA_ENCERRADO", "O dia mudou. Atualize a lista.", request);
  }

  @ExceptionHandler
  ProblemDetail lista(ListaDesatualizadaException e, HttpServletRequest request) {
    return conflito("LISTA_DESATUALIZADA", "A lista mudou. Atualize a tela.", request);
  }

  /** O código diz à tela que ela está velha e precisa recarregar. */
  private static ProblemDetail conflito(String codigo, String detalhe, HttpServletRequest request) {
    ProblemDetail problema = problema(HttpStatus.CONFLICT, detalhe, request);
    problema.setProperty("codigo", codigo);
    return problema;
  }
}
