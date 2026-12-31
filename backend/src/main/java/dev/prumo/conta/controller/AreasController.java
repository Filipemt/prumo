package dev.prumo.conta.controller;

import dev.prumo.conta.dto.AreasDoUsuarioResponse;
import dev.prumo.conta.dto.AreasRequest;
import dev.prumo.conta.security.UsuarioAutenticado;
import dev.prumo.conta.service.AreasService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** O dono vem sempre da sessão, nunca do corpo. */
@RestController
@RequestMapping("/api/conta/areas")
class AreasController {

  private final AreasService areas;

  AreasController(AreasService areas) {
    this.areas = areas;
  }

  @PutMapping
  AreasDoUsuarioResponse escolher(
      @AuthenticationPrincipal UsuarioAutenticado usuario,
      @Valid @RequestBody AreasRequest pedido) {
    return AreasDoUsuarioResponse.de(areas.escolher(usuario.id(), pedido.paraAreas()));
  }
}
