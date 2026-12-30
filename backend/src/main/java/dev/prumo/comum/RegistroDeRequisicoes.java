package dev.prumo.comum;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;
import org.apache.coyote.BadRequestException;
import org.apache.tomcat.util.http.InvalidParameterException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class RegistroDeRequisicoes extends OncePerRequestFilter {

  private static final Logger LOG = LoggerFactory.getLogger(RegistroDeRequisicoes.class);

  private static final String SEM_TEXTO = "atender o pedido de uma rota desconhecida";
  private static final int NIVEIS_DE_CAUSA = 10;

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    return "/api/health".equals(request.getRequestURI())
        && ("GET".equals(request.getMethod()) || "HEAD".equals(request.getMethod()));
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    long inicio = System.nanoTime();
    MDC.put(Requisicao.CODIGO, "%06x".formatted(ThreadLocalRandom.current().nextInt(1 << 24)));
    try {
      Optional<CatalogoDeRotas.Rota> rota =
          CatalogoDeRotas.de(request.getMethod(), request.getRequestURI());
      registrarChegada(rota);
      try {
        chain.doFilter(request, response);
        registrarResultado(request, rota, response.getStatus(), inicio, null);
      } catch (BadRequestException | InvalidParameterException requisicaoInvalida) {
        int status = statusDeRequisicaoInvalida(requisicaoInvalida);
        registrarResultado(request, rota, status, inicio, null);
        throw requisicaoInvalida;
      } catch (IOException | ServletException | RuntimeException | Error falha) {
        tratar(falha, request, response, rota, inicio);
      }
    } finally {
      MDC.remove(Requisicao.CODIGO);
      MDC.remove(Requisicao.REGISTRO);
    }
  }

  private void tratar(
      Throwable falha,
      HttpServletRequest request,
      HttpServletResponse response,
      Optional<CatalogoDeRotas.Rota> rota,
      long inicio)
      throws ServletException, IOException {
    int doCliente = statusDeRequisicaoInvalida(falha);
    int status = doCliente != 0 ? doCliente : HttpStatus.INTERNAL_SERVER_ERROR.value();
    registrarResultado(
        request, rota, status, inicio, doCliente != 0 ? null : SemMensagem.de(falha));
    if (!response.isCommitted()) {
      response.sendError(status);
    } else if (doCliente == 0) {
      throw new ServletException("Resposta interrompida.");
    }
  }

  private static void registrarChegada(Optional<CatalogoDeRotas.Rota> rota) {
    rota.ifPresentOrElse(
        r ->
            LOG.info(
                "Recebido pedido para {} ({} {})",
                r.acao(),
                r.metodo(),
                r.padrao().getPatternString()),
        () -> LOG.info("Recebido pedido para uma rota desconhecida"));
  }

  private static void registrarResultado(
      HttpServletRequest request,
      Optional<CatalogoDeRotas.Rota> rota,
      int status,
      long inicio,
      Throwable falha) {
    long ms = (System.nanoTime() - inicio) / 1_000_000;
    String acao = rota.map(CatalogoDeRotas.Rota::acao).orElse(SEM_TEXTO);
    Object recusa = request.getAttribute(Requisicao.RECUSA);
    if (status >= 500) {
      LOG.error("Falha ao {}: erro interno ({}, {} ms)", acao, status, ms, falha);
    } else if (status >= 400 || recusa != null) {
      Motivo motivo = recusa instanceof Motivo informado ? informado : Motivo.de(status);
      LOG.warn("Não foi possível {}: {} ({}, {} ms)", acao, motivo.texto(), status, ms);
    } else {
      String feito = rota.map(CatalogoDeRotas.Rota::sucesso).orElse("Pedido atendido");
      String registro = MDC.get(Requisicao.REGISTRO);
      LOG.info(
          "{} com sucesso ({}, {} ms{})",
          feito,
          status,
          ms,
          registro == null ? "" : ", id " + registro);
    }
  }

  private static int statusDeRequisicaoInvalida(Throwable falha) {
    Throwable causa = falha;
    for (int nivel = 0; causa != null && nivel < NIVEIS_DE_CAUSA; nivel++) {
      if (causa instanceof InvalidParameterException parametro) {
        return parametro.getErrorCode();
      }
      if (causa instanceof BadRequestException) {
        return HttpStatus.BAD_REQUEST.value();
      }
      causa = causa.getCause();
    }
    return 0;
  }
}
