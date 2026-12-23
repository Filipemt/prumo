package dev.prumo.conta.security;

import dev.prumo.conta.model.Usuario;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Profile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfAuthenticationStrategy;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.stereotype.Component;

/**
 * Abre a sessão do login que não passa pelo Google, com as mesmas proteções do login real: novo
 * identificador de sessão e novo token CSRF.
 */
@Component
@Profile("local")
public class SessaoDeLogin {

  private final CsrfTokenRepository csrfTokens;

  SessaoDeLogin(CsrfTokenRepository csrfTokens) {
    this.csrfTokens = csrfTokens;
  }

  public void abrir(Usuario usuario, HttpServletRequest request, HttpServletResponse response) {
    var authentication =
        UsernamePasswordAuthenticationToken.authenticated(
            UsuarioAutenticado.de(usuario), null, null);
    if (request.getSession(false) != null) {
      request.changeSessionId();
    }
    new CsrfAuthenticationStrategy(csrfTokens).onAuthentication(authentication, request, response);
    SecurityContext context = SecurityContextHolder.createEmptyContext();
    context.setAuthentication(authentication);
    new HttpSessionSecurityContextRepository().saveContext(context, request, response);
  }
}
