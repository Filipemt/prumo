package dev.prumo.agenda.controller;

import dev.prumo.agenda.dto.ConsultaDeEventosRequest;
import dev.prumo.agenda.dto.EventosResponse;
import dev.prumo.agenda.service.EventoService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** A agenda é sempre a do usuário da sessão. */
@RestController
@RequestMapping("/api/agenda/eventos")
class EventoController {

  private final EventoService service;

  EventoController(EventoService service) {
    this.service = service;
  }

  @GetMapping
  EventosResponse consultar(Principal usuario, @Valid ConsultaDeEventosRequest pedido) {
    return EventosResponse.de(
        service.consultar(
            Long.parseLong(usuario.getName()), pedido.primeiroDia(), pedido.ultimoDia()));
  }
}
