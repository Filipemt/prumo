package dev.prumo.comum;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.apache.coyote.BadRequestException;
import org.apache.tomcat.util.http.InvalidParameterException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerMapping;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class RegistroDeErros extends OncePerRequestFilter {

  private static final Logger LOG = LoggerFactory.getLogger(RegistroDeErros.class);

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    try {
      chain.doFilter(request, response);
    } catch (BadRequestException | InvalidParameterException requisicaoInvalida) {
      throw requisicaoInvalida;
    } catch (IOException | ServletException | RuntimeException | Error falha) {
      Object rota = request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
      LOG.error(
          "Erro inesperado em {} {}",
          request.getMethod(),
          rota == null ? "(fora das rotas)" : rota,
          SemMensagem.de(falha));
      if (response.isCommitted()) {
        throw new ServletException("Resposta interrompida.");
      }
      response.sendError(HttpStatus.INTERNAL_SERVER_ERROR.value());
    }
  }
}
