package dev.prumo.financas.controller;

import dev.prumo.comum.ErrosDeRequisicao;
import dev.prumo.financas.service.AjusteNaoEditavelException;
import dev.prumo.financas.service.LancamentoJaGravadoException;
import dev.prumo.financas.service.LancamentoNaoEncontradoException;
import dev.prumo.financas.service.SaldoInvestidoNegativoException;
import jakarta.servlet.http.HttpServletRequest;
import java.time.format.DateTimeFormatter;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** As recusas próprias das finanças. Vem antes do tratador padrão do Spring. */
@RestControllerAdvice(assignableTypes = LancamentoController.class)
@Order(Ordered.HIGHEST_PRECEDENCE)
class FinancasErros extends ErrosDeRequisicao {

  private static final DateTimeFormatter DIA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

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
}
