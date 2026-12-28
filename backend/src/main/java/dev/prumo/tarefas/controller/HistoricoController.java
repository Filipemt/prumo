package dev.prumo.tarefas.controller;

import dev.prumo.tarefas.dto.HistoricoRequest;
import dev.prumo.tarefas.dto.HistoricoResponse;
import dev.prumo.tarefas.service.HistoricoService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** O dono vem sempre da sessão: o nome do usuário autenticado é o identificador dele. */
@RestController
@RequestMapping("/api/tarefas/historico")
class HistoricoController {

  private final HistoricoService service;

  HistoricoController(HistoricoService service) {
    this.service = service;
  }

  @GetMapping
  HistoricoResponse listar(Principal usuario, @Valid HistoricoRequest pedido) {
    long dono = Long.parseLong(usuario.getName());
    return HistoricoResponse.de(service.pagina(dono, pedido.antes(), pedido.tamanho()));
  }
}
