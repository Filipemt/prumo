package dev.prumo.treino.controller;

import dev.prumo.comum.ErrosDeRequisicao;
import dev.prumo.treino.service.FichaNaoEncontradaException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** As recusas próprias do treino. Vem antes do tratador padrão do Spring. */
@RestControllerAdvice(
    assignableTypes = {FichaController.class, ExercicioController.class, SemanaController.class})
@Order(Ordered.HIGHEST_PRECEDENCE)
class TreinoErros extends ErrosDeRequisicao {

  @ExceptionHandler
  ProblemDetail naoEncontrada(FichaNaoEncontradaException e, HttpServletRequest request) {
    return problema(HttpStatus.NOT_FOUND, "Ficha não encontrada.", request);
  }
}
