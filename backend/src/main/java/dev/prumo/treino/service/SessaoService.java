package dev.prumo.treino.service;

import dev.prumo.comum.AposCommit;
import dev.prumo.comum.CamposInvalidosException;
import dev.prumo.treino.model.ExercicioDaSessao;
import dev.prumo.treino.model.Ficha;
import dev.prumo.treino.model.Sessao;
import dev.prumo.treino.repository.FichaRepository;
import dev.prumo.treino.repository.SessaoRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Regras do treino em andamento. O dono é sempre o da sessão de login, e a hora é lida depois da
 * trava, para valer no momento em que se grava.
 */
@Service
public class SessaoService {

  private static final Logger LOG = LoggerFactory.getLogger(SessaoService.class);

  private final SessaoRepository sessoes;
  private final FichaRepository fichas;
  private final CargaService cargas;
  private final Clock clock;

  SessaoService(
      SessaoRepository sessoes, FichaRepository fichas, CargaService cargas, Clock clock) {
    this.sessoes = sessoes;
    this.fichas = fichas;
    this.cargas = cargas;
    this.clock = clock;
  }

  @Transactional
  public Sessao iniciar(long dono, long fichaId) {
    fichas.travarDono(dono);
    Momento momento = Momento.de(clock);
    Ficha ficha = fichas.buscar(dono, fichaId).orElseThrow(FichaNaoEncontradaException::new);
    if (sessoes.haNaoConcluida(dono, momento.hoje())) {
      throw new TreinoRecusadoException("Já há um treino em andamento.");
    }
    long id = sessoes.iniciar(dono, ficha.id(), ficha.nome(), momento.hoje(), momento.agora());
    AposCommit.executar(() -> LOG.info("Treino iniciado (usuário {}, id {})", dono, id));
    return resumo(dono, id, momento);
  }

  /** Vale para o treino em andamento e para o concluído hoje. A carga vazia apaga a gravada. */
  @Transactional
  public Sessao marcar(long dono, long id, int posicao, boolean feito, BigDecimal carga) {
    fichas.travarDono(dono);
    Momento momento = Momento.de(clock);
    Sessao sessao = buscar(dono, id);
    if (!sessao.dia().equals(momento.hoje())) {
      throw new TreinoRecusadoException("Só o treino de hoje pode ser corrigido.");
    }
    if (carga != null && pesoDoCorpo(sessao, posicao)) {
      throw new CamposInvalidosException(
          Map.of("carga", "Exercício de peso do corpo não tem carga."));
    }
    if (!sessoes.marcar(dono, id, posicao, feito, carga)) {
      throw new ExercicioNaoEncontradoException();
    }
    AposCommit.executar(() ->
        LOG.info(
            "Exercício do treino marcado (usuário {}, id {}) na posição {}", dono, id, posicao));
    return resumo(dono, id, momento);
  }

  @Transactional
  public Sessao concluir(long dono, long id) {
    fichas.travarDono(dono);
    Momento momento = Momento.de(clock);
    exigirEmAndamento(buscar(dono, id), momento);
    sessoes.concluir(dono, id, momento.agora());
    AposCommit.executar(() -> LOG.info("Treino concluído (usuário {}, id {})", dono, id));
    return resumo(dono, id, momento);
  }

  /** O treino em andamento é apagado sem deixar registro. */
  @Transactional
  public void descartar(long dono, long id) {
    fichas.travarDono(dono);
    exigirEmAndamento(buscar(dono, id), Momento.de(clock));
    sessoes.apagar(dono, id);
    AposCommit.executar(() -> LOG.info("Treino descartado (usuário {}, id {})", dono, id));
  }

  private static void exigirEmAndamento(Sessao sessao, Momento momento) {
    if (!sessao.emAndamento(momento.hoje())) {
      throw new TreinoRecusadoException("Este treino não está em andamento.");
    }
  }

  private static boolean pesoDoCorpo(Sessao sessao, int posicao) {
    return sessao.exercicios().stream()
        .filter(e -> e.posicao() == posicao)
        .map(ExercicioDaSessao::planejado)
        .anyMatch(planejado -> planejado.pesoDoCorpo());
  }

  private Sessao buscar(long dono, long id) {
    return sessoes.buscar(dono, id).orElseThrow(SessaoNaoEncontradaException::new);
  }

  private Sessao resumo(long dono, long id, Momento momento) {
    return cargas.comparar(dono, buscar(dono, id), momento.hoje());
  }
}
