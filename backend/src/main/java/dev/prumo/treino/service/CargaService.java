package dev.prumo.treino.service;

import dev.prumo.treino.model.ExercicioDaSessao;
import dev.prumo.treino.model.Sessao;
import dev.prumo.treino.repository.CargaRepository;
import dev.prumo.treino.repository.ExercicioRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/** A última carga de cada exercício. */
@Service
public class CargaService {

  /** Depois de qualquer treino: não corta nenhum. */
  private static final Instant SEM_CORTE = Instant.parse("9999-01-01T00:00:00Z");

  private final CargaRepository cargas;
  private final ExercicioRepository exercicios;
  private final Clock clock;

  CargaService(CargaRepository cargas, ExercicioRepository exercicios, Clock clock) {
    this.cargas = cargas;
    this.exercicios = exercicios;
    this.clock = clock;
  }

  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  public Optional<BigDecimal> ultima(long dono, long exercicio) {
    if (!exercicios.existe(dono, exercicio)) {
      throw new ExercicioNaoEncontradoException();
    }
    Map<Long, BigDecimal> achada = ultimas(dono, List.of(exercicio), Momento.de(clock).hoje());
    return Optional.ofNullable(achada.get(exercicio));
  }

  Map<Long, BigDecimal> ultimas(long dono, Collection<Long> ids, LocalDate hoje) {
    return cargas.ultimas(dono, ids, hoje, SEM_CORTE, Long.MAX_VALUE);
  }

  /** O treino comparado com o que veio antes dele. */
  Sessao comparar(long dono, Sessao sessao, LocalDate hoje) {
    List<Long> ids =
        sessao.exercicios().stream().map(e -> e.planejado().exercicioId()).distinct().toList();
    Map<Long, BigDecimal> anteriores =
        cargas.ultimas(dono, ids, hoje, sessao.inicio(), sessao.id());
    return sessao.com(sessao.exercicios().stream().map(e -> comparado(e, anteriores)).toList());
  }

  private static ExercicioDaSessao comparado(
      ExercicioDaSessao exercicio, Map<Long, BigDecimal> anteriores) {
    return exercicio.planejado().pesoDoCorpo()
        ? exercicio
        : exercicio.comUltimaCarga(anteriores.get(exercicio.planejado().exercicioId()));
  }
}
