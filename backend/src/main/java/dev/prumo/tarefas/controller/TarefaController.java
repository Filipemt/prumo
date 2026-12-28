package dev.prumo.tarefas.controller;

import dev.prumo.tarefas.dto.EdicaoDeTarefaRequest;
import dev.prumo.tarefas.dto.NovaTarefaRequest;
import dev.prumo.tarefas.dto.OrdemRequest;
import dev.prumo.tarefas.dto.TarefaResponse;
import dev.prumo.tarefas.dto.TarefasDoDiaResponse;
import dev.prumo.tarefas.service.TarefaService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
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
@RequestMapping("/api/tarefas")
class TarefaController {

  private static final String CONCLUSAO = "/{id}/conclusoes/{dia}";

  private final TarefaService service;

  TarefaController(TarefaService service) {
    this.service = service;
  }

  @GetMapping
  TarefasDoDiaResponse doDia(Principal usuario) {
    return TarefasDoDiaResponse.de(service.doDia(dono(usuario)));
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  TarefaResponse criar(Principal usuario, @Valid @RequestBody NovaTarefaRequest pedido) {
    return TarefaResponse.de(
        service.criar(dono(usuario), pedido.tipo(), pedido.titulo(), pedido.prazo()));
  }

  @PutMapping("/{id}")
  TarefaResponse editar(
      Principal usuario, @PathVariable long id, @RequestBody EdicaoDeTarefaRequest pedido) {
    return TarefaResponse.de(service.editar(dono(usuario), id, pedido.titulo(), pedido.prazo()));
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void remover(Principal usuario, @PathVariable long id) {
    service.remover(dono(usuario), id);
  }

  @PutMapping(CONCLUSAO)
  TarefaResponse marcar(
      Principal usuario,
      @PathVariable long id,
      @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dia) {
    return TarefaResponse.de(service.concluir(dono(usuario), id, dia, true));
  }

  @DeleteMapping(CONCLUSAO)
  TarefaResponse desmarcar(
      Principal usuario,
      @PathVariable long id,
      @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dia) {
    return TarefaResponse.de(service.concluir(dono(usuario), id, dia, false));
  }

  @PutMapping("/ordem")
  TarefasDoDiaResponse reordenar(Principal usuario, @Valid @RequestBody OrdemRequest pedido) {
    return TarefasDoDiaResponse.de(service.reordenar(dono(usuario), pedido.tipo(), pedido.ids()));
  }

  private static long dono(Principal usuario) {
    return Long.parseLong(usuario.getName());
  }
}
