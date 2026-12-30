package dev.prumo.tarefas.service;

import dev.prumo.comum.Calendario;
import dev.prumo.comum.CamposInvalidosException;
import dev.prumo.comum.Requisicao;
import dev.prumo.tarefas.model.Tarefa;
import dev.prumo.tarefas.model.TarefasDoDia;
import dev.prumo.tarefas.model.TipoTarefa;
import dev.prumo.tarefas.repository.ConclusaoRepository;
import dev.prumo.tarefas.repository.TarefaRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Regras das tarefas. O dono é sempre o da sessão, informado por quem chama, e toda operação vale
 * sobre as tarefas de hoje, no fuso de quem pede.
 */
@Service
public class TarefaService {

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
  public TarefasDoDia doDia(long dono, ZoneId fuso) {
    return doDia(dono, hoje(fuso));
  }

  @Transactional
  public Tarefa criar(long dono, ZoneId fuso, TipoTarefa tipo, String titulo, LocalDate prazo) {
    LocalDate hoje = hoje(fuso);
    DadosDeTarefa dados = DadosDeTarefa.conferir(tipo, titulo, prazo, hoje);
    tarefas.travarDono(dono);
    long id = tarefas.inserir(dono, tipo, dados.titulo(), dados.prazo(), hoje);
    Requisicao.registro(id);
    return buscar(dono, id, hoje);
  }

  /** O título novo vale também para a conclusão de hoje; as anteriores ficam como estavam. */
  @Transactional
  public Tarefa editar(long dono, ZoneId fuso, long id, String titulo, LocalDate prazo) {
    LocalDate hoje = hoje(fuso);
    tarefas.travarDono(dono);
    Tarefa tarefa = buscar(dono, id, hoje);
    DadosDeTarefa dados = DadosDeTarefa.conferir(tarefa.tipo(), titulo, prazo, hoje);
    tarefas.editar(dono, id, dados.titulo(), dados.prazo(), hoje);
    conclusoes.renomear(dono, id, hoje, dados.titulo());
    Requisicao.registro(id);
    return buscar(dono, id, hoje);
  }

  @Transactional
  public void remover(long dono, ZoneId fuso, long id) {
    tarefas.travarDono(dono);
    buscar(dono, id, hoje(fuso));
    tarefas.remover(dono, id, clock.instant());
    Requisicao.registro(id);
  }

  /**
   * @param dia o dia que quem pede está vendo; precisa ser hoje
   */
  @Transactional
  public Tarefa concluir(long dono, ZoneId fuso, long id, LocalDate dia, boolean concluida) {
    LocalDate hoje = hoje(fuso);
    if (!hoje.equals(dia)) {
      throw new DiaEncerradoException();
    }
    tarefas.travarDono(dono);
    Tarefa tarefa = buscar(dono, id, hoje);
    if (concluida) {
      conclusoes.gravar(dono, id, hoje, tarefa.titulo());
      Requisicao.registro(id);
    } else {
      conclusoes.apagar(dono, id, hoje);
      Requisicao.registro(id);
    }
    return buscar(dono, id, hoje);
  }

  @Transactional
  public TarefasDoDia reordenar(long dono, ZoneId fuso, TipoTarefa tipo, List<Long> ids) {
    Set<Long> pedidos = new HashSet<>(ids);
    if (pedidos.size() != ids.size()) {
      throw new CamposInvalidosException(Map.of("ids", "Há tarefas repetidas."));
    }
    LocalDate hoje = hoje(fuso);
    tarefas.travarDono(dono);
    Set<Long> daSecao =
        tarefas.listar(dono, tipo, hoje).stream().map(Tarefa::id).collect(Collectors.toSet());
    if (!daSecao.equals(pedidos)) {
      throw new ListaDesatualizadaException();
    }
    for (int i = 0; i < ids.size(); i++) {
      tarefas.posicionar(dono, ids.get(i), i + 1);
    }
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

  private LocalDate hoje(ZoneId fuso) {
    return Calendario.hoje(clock, fuso);
  }
}
