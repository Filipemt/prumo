package dev.prumo.treino.controller;

import dev.prumo.treino.dto.EscolhaDeFichaRequest;
import dev.prumo.treino.dto.SemanaResponse;
import dev.prumo.treino.model.DiaDaSemana;
import dev.prumo.treino.service.SemanaService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/treino/semana")
class SemanaController {

  private static final String DIA = "/{dia}";

  private final SemanaService service;

  SemanaController(SemanaService service) {
    this.service = service;
  }

  @GetMapping
  SemanaResponse planejada(Principal usuario) {
    return SemanaResponse.de(service.planejada(dono(usuario)));
  }

  @PutMapping(DIA)
  SemanaResponse escolher(
      Principal usuario,
      @PathVariable DiaDaSemana dia,
      @Valid @RequestBody EscolhaDeFichaRequest pedido) {
    return SemanaResponse.de(service.escolher(dono(usuario), dia, pedido.fichaId()));
  }

  @DeleteMapping(DIA)
  SemanaResponse descansar(Principal usuario, @PathVariable DiaDaSemana dia) {
    return SemanaResponse.de(service.descansar(dono(usuario), dia));
  }

  private static long dono(Principal usuario) {
    return Long.parseLong(usuario.getName());
  }
}
