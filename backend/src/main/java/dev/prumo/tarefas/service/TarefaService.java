package dev.prumo.tarefas.service;

import dev.prumo.comum.AposCommit;
import dev.prumo.comum.Calendario;
import dev.prumo.comum.CamposInvalidosException;
import dev.prumo.tarefas.model.Tarefa;
import dev.prumo.tarefas.model.TarefasDoDia;
import dev.prumo.tarefas.model.TipoTarefa;
import dev.prumo.tarefas.repository.ConclusaoRepository;
import dev.prumo.tarefas.repository.TarefaRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Regras das tarefas. O dono é sempre o da sessão, informado por quem chama, e toda operação vale
 * sobre as tarefas de hoje.
 */
@Service
public class TarefaService {

  private static final Logger LOG = LoggerFactory.getLogger(TarefaService.class);

  private final TarefaRepository tarefas;
  private final ConclusaoRepository conclusoes;
  private final Clock clock;

  TarefaService(TarefaRepository tarefas, ConclusaoRepository conclusoes, Clock clock) {
    this.tarefas = tarefas;
    this.conclusoes = conclusoes;
    this.clock = clock;
  }

  /** As duas seções saem do mesmo retrato do banco. */
  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  public TarefasDoDia doDia(long dono) {
    TarefasDoDia lidas = doDia(dono, hoje());
    LOG.info(
        "Consulta das tarefas do dia (usuário {}, itens {})",
        dono,
        lidas.diarias().size() + lidas.avulsas().size());
    return lidas;
  }

  @Transactional
  public Tarefa criar(long dono, TipoTarefa tipo, String titulo, LocalDate prazo) {
    LocalDate hoje = hoje();
    DadosDeTarefa dados = DadosDeTarefa.conferir(tipo, titulo, prazo, hoje);
    tarefas.travarDono(dono);
    long id = tarefas.inserir(dono, tipo, dados.titulo(), dados.prazo(), hoje);
    AposCommit.executar(() -> LOG.info("Tarefa criada (usuário {}, id {})", dono, id));
    return buscar(dono, id, hoje);
  }

  /** O título novo vale também para a conclusão de hoje; as anteriores ficam como estavam. */
  @Transactional
  public Tarefa editar(long dono, long id, String titulo, LocalDate prazo) {
    LocalDate hoje = hoje();
    tarefas.travarDono(dono);
    Tarefa tarefa = buscar(dono, id, hoje);
    DadosDeTarefa dados = DadosDeTarefa.conferir(tarefa.tipo(), titulo, prazo, hoje);
    tarefas.editar(dono, id, dados.titulo(), dados.prazo(), hoje);
    conclusoes.renomear(dono, id, hoje, dados.titulo());
    AposCommit.executar(() -> LOG.info("Tarefa editada (usuário {}, id {})", dono, id));
    return buscar(dono, id, hoje);
  }

  @Transactional
  public void remover(long dono, long id) {
    tarefas.travarDono(dono);
    buscar(dono, id, hoje());
    tarefas.remover(dono, id, clock.instant());
    AposCommit.executar(() -> LOG.info("Tarefa removida (usuário {}, id {})", dono, id));
  }

  /**
   * @param dia o dia que quem pede está vendo; precisa ser hoje
   */
  @Transactional
  public Tarefa concluir(long dono, long id, LocalDate dia, boolean concluida) {
    LocalDate hoje = hoje();
    if (!hoje.equals(dia)) {
      throw new DiaEncerradoException();
    }
    tarefas.travarDono(dono);
    Tarefa tarefa = buscar(dono, id, hoje);
    if (concluida) {
      conclusoes.gravar(dono, id, hoje, tarefa.titulo());
      AposCommit.executar(() -> LOG.info("Tarefa concluída (usuário {}, id {})", dono, id));
    } else {
      conclusoes.apagar(dono, id, hoje);
      AposCommit.executar(
          () -> LOG.info("Conclusão de tarefa desfeita (usuário {}, id {})", dono, id));
    }
    return buscar(dono, id, hoje);
  }

  @Transactional
  public TarefasDoDia reordenar(long dono, TipoTarefa tipo, List<Long> ids) {
    Set<Long> pedidos = new HashSet<>(ids);
    if (pedidos.size() != ids.size()) {
      throw new CamposInvalidosException(Map.of("ids", "Há tarefas repetidas."));
    }
    LocalDate hoje = hoje();
    tarefas.travarDono(dono);
    Set<Long> daSecao =
        tarefas.listar(dono, tipo, hoje).stream().map(Tarefa::id).collect(Collectors.toSet());
    if (!daSecao.equals(pedidos)) {
      throw new ListaDesatualizadaException();
    }
    for (int i = 0; i < ids.size(); i++) {
      tarefas.posicionar(dono, ids.get(i), i + 1);
    }
    AposCommit.executar(
        () -> LOG.info("Tarefas reordenadas (usuário {}, itens {})", dono, ids.size()));
    return doDia(dono, hoje);
  }

  private TarefasDoDia doDia(long dono, LocalDate dia) {
    return new TarefasDoDia(
        dia,
        tarefas.listar(dono, TipoTarefa.DIARIA, dia),
        tarefas.listar(dono, TipoTarefa.AVULSA, dia));
  }

  private Tarefa buscar(long dono, long id, LocalDate dia) {
    return tarefas.buscar(dono, id, dia).orElseThrow(TarefaNaoEncontradaException::new);
  }

  private LocalDate hoje() {
    return Calendario.hoje(clock);
  }
}
