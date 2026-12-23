package dev.prumo.financas.controller;

import dev.prumo.financas.service.CamposInvalidosException;
import dev.prumo.financas.service.LancamentoNaoEncontradoException;
import dev.prumo.financas.service.SaldoInvestidoNegativoException;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import tools.jackson.databind.exc.MismatchedInputException;

/**
 * Problem Details em português, com os erros por campo. Vem antes do tratador padrão do Spring, e
 * nenhuma resposta repete o valor recebido.
 */
@RestControllerAdvice(assignableTypes = LancamentoController.class)
@Order(Ordered.HIGHEST_PRECEDENCE)
class FinancasErros {

  private static final String VALOR_INVALIDO = "Valor inválido.";
  private static final DateTimeFormatter DIA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

  @ExceptionHandler
  ProblemDetail camposDoPedido(MethodArgumentNotValidException e) {
    Map<String, String> erros = new LinkedHashMap<>();
    e.getBindingResult()
        .getFieldErrors()
        .forEach(erro ->
            erros.putIfAbsent(
                erro.getField(),
                erro.isBindingFailure() ? VALOR_INVALIDO : erro.getDefaultMessage()));
    return campos(erros);
  }

  @ExceptionHandler
  ProblemDetail corpoIlegivel(HttpMessageNotReadableException e) {
    if (e.getCause() instanceof MismatchedInputException campo
        && !campo.getPath().isEmpty()
        && campo.getPath().getFirst().getPropertyName() != null) {
      return campos(Map.of(campo.getPath().getFirst().getPropertyName(), VALOR_INVALIDO));
    }
    return ProblemDetail.forStatusAndDetail(
        HttpStatus.BAD_REQUEST, "Corpo da requisição inválido.");
  }

  @ExceptionHandler
  ProblemDetail parametroDaRota(MethodArgumentTypeMismatchException e) {
    return campos(Map.of(e.getName(), VALOR_INVALIDO));
  }

  @ExceptionHandler
  ProblemDetail regraDeCampo(CamposInvalidosException e) {
    return campos(e.erros());
  }

  @ExceptionHandler
  ProblemDetail naoEncontrado(LancamentoNaoEncontradoException e) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, "Lançamento não encontrado.");
  }

  @ExceptionHandler
  ProblemDetail saldoInvestido(SaldoInvestidoNegativoException e) {
    return ProblemDetail.forStatusAndDetail(
        HttpStatus.CONFLICT,
        "O saldo investido ficaria negativo em "
            + DIA.format(e.dia())
            + ": até esse dia, os resgates passariam dos investimentos.");
  }

  private static ProblemDetail campos(Map<String, String> erros) {
    ProblemDetail problema =
        ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Confira os campos.");
    problema.setProperty("erros", erros);
    return problema;
  }
}
