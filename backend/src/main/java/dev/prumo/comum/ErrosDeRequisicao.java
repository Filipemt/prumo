package dev.prumo.comum;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import tools.jackson.core.JacksonException;

/**
 * Problem Details em português, com os erros por campo. Cada área estende para os seus controllers,
 * e nenhuma resposta repete o valor recebido.
 */
public abstract class ErrosDeRequisicao {

  private static final String VALOR_INVALIDO = "Valor inválido.";

  @ExceptionHandler
  ProblemDetail camposDoPedido(MethodArgumentNotValidException e, HttpServletRequest request) {
    Map<String, String> erros = new LinkedHashMap<>();
    e.getBindingResult()
        .getFieldErrors()
        .forEach(erro ->
            erros.putIfAbsent(
                erro.getField(),
                erro.isBindingFailure() ? VALOR_INVALIDO : erro.getDefaultMessage()));
    return campos(erros, request);
  }

  @ExceptionHandler
  ProblemDetail corpoIlegivel(HttpMessageNotReadableException e, HttpServletRequest request) {
    // Qualquer falha de leitura que aponte um campo: tipo errado, ou número que o leitor recusa.
    if (e.getCause() instanceof JacksonException campo
        && !campo.getPath().isEmpty()
        && campo.getPath().getFirst().getPropertyName() != null) {
      return campos(Map.of(campo.getPath().getFirst().getPropertyName(), VALOR_INVALIDO), request);
    }
    return problema(HttpStatus.BAD_REQUEST, "Corpo da requisição inválido.", request);
  }

  @ExceptionHandler
  ProblemDetail parametroDaRota(MethodArgumentTypeMismatchException e, HttpServletRequest request) {
    return campos(Map.of(e.getName(), VALOR_INVALIDO), request);
  }

  @ExceptionHandler
  ProblemDetail regraDeCampo(CamposInvalidosException e, HttpServletRequest request) {
    return campos(e.erros(), request);
  }

  protected static ProblemDetail problema(
      HttpStatus status, String detalhe, HttpServletRequest request) {
    ProblemDetail problema = ProblemDetail.forStatusAndDetail(status, detalhe);
    problema.setInstance(URI.create(request.getRequestURI()));
    return problema;
  }

  private static ProblemDetail campos(Map<String, String> erros, HttpServletRequest request) {
    ProblemDetail problema = problema(HttpStatus.BAD_REQUEST, "Confira os campos.", request);
    problema.setProperty("erros", erros);
    return problema;
  }
}
