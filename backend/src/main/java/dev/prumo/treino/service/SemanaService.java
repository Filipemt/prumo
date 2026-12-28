package dev.prumo.treino.service;

import dev.prumo.treino.model.DiaDaSemana;
import dev.prumo.treino.model.FichaDoDia;
import dev.prumo.treino.repository.FichaRepository;
import dev.prumo.treino.repository.SemanaRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** O plano da semana: cada dia tem no máximo uma ficha, e sem ficha é descanso. */
@Service
public class SemanaService {

  private final SemanaRepository semana;
  private final FichaRepository fichas;

  SemanaService(SemanaRepository semana, FichaRepository fichas) {
    this.semana = semana;
    this.fichas = fichas;
  }

  /** Só os dias com ficha. */
  public List<FichaDoDia> planejada(long dono) {
    return semana.listar(dono);
  }

  @Transactional
  public List<FichaDoDia> escolher(long dono, DiaDaSemana dia, long ficha) {
    fichas.travarDono(dono);
    if (fichas.buscar(dono, ficha).isEmpty()) {
      throw new FichaNaoEncontradaException();
    }
    semana.escolher(dono, dia, ficha);
    return semana.listar(dono);
  }

  @Transactional
  public List<FichaDoDia> descansar(long dono, DiaDaSemana dia) {
    fichas.travarDono(dono);
    semana.descansar(dono, dia);
    return semana.listar(dono);
  }
}
