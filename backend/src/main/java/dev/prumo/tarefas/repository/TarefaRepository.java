package dev.prumo.tarefas.repository;

import dev.prumo.tarefas.model.Tarefa;
import dev.prumo.tarefas.model.TipoTarefa;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Toda consulta filtra pelo dono. */
@Repository
public class TarefaRepository {

  /** Teto de cada seção do dia. */
  private static final int LIMITE_DA_SECAO = 500;

  /**
   * As que aparecem em um dia: a diária, sempre; a avulsa, até o fim do dia em que foi concluída
   * ou, sem conclusão, até o prazo ou só no dia de referência.
   */
  private static final String VISIVEIS =
      """
      select t.id, t.tipo, t.titulo, t.prazo, c.id is not null as concluida
      from tarefa t
      left join conclusao c on c.tarefa_id = t.id and c.dia = :dia
      where t.usuario_id = :dono and t.removida_em is null
        and (t.tipo = 'DIARIA'
          or not exists (select 1 from conclusao a where a.tarefa_id = t.id and a.dia < :dia)
            and (c.id is not null
              or coalesce(t.prazo >= :dia, t.dia_de_referencia = :dia)))
      """;

  private final JdbcClient jdbc;

  TarefaRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /**
   * Até o fim da transação, as outras escritas de tarefa do mesmo dono esperam: posições não se
   * repetem, e o que foi lido continua valendo na gravação.
   */
  public void travarDono(long dono) {
    jdbc.sql("select pg_advisory_xact_lock(hashtext('tarefa'), hashtext(?))")
        .param(Long.toString(dono))
        .query()
        .singleRow();
  }

  /** Entra no fim da seção. */
  public long inserir(long dono, TipoTarefa tipo, String titulo, LocalDate prazo, LocalDate dia) {
    return jdbc.sql(
            """
            insert into tarefa (usuario_id, tipo, titulo, prazo, dia_de_referencia, posicao)
            select :dono, :tipo, :titulo, :prazo, :dia, coalesce(max(posicao), 0) + 1
            from tarefa
            where usuario_id = :dono and tipo = :tipo and removida_em is null
            returning id
            """)
        .param("dono", dono)
        .param("tipo", tipo.name())
        .param("titulo", titulo)
        .param("prazo", prazo)
        .param("dia", dia)
        .query(Long.class)
        .single();
  }

  public List<Tarefa> listar(long dono, TipoTarefa tipo, LocalDate dia) {
    return jdbc.sql(VISIVEIS + "and t.tipo = :tipo order by t.posicao, t.id limit :limite")
        .param("dono", dono)
        .param("dia", dia)
        .param("tipo", tipo.name())
        .param("limite", LIMITE_DA_SECAO)
        .query((row, n) -> tarefa(row))
        .list();
  }

  public Optional<Tarefa> buscar(long dono, long id, LocalDate dia) {
    return jdbc.sql(VISIVEIS + "and t.id = :id")
        .param("dono", dono)
        .param("dia", dia)
        .param("id", id)
        .query((row, n) -> tarefa(row))
        .optional();
  }

  public void editar(long dono, long id, String titulo, LocalDate prazo, LocalDate dia) {
    jdbc.sql(
            """
            update tarefa set titulo = ?, prazo = ?, dia_de_referencia = ?
            where usuario_id = ? and id = ?
            """)
        .params(titulo, prazo, dia, dono, id)
        .update();
  }

  public void remover(long dono, long id, Instant agora) {
    jdbc.sql("update tarefa set removida_em = ? where usuario_id = ? and id = ?")
        .params(Timestamp.from(agora), dono, id)
        .update();
  }

  public void posicionar(long dono, long id, int posicao) {
    jdbc.sql("update tarefa set posicao = ? where usuario_id = ? and id = ?")
        .params(posicao, dono, id)
        .update();
  }

  private static Tarefa tarefa(ResultSet row) throws SQLException {
    return new Tarefa(
        row.getLong("id"),
        TipoTarefa.valueOf(row.getString("tipo")),
        row.getString("titulo"),
        row.getObject("prazo", LocalDate.class),
        row.getBoolean("concluida"));
  }
}
