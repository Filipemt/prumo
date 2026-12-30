package dev.prumo.treino.controller;

import dev.prumo.comum.FusoDoPedido;
import dev.prumo.treino.dto.TreinoDoDiaResponse;
import dev.prumo.treino.service.TreinoDoDiaService;
import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/treino/hoje")
class TreinoDoDiaController {

  private final TreinoDoDiaService service;

  TreinoDoDiaController(TreinoDoDiaService service) {
    this.service = service;
  }

  @GetMapping
  TreinoDoDiaResponse hoje(Principal usuario, FusoDoPedido fuso) {
    long dono = Long.parseLong(usuario.getName());
    return TreinoDoDiaResponse.de(service.hoje(dono, fuso.zona()));
  }
}
