package dev.prumo.financas.controller;

import dev.prumo.financas.service.AjusteNaoEditavelException;
import dev.prumo.financas.service.CamposInvalidosException;
import dev.prumo.financas.service.LancamentoJaGravadoException;
import dev.prumo.financas.service.LancamentoNaoEncontradoException;
import dev.prumo.financas.service.SaldoInvestidoNegativoException;
import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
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
import tools.jackson.core.JacksonException;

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

  @ExceptionHandler
  ProblemDetail naoEncontrado(LancamentoNaoEncontradoException e, HttpServletRequest request) {
    return problema(HttpStatus.NOT_FOUND, "Lançamento não encontrado.", request);
  }

  @ExceptionHandler
  ProblemDetail jaGravado(LancamentoJaGravadoException e, HttpServletRequest request) {
    ProblemDetail problema =
        problema(
            HttpStatus.CONFLICT,
            "Este lançamento já tinha sido gravado, e a mudança não foi salva. "
                + "Para mudar, feche e edite o lançamento gravado.",
            request);
    // Separa este 409 do de saldo: aqui a tela está velha.
    problema.setProperty("codigo", "LANCAMENTO_JA_GRAVADO");
    return problema;
  }

  @ExceptionHandler
  ProblemDetail ajuste(AjusteNaoEditavelException e, HttpServletRequest request) {
    return problema(
        HttpStatus.CONFLICT, "Ajuste não pode ser editado. Exclua e faça outro.", request);
  }

  @ExceptionHandler
  ProblemDetail saldoInvestido(SaldoInvestidoNegativoException e, HttpServletRequest request) {
    return problema(
        HttpStatus.CONFLICT,
        "O saldo investido ficaria negativo em " + DIA.format(e.dia()) + ".",
        request);
  }

  private static ProblemDetail campos(Map<String, String> erros, HttpServletRequest request) {
    ProblemDetail problema = problema(HttpStatus.BAD_REQUEST, "Confira os campos.", request);
    problema.setProperty("erros", erros);
    return problema;
  }

  private static ProblemDetail problema(
      HttpStatus status, String detalhe, HttpServletRequest request) {
    ProblemDetail problema = ProblemDetail.forStatusAndDetail(status, detalhe);
    problema.setInstance(URI.create(request.getRequestURI()));
    return problema;
  }
}
