package dev.prumo.treino.controller;

import dev.prumo.treino.dto.ExerciciosResponse;
import dev.prumo.treino.service.ExercicioService;
import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/treino/exercicios")
class ExercicioController {

  private final ExercicioService service;

  ExercicioController(ExercicioService service) {
    this.service = service;
  }

  @GetMapping
  ExerciciosResponse sugerir(Principal usuario, @RequestParam(defaultValue = "") String trecho) {
    long dono = Long.parseLong(usuario.getName());
    return ExerciciosResponse.de(service.sugerir(dono, trecho));
  }
}
