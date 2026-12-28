package dev.prumo.tarefas.repository;

import dev.prumo.tarefas.model.DiaDoHistorico;
import dev.prumo.tarefas.model.TarefaConcluida;
import dev.prumo.tarefas.model.TipoTarefa;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Toda consulta filtra pelo dono. */
@Repository
public class HistoricoRepository {

  private static final int LIMITE_DO_DIA = 1000;

  /**
   * Os dias saem primeiro, para nenhum ser cortado no meio pela página. A tarefa removida entra:
   * não há filtro por {@code removida_em}.
   */
  private static final String CONCLUSOES =
      """
      with dias as (
        select distinct dia from conclusao
        where usuario_id = :dono and dia < :antes
        order by dia desc
        limit :dias)
      select dia, tarefa_id, tipo, titulo
      from (
        select c.id, c.dia, c.tarefa_id, t.tipo, c.titulo,
          row_number() over (partition by c.dia order by c.id) as ordem
        from conclusao c
        join tarefa t on t.id = c.tarefa_id
        where c.usuario_id = :dono and c.dia in (select dia from dias)) concluidas
      where ordem <= :limite
      order by dia desc, id
      """;

  private final JdbcClient jdbc;

  HistoricoRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /** Até {@code dias} dias com conclusão anteriores a {@code antes}, o mais recente primeiro. */
  public List<DiaDoHistorico> listar(long dono, LocalDate antes, int dias) {
    Map<LocalDate, List<TarefaConcluida>> porDia = new LinkedHashMap<>();
    jdbc.sql(CONCLUSOES)
        .param("dono", dono)
        .param("antes", antes)
        .param("dias", dias)
        .param("limite", LIMITE_DO_DIA)
        .query(row -> {
          porDia
              .computeIfAbsent(row.getObject("dia", LocalDate.class), dia -> new ArrayList<>())
              .add(
                  new TarefaConcluida(
                      row.getLong("tarefa_id"),
                      TipoTarefa.valueOf(row.getString("tipo")),
                      row.getString("titulo")));
        });
    return porDia.entrySet().stream()
        .map(dia -> new DiaDoHistorico(dia.getKey(), dia.getValue()))
        .toList();
  }
}
