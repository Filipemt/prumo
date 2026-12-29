package dev.prumo.treino.service;

import dev.prumo.treino.model.DiaDaSemana;
import dev.prumo.treino.model.ExercicioDaFicha;
import dev.prumo.treino.model.Ficha;
import dev.prumo.treino.model.Sessao;
import dev.prumo.treino.model.TreinoDoDia;
import dev.prumo.treino.repository.FichaRepository;
import dev.prumo.treino.repository.SemanaRepository;
import dev.prumo.treino.repository.SessaoRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/** A ficha prevista para hoje e os treinos já abertos no dia. */
@Service
public class TreinoDoDiaService {

  private static final Logger LOG = LoggerFactory.getLogger(TreinoDoDiaService.class);

  private final SemanaRepository semana;
  private final FichaRepository fichas;
  private final SessaoRepository sessoes;
  private final CargaService cargas;
  private final Clock clock;

  TreinoDoDiaService(
      SemanaRepository semana,
      FichaRepository fichas,
      SessaoRepository sessoes,
      CargaService cargas,
      Clock clock) {
    this.semana = semana;
    this.fichas = fichas;
    this.sessoes = sessoes;
    this.cargas = cargas;
    this.clock = clock;
  }

  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  public TreinoDoDia hoje(long dono) {
    LocalDate hoje = Momento.de(clock).hoje();
    Ficha ficha = planejada(dono, hoje);
    Map<Long, BigDecimal> ultimas =
        ficha == null ? Map.of() : cargas.ultimas(dono, comCarga(ficha), hoje);
    List<Sessao> treinos =
        sessoes.doDia(dono, hoje).stream().map(s -> cargas.comparar(dono, s, hoje)).toList();
    LOG.info("Consulta do treino de hoje (usuário {}, treinos {})", dono, treinos.size());
    return new TreinoDoDia(hoje, ficha, ultimas, treinos);
  }

  private Ficha planejada(long dono, LocalDate dia) {
    DiaDaSemana hoje = DiaDaSemana.values()[dia.getDayOfWeek().getValue() - 1];
    return semana.listar(dono).stream()
        .filter(f -> f.dia() == hoje)
        .findFirst()
        .flatMap(f -> fichas.buscar(dono, f.fichaId()))
        .orElse(null);
  }

  /** Peso do corpo não tem carga, mesmo que o exercício já tenha tido em outra ficha. */
  private static List<Long> comCarga(Ficha ficha) {
    return ficha.exercicios().stream()
        .filter(e -> !e.pesoDoCorpo())
        .map(ExercicioDaFicha::exercicioId)
        .distinct()
        .toList();
  }
}
