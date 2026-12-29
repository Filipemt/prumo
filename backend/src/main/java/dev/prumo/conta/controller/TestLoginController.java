package dev.prumo.conta.controller;

import dev.prumo.conta.dto.CredencialTesteRequest;
import dev.prumo.conta.model.Usuario;
import dev.prumo.conta.security.SessaoDeLogin;
import dev.prumo.conta.service.LoginTesteService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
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

  private static final Logger LOG = LoggerFactory.getLogger(TestLoginController.class);

  private final LoginTesteService login;
  private final SessaoDeLogin sessao;

  TestLoginController(LoginTesteService login, SessaoDeLogin sessao) {
    this.login = login;
    this.sessao = sessao;
  }

  @PostMapping("/api/auth/test-login")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void entrar(
      @Valid @RequestBody CredencialTesteRequest credencial,
      HttpServletRequest request,
      HttpServletResponse response) {
    Usuario usuario =
        login
            .autenticar(credencial.email(), credencial.senha())
            .orElseThrow(() -> {
              LOG.info("Login de teste recusado");
              return new ResponseStatusException(
                  HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos.");
            });
    sessao.abrir(usuario, request, response);
    LOG.info("Login de teste aceito (usuário {})", usuario.id());
  }

  @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class})
  ProblemDetail corpoInvalido() {
    return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Informe e-mail e senha.");
  }
}
