package dev.prumo.agenda.controller;

import dev.prumo.comum.ErrosDeRequisicao;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Os erros por campo da agenda. As recusas do Google são tratadas pela área conta. */
@RestControllerAdvice(assignableTypes = EventoController.class)
@Order(Ordered.HIGHEST_PRECEDENCE)
class AgendaErros extends ErrosDeRequisicao {}
