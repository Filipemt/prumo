package dev.prumo.conta.security;

import dev.prumo.comum.Motivo;
import dev.prumo.comum.Requisicao;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.net.URI;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;

/** Volta para Entrar com um código curto; o detalhe do erro não sai do backend. */
public class LoginFailureHandler implements AuthenticationFailureHandler {

  private static final Logger LOG = LoggerFactory.getLogger(LoginFailureHandler.class);

  private static final Set<String> CAUSAS_CONHECIDAS =
      Set.of(
          "access_denied",
          "authorization_request_not_found",
          GoogleLoginConverter.NAO_AUTORIZADA,
          "invalid_client",
          "invalid_grant",
          "invalid_id_token",
          "invalid_nonce",
          "invalid_request",
          "invalid_scope",
          "invalid_token_response",
          "redirect_uri_mismatch",
          "server_error",
          "temporarily_unavailable",
          "unauthorized_client");

  private final URI publicUrl;

  public LoginFailureHandler(URI publicUrl) {
    this.publicUrl = publicUrl;
  }

  @Override
  public void onAuthenticationFailure(
      HttpServletRequest request, HttpServletResponse response, AuthenticationException exception)
      throws IOException {
    String codigo =
        exception instanceof OAuth2AuthenticationException oauth
            ? oauth.getError().getErrorCode()
            : "";
    String erro =
        switch (codigo) {
          case "access_denied" -> "cancelado";
          case GoogleLoginConverter.NAO_AUTORIZADA -> "nao_autorizado";
          default -> "falha";
        };
    String causa = CAUSAS_CONHECIDAS.contains(codigo) ? codigo : "desconhecida";
    Requisicao.recusada(
        request, "nao_autorizado".equals(erro) ? Motivo.SEM_PERMISSAO : Motivo.NAO_AUTENTICADO);
    LOG.info("Login com Google recusado: {} (causa: {})", erro, causa);
    descartaSessaoDoLogin(request);
    response.sendRedirect(publicUrl + "/entrar?erro=" + erro);
  }

  /** A sessão aberta só para guardar o pedido ao Google não sobrevive à recusa. */
  private void descartaSessaoDoLogin(HttpServletRequest request) {
    HttpSession session = request.getSession(false);
    if (session != null
        && session.getAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY)
            == null) {
      session.invalidate();
    }
  }
}
