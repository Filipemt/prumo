package dev.prumo.conta;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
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

  private final LocalTestUser testUser;
  private final CsrfTokenRepository csrfTokens;

  TestLoginController(LocalTestUser testUser, CsrfTokenRepository csrfTokens) {
    this.testUser = testUser;
    this.csrfTokens = csrfTokens;
  }

  record Credencial(
      @NotBlank @Size(max = 254) String email, @NotBlank @Size(max = 72) String senha) {}

  @PostMapping("/api/auth/test-login")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void entrar(
      @Valid @RequestBody Credencial credencial,
      HttpServletRequest request,
      HttpServletResponse response) {
    if (!testUser.confere(credencial.email(), credencial.senha())) {
      throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos.");
    }
    var authentication =
        UsernamePasswordAuthenticationToken.authenticated(testUser.usuario(), null, null);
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
