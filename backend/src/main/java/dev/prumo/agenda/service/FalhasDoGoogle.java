package dev.prumo.agenda.service;

import dev.prumo.conta.service.UsoDaAgendaException;
import dev.prumo.conta.service.UsoDaAgendaException.Motivo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

final class FalhasDoGoogle {

  private static final Logger LOG = LoggerFactory.getLogger(FalhasDoGoogle.class);

  private FalhasDoGoogle() {}

  static UsoDaAgendaException indisponivel(RestClientException falha) {
    // Só o status: a mensagem da falha pode trazer dados da agenda.
    LOG.warn(
        "Falha ao usar o Google Agenda (status: {})",
        falha instanceof RestClientResponseException resposta
            ? resposta.getStatusCode().value()
            : "sem resposta legível");
    return new UsoDaAgendaException(Motivo.GOOGLE_INDISPONIVEL);
  }

  static UsoDaAgendaException paginasDemais() {
    LOG.warn("Falha ao usar o Google Agenda (páginas demais)");
    return new UsoDaAgendaException(Motivo.GOOGLE_INDISPONIVEL);
  }
}
