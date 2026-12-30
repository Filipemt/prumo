package dev.prumo.treino.controller;

import dev.prumo.comum.FusoDoPedido;
import dev.prumo.treino.dto.InicioDeSessaoRequest;
import dev.prumo.treino.dto.MarcacaoRequest;
import dev.prumo.treino.dto.SessaoResponse;
import dev.prumo.treino.service.SessaoService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/treino/sessoes")
class SessaoController {

  private final SessaoService service;

  SessaoController(SessaoService service) {
    this.service = service;
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  SessaoResponse iniciar(
      Principal usuario, FusoDoPedido fuso, @Valid @RequestBody InicioDeSessaoRequest pedido) {
    return SessaoResponse.de(service.iniciar(dono(usuario), fuso.zona(), pedido.fichaId()));
  }

  @PutMapping("/{id}/exercicios/{posicao}")
  SessaoResponse marcar(
      Principal usuario,
      FusoDoPedido fuso,
      @PathVariable long id,
      @PathVariable int posicao,
      @Valid @RequestBody MarcacaoRequest pedido) {
    return SessaoResponse.de(
        service.marcar(dono(usuario), fuso.zona(), id, posicao, pedido.feito(), pedido.carga()));
  }

  @PostMapping("/{id}/conclusao")
  SessaoResponse concluir(Principal usuario, FusoDoPedido fuso, @PathVariable long id) {
    return SessaoResponse.de(service.concluir(dono(usuario), fuso.zona(), id));
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void descartar(Principal usuario, FusoDoPedido fuso, @PathVariable long id) {
    service.descartar(dono(usuario), fuso.zona(), id);
  }

  private static long dono(Principal usuario) {
    return Long.parseLong(usuario.getName());
  }
}
