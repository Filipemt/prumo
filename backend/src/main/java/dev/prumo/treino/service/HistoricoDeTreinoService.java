package dev.prumo.treino.service;

import dev.prumo.comum.CamposInvalidosException;
import dev.prumo.treino.model.CargaDoTreino;
import dev.prumo.treino.model.Corte;
import dev.prumo.treino.model.Evolucao;
import dev.prumo.treino.model.Exercicio;
import dev.prumo.treino.model.ExercicioDaSessao;
import dev.prumo.treino.model.PaginaDeTreino;
import dev.prumo.treino.model.Sessao;
import dev.prumo.treino.repository.ExercicioRepository;
import dev.prumo.treino.repository.HistoricoDeTreinoRepository;
import dev.prumo.treino.repository.SessaoRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Os treinos encerrados. Só consulta. O dono é sempre o da sessão de login.
 *
 * <p>A página continua a partir de um treino, e não por número, para um treino encerrado entre duas
 * páginas não repetir nem pular nenhum.
 */
@Service
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
public class HistoricoDeTreinoService {

  private static final Logger LOG = LoggerFactory.getLogger(HistoricoDeTreinoService.class);

  private final SessaoRepository sessoes;
  private final HistoricoDeTreinoRepository historico;
  private final ExercicioRepository exercicios;
  private final Clock clock;

  HistoricoDeTreinoService(
      SessaoRepository sessoes,
      HistoricoDeTreinoRepository historico,
      ExercicioRepository exercicios,
      Clock clock) {
    this.sessoes = sessoes;
    this.historico = historico;
    this.exercicios = exercicios;
    this.clock = clock;
  }

  /**
   * Cada treino só com os exercícios feitos.
   *
   * @param antes o treino a partir do qual continuar, ou {@code null} para começar no mais recente
   */
  public PaginaDeTreino<Sessao> treinos(long dono, Long antes, int tamanho) {
    LocalDate hoje = Momento.de(clock).hoje();
    // Um treino a mais diz se há próxima página.
    List<Sessao> lidos =
        sessoes.encerradas(dono, hoje, corte(dono, antes), tamanho + 1).stream()
            .map(HistoricoDeTreinoService::soFeitos)
            .toList();
    LOG.info(
        "Consulta do histórico de treinos (usuário {}, itens {})",
        dono,
        Math.min(lidos.size(), tamanho));
    return PaginaDeTreino.de(lidos, tamanho, Sessao::id);
  }

  public Evolucao evolucao(long dono, long exercicio, Long antes, int tamanho) {
    Exercicio achado =
        exercicios.buscar(dono, exercicio).orElseThrow(ExercicioNaoEncontradoException::new);
    LocalDate hoje = Momento.de(clock).hoje();
    List<CargaDoTreino> lidas =
        historico.cargas(dono, exercicio, hoje, corte(dono, antes), tamanho + 1);
    LOG.info(
        "Consulta de evolução de carga (usuário {}, id {}, itens {})",
        dono,
        exercicio,
        Math.min(lidas.size(), tamanho));
    return new Evolucao(achado, PaginaDeTreino.de(lidas, tamanho, CargaDoTreino::sessaoId));
  }

  private Corte corte(long dono, Long antes) {
    if (antes == null) {
      return Corte.NENHUM;
    }
    return sessoes
        .inicioDe(dono, antes)
        .map(inicio -> new Corte(inicio, antes))
        .orElseThrow(() -> new CamposInvalidosException(Map.of("antes", "Valor inválido.")));
  }

  private static Sessao soFeitos(Sessao sessao) {
    return sessao.com(sessao.exercicios().stream().filter(ExercicioDaSessao::feito).toList());
  }
}
