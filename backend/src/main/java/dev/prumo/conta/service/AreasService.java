package dev.prumo.conta.service;

import dev.prumo.conta.model.Areas;
import dev.prumo.conta.model.AreasDoUsuario;
import dev.prumo.conta.repository.AreasRepository;
import java.time.Clock;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Quais áreas cada pessoa usa. Só esconde: nada aqui toca nos dados das áreas. */
@Service
public class AreasService {

  private static final Logger LOG = LoggerFactory.getLogger(AreasService.class);

  private final AreasRepository areas;
  private final Clock clock;

  AreasService(AreasRepository areas, Clock clock) {
    this.areas = areas;
    this.clock = clock;
  }

  public AreasDoUsuario consultar(long usuarioId) {
    return areas
        .buscar(usuarioId)
        .orElseThrow(() -> new IllegalStateException("Usuário da sessão não existe."));
  }

  public AreasDoUsuario escolher(long usuarioId, Areas escolhidas) {
    if (!areas.gravar(usuarioId, escolhidas, Instant.now(clock))) {
      throw new IllegalStateException("Usuário da sessão não existe.");
    }
    LOG.info("Áreas escolhidas (usuário {})", usuarioId);
    return new AreasDoUsuario(escolhidas, true);
  }
}
