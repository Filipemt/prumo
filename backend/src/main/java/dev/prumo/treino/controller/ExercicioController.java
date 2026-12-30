package dev.prumo.treino.controller;

import dev.prumo.comum.FusoDoPedido;
import dev.prumo.treino.dto.ExerciciosResponse;
import dev.prumo.treino.dto.UltimaCargaResponse;
import dev.prumo.treino.service.CargaService;
import dev.prumo.treino.service.ExercicioService;
import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/treino/exercicios")
class ExercicioController {

  private final ExercicioService service;

  private final CargaService cargas;

  ExercicioController(ExercicioService service, CargaService cargas) {
    this.service = service;
    this.cargas = cargas;
  }

  @GetMapping("/{id}/ultima-carga")
  UltimaCargaResponse ultimaCarga(Principal usuario, FusoDoPedido fuso, @PathVariable long id) {
    long dono = Long.parseLong(usuario.getName());
    return new UltimaCargaResponse(cargas.ultima(dono, fuso.zona(), id).orElse(null));
  }

  @GetMapping
  ExerciciosResponse sugerir(Principal usuario, @RequestParam(defaultValue = "") String trecho) {
    long dono = Long.parseLong(usuario.getName());
    return ExerciciosResponse.de(service.sugerir(dono, trecho));
  }
}
