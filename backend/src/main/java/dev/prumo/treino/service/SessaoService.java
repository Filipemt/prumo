package dev.prumo.treino.service;

import dev.prumo.comum.CamposInvalidosException;
import dev.prumo.comum.Requisicao;
import dev.prumo.treino.model.ExercicioDaSessao;
import dev.prumo.treino.model.Ficha;
import dev.prumo.treino.model.Sessao;
import dev.prumo.treino.repository.FichaRepository;
import dev.prumo.treino.repository.SessaoRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.ZoneId;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Regras do treino em andamento. O dono é sempre o da sessão de login, e a hora é lida depois da
 * trava, para valer no momento em que se grava.
 */
@Service
public class SessaoService {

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
  public Sessao iniciar(long dono, ZoneId fuso, long fichaId) {
    fichas.travarDono(dono);
    Momento momento = Momento.de(clock, fuso);
    Ficha ficha = fichas.buscar(dono, fichaId).orElseThrow(FichaNaoEncontradaException::new);
    if (sessoes.haNaoConcluida(dono, momento.hoje())) {
      throw new TreinoRecusadoException("Já há um treino em andamento.");
    }
    long id = sessoes.iniciar(dono, ficha.id(), ficha.nome(), momento.hoje(), momento.agora());
    Requisicao.registro(id);
    return resumo(dono, id, momento);
  }

  /** Vale para o treino em andamento e para o concluído hoje. A carga vazia apaga a gravada. */
  @Transactional
  public Sessao marcar(
      long dono, ZoneId fuso, long id, int posicao, boolean feito, BigDecimal carga) {
    fichas.travarDono(dono);
    Momento momento = Momento.de(clock, fuso);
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
    Requisicao.registro(id);
    return resumo(dono, id, momento);
  }

  @Transactional
  public Sessao concluir(long dono, ZoneId fuso, long id) {
    fichas.travarDono(dono);
    Momento momento = Momento.de(clock, fuso);
    exigirEmAndamento(buscar(dono, id), momento);
    sessoes.concluir(dono, id, momento.agora());
    Requisicao.registro(id);
    return resumo(dono, id, momento);
  }

  /** O treino em andamento é apagado sem deixar registro. */
  @Transactional
  public void descartar(long dono, ZoneId fuso, long id) {
    fichas.travarDono(dono);
    exigirEmAndamento(buscar(dono, id), Momento.de(clock, fuso));
    sessoes.apagar(dono, id);
    Requisicao.registro(id);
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
