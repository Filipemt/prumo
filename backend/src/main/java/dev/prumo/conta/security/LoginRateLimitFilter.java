package dev.prumo.conta.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Limita as tentativas de login por endereço da conexão. Cabeçalhos como X-Forwarded-For são
 * ignorados de propósito: qualquer cliente pode escrevê-los.
 */
public class LoginRateLimitFilter extends OncePerRequestFilter {

  private static final Logger LOG = LoggerFactory.getLogger(LoginRateLimitFilter.class);

  private final List<RequestMatcher> tentativas =
      List.of(
          PathPatternRequestMatcher.withDefaults().matcher("/api/auth/login/*"),
          PathPatternRequestMatcher.withDefaults().matcher("/api/auth/callback/*"),
          PathPatternRequestMatcher.withDefaults().matcher("/api/auth/test-login"));

  private final LoginRateLimiter limiter;
  private final ProblemWriter problems;
  private final URI publicUrl;

  public LoginRateLimitFilter(LoginRateLimiter limiter, ProblemWriter problems, URI publicUrl) {
    this.limiter = limiter;
    this.problems = problems;
    this.publicUrl = publicUrl;
  }

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    return tentativas.stream().noneMatch(matcher -> matcher.matches(request));
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    long espera = limiter.retryAfterSeconds(request.getRemoteAddr());
    if (espera == 0) {
      chain.doFilter(request, response);
      return;
    }
    // Sem o endereço de quem tentou: é dado pessoal.
    LOG.warn("Limite de tentativas de login atingido (nova tentativa em {} s)", espera);
    response.setHeader(HttpHeaders.RETRY_AFTER, Long.toString(espera));
    String accept = request.getHeader(HttpHeaders.ACCEPT);
    if (accept != null && accept.contains(MediaType.TEXT_HTML_VALUE)) {
      // Navegação de página inteira: o status continua 429 e o usuário volta para Entrar.
      response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
      response.setContentType(MediaType.TEXT_HTML_VALUE);
      response.setCharacterEncoding(StandardCharsets.UTF_8.name());
      response
          .getWriter()
          .write(
              """
              <!doctype html><meta charset="utf-8">
              <meta http-equiv="refresh" content="0;url=%s/entrar?erro=limite">
              <p>Muitas tentativas de login. Aguarde alguns minutos.</p>
              """
                  .formatted(publicUrl));
      return;
    }
    problems.write(
        request,
        response,
        HttpStatus.TOO_MANY_REQUESTS,
        "Muitas tentativas de login. Aguarde alguns minutos.");
  }
}
