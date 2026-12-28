package dev.prumo.treino.service;

import dev.prumo.treino.model.Exercicio;
import dev.prumo.treino.repository.ExercicioRepository;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class ExercicioService {

  private static final int LIMITE_DE_SUGESTOES = 20;

  private final ExercicioRepository exercicios;

  ExercicioService(ExercicioRepository exercicios) {
    this.exercicios = exercicios;
  }

  /** Sem trecho não há sugestão. */
  public List<Exercicio> sugerir(long dono, String trecho) {
    String chave = TextoDeTreino.chave(trecho);
    if (chave.isEmpty() || chave.indexOf('\0') >= 0) {
      return List.of();
    }
    return exercicios.buscarPorTrecho(dono, chave, LIMITE_DE_SUGESTOES);
  }
}
