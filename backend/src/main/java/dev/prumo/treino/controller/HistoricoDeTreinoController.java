package dev.prumo.treino.controller;

import dev.prumo.comum.FusoDoPedido;
import dev.prumo.treino.dto.EvolucaoResponse;
import dev.prumo.treino.dto.HistoricoDeTreinoResponse;
import dev.prumo.treino.dto.PaginaDeTreinoRequest;
import dev.prumo.treino.service.HistoricoDeTreinoService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** O dono vem sempre da sessão: o nome do usuário autenticado é o identificador dele. */
@RestController
@RequestMapping("/api/treino")
class HistoricoDeTreinoController {

  private final HistoricoDeTreinoService service;

  HistoricoDeTreinoController(HistoricoDeTreinoService service) {
    this.service = service;
  }

  @GetMapping("/historico")
  HistoricoDeTreinoResponse treinos(
      Principal usuario, FusoDoPedido fuso, @Valid PaginaDeTreinoRequest pedido) {
    return HistoricoDeTreinoResponse.de(
        service.treinos(dono(usuario), fuso.zona(), pedido.antes(), pedido.tamanho()));
  }

  @GetMapping("/exercicios/{id}/cargas")
  EvolucaoResponse cargas(
      Principal usuario,
      FusoDoPedido fuso,
      @PathVariable long id,
      @Valid PaginaDeTreinoRequest pedido) {
    return EvolucaoResponse.de(
        service.evolucao(dono(usuario), fuso.zona(), id, pedido.antes(), pedido.tamanho()));
  }

  private static long dono(Principal usuario) {
    return Long.parseLong(usuario.getName());
  }
}
