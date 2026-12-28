package dev.prumo.treino.controller;

import dev.prumo.treino.dto.FichaRequest;
import dev.prumo.treino.dto.FichaResponse;
import dev.prumo.treino.dto.FichasResponse;
import dev.prumo.treino.service.FichaService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** O dono vem sempre da sessão: o nome do usuário autenticado é o identificador dele. */
@RestController
@RequestMapping("/api/treino/fichas")
class FichaController {

  private final FichaService service;

  FichaController(FichaService service) {
    this.service = service;
  }

  @GetMapping
  FichasResponse listar(Principal usuario) {
    return FichasResponse.de(service.listar(dono(usuario)));
  }

  @GetMapping("/{id}")
  FichaResponse buscar(Principal usuario, @PathVariable long id) {
    return FichaResponse.de(service.buscar(dono(usuario), id));
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  FichaResponse criar(Principal usuario, @Valid @RequestBody FichaRequest pedido) {
    return FichaResponse.de(
        service.criar(dono(usuario), pedido.nome(), pedido.descricao(), pedido.informados()));
  }

  @PutMapping("/{id}")
  FichaResponse editar(
      Principal usuario, @PathVariable long id, @Valid @RequestBody FichaRequest pedido) {
    return FichaResponse.de(
        service.editar(dono(usuario), id, pedido.nome(), pedido.descricao(), pedido.informados()));
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void excluir(Principal usuario, @PathVariable long id) {
    service.excluir(dono(usuario), id);
  }

  private static long dono(Principal usuario) {
    return Long.parseLong(usuario.getName());
  }
}
