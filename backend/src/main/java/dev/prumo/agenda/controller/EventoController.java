package dev.prumo.agenda.controller;

import dev.prumo.agenda.dto.ConsultaDeEventosRequest;
import dev.prumo.agenda.dto.EventoRequest;
import dev.prumo.agenda.dto.EventoResponse;
import dev.prumo.agenda.dto.EventosResponse;
import dev.prumo.agenda.model.Alcance;
import dev.prumo.agenda.service.EscritaDeEventosService;
import dev.prumo.agenda.service.EventoService;
import dev.prumo.comum.CamposInvalidosException;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** A agenda é sempre a do usuário da sessão. */
@RestController
@RequestMapping("/api/agenda/eventos")
class EventoController {

  private final EventoService consulta;
  private final EscritaDeEventosService escrita;

  EventoController(EventoService consulta, EscritaDeEventosService escrita) {
    this.consulta = consulta;
    this.escrita = escrita;
  }

  @GetMapping
  EventosResponse consultar(Principal usuario, @Valid ConsultaDeEventosRequest pedido) {
    return EventosResponse.de(
        consulta.consultar(id(usuario), pedido.primeiroDia(), pedido.ultimoDia()));
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  EventoResponse criar(
      Principal usuario, @Valid @RequestBody EventoRequest pedido, BindingResult campos) {
    exigirValido(campos);
    return EventoResponse.de(escrita.criar(id(usuario), pedido.dados()));
  }

  @PutMapping("/{id}")
  EventoResponse editar(
      Principal usuario,
      @PathVariable String id,
      @RequestParam(required = false) Alcance alcance,
      @Valid @RequestBody EventoRequest pedido,
      BindingResult campos) {
    exigirValido(campos);
    return EventoResponse.de(escrita.editar(id(usuario), id, alcance, pedido.dados()));
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void excluir(
      Principal usuario, @PathVariable String id, @RequestParam(required = false) Alcance alcance) {
    escrita.excluir(id(usuario), id, alcance);
  }

  private static long id(Principal usuario) {
    return Long.parseLong(usuario.getName());
  }

  /**
   * Sem o {@link BindingResult}, o Spring lançaria uma exceção com os valores recusados, que em
   * DEBUG vai para o log.
   */
  private static void exigirValido(BindingResult campos) {
    if (campos.hasErrors()) {
      Map<String, String> erros = new LinkedHashMap<>();
      campos
          .getFieldErrors()
          .forEach(erro -> erros.putIfAbsent(erro.getField(), erro.getDefaultMessage()));
      throw new CamposInvalidosException(erros);
    }
  }
}
