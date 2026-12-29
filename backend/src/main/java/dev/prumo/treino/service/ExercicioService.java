package dev.prumo.treino.service;

import dev.prumo.treino.model.Exercicio;
import dev.prumo.treino.repository.ExercicioRepository;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class ExercicioService {

  private static final Logger LOG = LoggerFactory.getLogger(ExercicioService.class);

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
    List<Exercicio> achados = exercicios.buscarPorTrecho(dono, chave, LIMITE_DE_SUGESTOES);
    LOG.info("Consulta de sugestões de exercícios (usuário {}, itens {})", dono, achados.size());
    return achados;
  }
}
