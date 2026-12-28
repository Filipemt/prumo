package dev.prumo.treino.model;

import java.time.Instant;

/** O ponto da linha do tempo de treinos: só vale o que veio antes dele. */
public record Corte(Instant inicio, long sessao) {

  /** Depois de qualquer treino: não corta nenhum. */
  public static final Corte NENHUM =
      new Corte(Instant.parse("9999-01-01T00:00:00Z"), Long.MAX_VALUE);
}
