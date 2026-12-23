package dev.prumo.conta.controller;

import dev.prumo.conta.config.properties.AuthProperties;
import dev.prumo.conta.dto.UsuarioAtualResponse;
import dev.prumo.conta.security.UsuarioAutenticado;
import java.net.URI;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
class AuthController {

  private final AuthProperties auth;

  AuthController(AuthProperties auth) {
    this.auth = auth;
  }

  @GetMapping("/me")
  UsuarioAtualResponse me(@AuthenticationPrincipal UsuarioAutenticado usuario) {
    return new UsuarioAtualResponse(usuario.nome(), usuario.email());
  }

  /** Só é alcançado sem credencial: com ela, o filtro do OAuth2 responde antes. */
  @GetMapping("/login/google")
  ResponseEntity<Void> loginIndisponivel() {
    return ResponseEntity.status(HttpStatus.FOUND)
        .location(URI.create(auth.publicUrl() + "/entrar?erro=indisponivel"))
        .build();
  }
}
