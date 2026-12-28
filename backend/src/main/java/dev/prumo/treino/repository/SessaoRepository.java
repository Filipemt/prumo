package dev.prumo.treino.repository;

import dev.prumo.treino.model.Corte;
import dev.prumo.treino.model.ExercicioDaFicha;
import dev.prumo.treino.model.ExercicioDaSessao;
import dev.prumo.treino.model.Sessao;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Toda consulta filtra pelo dono. A última carga não sai daqui: ver {@link CargaRepository}. */
@Repository
public class SessaoRepository {

  private static final int LIMITE_DO_DIA = 50;

  /** Concluído, ou de um dia que já virou. Vale para {@code sessao_treino s}. */
  static final String ENCERRADA = "(s.fim is not null or s.dia < :hoje)";

  private static final String SESSOES =
      "select id, ficha_id, ficha_nome, dia, inicio, fim from sessao_treino s"
          + " where usuario_id = :dono ";

  private final JdbcClient jdbc;

  SessaoRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /** Copia a ficha como está agora. */
  public long iniciar(long dono, long ficha, String fichaNome, LocalDate dia, Instant inicio) {
    long id =
        jdbc.sql(
                """
                insert into sessao_treino (usuario_id, ficha_id, ficha_nome, dia, inicio)
                values (?, ?, ?, ?, ?) returning id
                """)
            .params(dono, ficha, fichaNome, dia, Timestamp.from(inicio))
            .query(Long.class)
            .single();
    jdbc.sql(
            """
            insert into sessao_exercicio (sessao_id, posicao, usuario_id, exercicio_id, nome,
              series, repeticoes, descanso_segundos, peso_do_corpo)
            select :sessao, f.posicao, f.usuario_id, f.exercicio_id, e.nome, f.series,
              f.repeticoes, f.descanso_segundos, f.peso_do_corpo
            from ficha_exercicio f
            join exercicio e on e.id = f.exercicio_id and e.usuario_id = f.usuario_id
            where f.usuario_id = :dono and f.ficha_id = :ficha
            """)
        .param("sessao", id)
        .param("dono", dono)
        .param("ficha", ficha)
        .update();
    return id;
  }

  public boolean haNaoConcluida(long dono, LocalDate dia) {
    return jdbc.sql(
            """
            select exists (select 1 from sessao_treino
              where usuario_id = ? and dia = ? and fim is null)
            """)
        .params(dono, dia)
        .query(Boolean.class)
        .single();
  }

  public Optional<Sessao> buscar(long dono, long id) {
    return comExercicios(
            dono, jdbc.sql(SESSOES + "and id = :id").param("dono", dono).param("id", id))
        .stream()
        .findFirst();
  }

  /** Do mais recente para o mais antigo. */
  public List<Sessao> doDia(long dono, LocalDate dia) {
    return comExercicios(
        dono,
        jdbc.sql(SESSOES + "and dia = :dia order by inicio desc, id desc limit :limite")
            .param("dono", dono)
            .param("dia", dia)
            .param("limite", LIMITE_DO_DIA));
  }

  /** Os encerrados anteriores ao corte, do mais recente para o mais antigo. */
  public List<Sessao> encerradas(long dono, LocalDate hoje, Corte corte, int limite) {
    return comExercicios(
        dono,
        jdbc.sql(
                SESSOES
                    + "and "
                    + ENCERRADA
                    + " and (inicio, id) < (:inicio, :sessao)"
                    + " order by inicio desc, id desc limit :limite")
            .param("dono", dono)
            .param("hoje", hoje)
            .param("inicio", Timestamp.from(corte.inicio()))
            .param("sessao", corte.sessao())
            .param("limite", limite));
  }

  public Optional<Instant> inicioDe(long dono, long id) {
    return jdbc.sql("select inicio from sessao_treino where usuario_id = ? and id = ?")
        .params(dono, id)
        .query((row, n) -> row.getTimestamp("inicio").toInstant())
        .optional();
  }

  /** Devolve falso quando o treino não tem a posição. */
  public boolean marcar(long dono, long sessao, int posicao, boolean feito, BigDecimal carga) {
    return jdbc.sql(
                """
                update sessao_exercicio set feito = ?, carga = ?
                where usuario_id = ? and sessao_id = ? and posicao = ?
                """)
            .params(feito, carga, dono, sessao, posicao)
            .update()
        == 1;
  }

  public void concluir(long dono, long sessao, Instant fim) {
    jdbc.sql("update sessao_treino set fim = ? where usuario_id = ? and id = ?")
        .params(Timestamp.from(fim), dono, sessao)
        .update();
  }

  /** Os exercícios do treino vão junto. */
  public void apagar(long dono, long sessao) {
    jdbc.sql("delete from sessao_treino where usuario_id = ? and id = ?")
        .params(dono, sessao)
        .update();
  }

  /** Uma consulta para os treinos e outra para os exercícios de todos eles. */
  private List<Sessao> comExercicios(long dono, JdbcClient.StatementSpec sessoes) {
    List<Sessao> semExercicios = sessoes.query((row, n) -> sessao(row)).list();
    if (semExercicios.isEmpty()) {
      return semExercicios;
    }
    Map<Long, List<ExercicioDaSessao>> exercicios =
        exercicios(dono, semExercicios.stream().map(Sessao::id).toList());
    return semExercicios.stream()
        .map(s -> s.com(exercicios.getOrDefault(s.id(), List.of())))
        .toList();
  }

  private static Sessao sessao(ResultSet row) throws SQLException {
    Timestamp fim = row.getTimestamp("fim");
    return new Sessao(
        row.getLong("id"),
        row.getLong("ficha_id"),
        row.getString("ficha_nome"),
        row.getObject("dia", LocalDate.class),
        row.getTimestamp("inicio").toInstant(),
        fim == null ? null : fim.toInstant(),
        List.of());
  }

  private Map<Long, List<ExercicioDaSessao>> exercicios(long dono, List<Long> sessoes) {
    record Linha(long sessao, ExercicioDaSessao exercicio) {}
    return jdbc
        .sql(
            """
            select sessao_id, posicao, exercicio_id, nome, series, repeticoes, descanso_segundos,
              peso_do_corpo, feito, carga
            from sessao_exercicio
            where usuario_id = :dono and sessao_id in (:sessoes)
            order by sessao_id, posicao
            """)
        .param("dono", dono)
        .param("sessoes", sessoes)
        .query((row, n) ->
            new Linha(
                row.getLong("sessao_id"),
                new ExercicioDaSessao(
                    row.getInt("posicao"),
                    new ExercicioDaFicha(
                        row.getLong("exercicio_id"),
                        row.getString("nome"),
                        row.getInt("series"),
                        row.getInt("repeticoes"),
                        row.getInt("descanso_segundos"),
                        row.getBoolean("peso_do_corpo")),
                    row.getBoolean("feito"),
                    row.getBigDecimal("carga"),
                    null)))
        .list()
        .stream()
        .collect(
            Collectors.groupingBy(
                Linha::sessao, Collectors.mapping(Linha::exercicio, Collectors.toList())));
  }
}
