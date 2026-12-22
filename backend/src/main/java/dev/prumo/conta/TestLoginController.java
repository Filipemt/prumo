package dev.prumo.conta;

import dev.prumo.conta.dto.CredencialTesteRequest;
import dev.prumo.conta.security.UsuarioAutenticado;
import dev.prumo.conta.service.LoginTesteService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfAuthenticationStrategy;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** Substitui o Google no perfil local. Fora dele este controller não existe. */
@RestController
@Profile("local")
class TestLoginController {

  private final LoginTesteService login;
  private final CsrfTokenRepository csrfTokens;

  TestLoginController(LoginTesteService login, CsrfTokenRepository csrfTokens) {
    this.login = login;
    this.csrfTokens = csrfTokens;
  }

  @PostMapping("/api/auth/test-login")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void entrar(
      @Valid @RequestBody CredencialTesteRequest credencial,
      HttpServletRequest request,
      HttpServletResponse response) {
    UsuarioAutenticado usuario =
        login
            .autenticar(credencial.email(), credencial.senha())
            .map(UsuarioAutenticado::de)
            .orElseThrow(() ->
                new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos."));
    var authentication = UsernamePasswordAuthenticationToken.authenticated(usuario, null, null);
    // Mesmas proteções do login real: novo identificador de sessão e novo token CSRF.
    if (request.getSession(false) != null) {
      request.changeSessionId();
    }
    new CsrfAuthenticationStrategy(csrfTokens).onAuthentication(authentication, request, response);
    SecurityContext context = SecurityContextHolder.createEmptyContext();
    context.setAuthentication(authentication);
    new HttpSessionSecurityContextRepository().saveContext(context, request, response);
  }

  @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class})
  ProblemDetail corpoInvalido() {
    return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Informe e-mail e senha.");
  }
}
