package dev.prumo.agenda.config;

import java.net.URI;
import java.time.Duration;

/** Onde está a API do Google Agenda e quanto se espera por ela. */
public record EnderecoDaAgenda(URI base, Duration conexao, Duration leitura) {}
