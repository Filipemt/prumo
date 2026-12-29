package dev.prumo.tarefas.service;

import dev.prumo.comum.CamposInvalidosException;
import dev.prumo.tarefas.model.DiaDoHistorico;
import dev.prumo.tarefas.model.PaginaDoHistorico;
import dev.prumo.tarefas.repository.HistoricoRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** O que foi concluído em cada dia. Só consulta. O dono é sempre o da sessão. */
@Service
public class HistoricoService {

  private static final Logger LOG = LoggerFactory.getLogger(HistoricoService.class);

  /** Depois de qualquer dia que o banco guarde: sem corte, a página começa no mais recente. */
  private static final LocalDate SEM_CORTE = LocalDate.of(10_000, 1, 1);

  private final HistoricoRepository historico;

  HistoricoService(HistoricoRepository historico) {
    this.historico = historico;
  }

  /**
   * A página é cortada por dia, e não por número, para uma conclusão nova não repetir nem pular dia
   * entre uma página e outra.
   *
   * @param antes só dias anteriores a este, ou {@code null} para começar no mais recente
   * @param tamanho quantos dias a página traz
   */
  public PaginaDoHistorico pagina(long dono, LocalDate antes, int tamanho) {
    // Um dia a mais diz se há próxima página.
    List<DiaDoHistorico> dias = historico.listar(dono, corte(antes), tamanho + 1);
    LOG.info(
        "Consulta do histórico de tarefas (usuário {}, dias {})",
        dono,
        Math.min(dias.size(), tamanho));
    if (dias.size() <= tamanho) {
      return new PaginaDoHistorico(dias, null);
    }
    return new PaginaDoHistorico(dias.subList(0, tamanho), dias.get(tamanho - 1).dia());
  }

  /** O banco não aceita qualquer ano que o formato de data aceita. */
  private static LocalDate corte(LocalDate antes) {
    if (antes == null) {
      return SEM_CORTE;
    }
    if (antes.getYear() < 1 || antes.getYear() > 9999) {
      throw new CamposInvalidosException(Map.of("antes", "Valor inválido."));
    }
    return antes;
  }
}
