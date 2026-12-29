package dev.prumo.treino.service;

import dev.prumo.comum.AposCommit;
import dev.prumo.treino.model.DiaDaSemana;
import dev.prumo.treino.model.FichaDoDia;
import dev.prumo.treino.repository.FichaRepository;
import dev.prumo.treino.repository.SemanaRepository;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** O plano da semana: cada dia tem no máximo uma ficha, e sem ficha é descanso. */
@Service
public class SemanaService {

  private static final Logger LOG = LoggerFactory.getLogger(SemanaService.class);

  private final SemanaRepository semana;
  private final FichaRepository fichas;

  SemanaService(SemanaRepository semana, FichaRepository fichas) {
    this.semana = semana;
    this.fichas = fichas;
  }

  /** Só os dias com ficha. */
  public List<FichaDoDia> planejada(long dono) {
    List<FichaDoDia> dias = semana.listar(dono);
    LOG.info("Consulta da semana (usuário {}, itens {})", dono, dias.size());
    return dias;
  }

  @Transactional
  public List<FichaDoDia> escolher(long dono, DiaDaSemana dia, long ficha) {
    fichas.travarDono(dono);
    if (!fichas.existe(dono, ficha)) {
      throw new FichaNaoEncontradaException();
    }
    semana.escolher(dono, dia, ficha);
    AposCommit.executar(
        () -> LOG.info("Ficha escolhida para o dia (usuário {}, id {})", dono, ficha));
    return semana.listar(dono);
  }

  @Transactional
  public List<FichaDoDia> descansar(long dono, DiaDaSemana dia) {
    fichas.travarDono(dono);
    semana.descansar(dono, dia);
    AposCommit.executar(() -> LOG.info("Dia marcado como descanso (usuário {})", dono));
    return semana.listar(dono);
  }
}
