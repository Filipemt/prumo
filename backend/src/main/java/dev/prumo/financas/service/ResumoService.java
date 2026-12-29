package dev.prumo.financas.service;

import dev.prumo.comum.CamposInvalidosException;
import dev.prumo.financas.model.GastoPorCategoria;
import dev.prumo.financas.model.Resumo;
import dev.prumo.financas.model.SomaPorTipo;
import dev.prumo.financas.model.Totais;
import dev.prumo.financas.repository.LancamentoRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/** O resumo de um mês. O dono é sempre o da sessão, informado por quem chama. */
@Service
public class ResumoService {

  private static final Logger LOG = LoggerFactory.getLogger(ResumoService.class);

  private static final int ULTIMOS = 7;
  private static final int TETO_DE_HOJE = 100;

  private final LancamentoRepository lancamentos;
  private final Clock clock;

  ResumoService(LancamentoRepository lancamentos, Clock clock) {
    this.lancamentos = lancamentos;
    this.clock = clock;
  }

  /**
   * Leitura repetível: todas as consultas veem a mesma fotografia do banco, mesmo com escrita
   * simultânea.
   *
   * @param pedido o mês consultado; {@code null} vale o atual
   */
  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  public Resumo resumo(long dono, YearMonth pedido) {
    // Lido uma vez só: a resposta não mistura dois dias se a meia-noite passar no meio.
    LocalDate hoje = Calendario.hoje(clock);
    YearMonth mesAtual = YearMonth.from(hoje);
    YearMonth mes = pedido == null ? mesAtual : pedido;
    conferir(mes, mesAtual);

    List<SomaPorTipo> somas = lancamentos.somar(dono, mes, mes.atEndOfMonth());
    Totais totais = Totais.de(mes, somas);
    var resumo =
        new Resumo(
            mesAtual,
            lancamentos.primeiraData(dono).map(YearMonth::from).orElse(null),
            totais,
            Resumo.investidoNoMes(somas),
            mes.equals(mesAtual) ? lancamentos.gastosDoDia(dono, hoje, TETO_DE_HOJE) : null,
            GastoPorCategoria.de(lancamentos.somarPorCategoria(dono, mes), totais.gastoDoMes()),
            lancamentos.listar(dono, mes, ULTIMOS, 0));
    LOG.info("Consulta de resumo (usuário {})", dono);
    return resumo;
  }

  private void conferir(YearMonth mes, YearMonth mesAtual) {
    Calendario.conferirMinimo(mes);
    if (mes.isAfter(mesAtual)) {
      throw new CamposInvalidosException(Map.of("mes", "O mês não pode ser futuro."));
    }
  }
}
