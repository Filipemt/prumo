package dev.prumo.conta.controller;

import dev.prumo.comum.ErrosDeRequisicao;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Erros por campo da escolha de áreas. Vem antes do tratador padrão do Spring. */
@RestControllerAdvice(assignableTypes = AreasController.class)
@Order(Ordered.HIGHEST_PRECEDENCE)
class AreasErros extends ErrosDeRequisicao {}
