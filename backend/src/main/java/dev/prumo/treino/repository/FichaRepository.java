package dev.prumo.treino.repository;

import dev.prumo.treino.model.ExercicioDaFicha;
import dev.prumo.treino.model.Ficha;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Toda consulta filtra pelo dono, e a ficha excluída não aparece. */
@Repository
public class FichaRepository {

  private static final int LIMITE_DE_FICHAS = 500;

  private static final String ATIVAS =
      "select id, nome, descricao from ficha where usuario_id = :dono and removida_em is null ";

  private final JdbcClient jdbc;

  FichaRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /**
   * Até o fim da transação, as outras escritas de treino do mesmo dono esperam: o que foi lido
   * continua valendo na gravação.
   */
  public void travarDono(long dono) {
    jdbc.sql("select pg_advisory_xact_lock(hashtext('treino'), hashtext(?))")
        .param(Long.toString(dono))
        .query()
        .singleRow();
  }

  public long inserir(long dono, String nome, String descricao) {
    return jdbc.sql("insert into ficha (usuario_id, nome, descricao) values (?, ?, ?) returning id")
        .params(dono, nome, descricao)
        .query(Long.class)
        .single();
  }

  public void editar(long dono, long id, String nome, String descricao) {
    jdbc.sql("update ficha set nome = ?, descricao = ? where usuario_id = ? and id = ?")
        .params(nome, descricao, dono, id)
        .update();
  }

  public void remover(long dono, long id, Instant agora) {
    jdbc.sql("update ficha set removida_em = ? where usuario_id = ? and id = ?")
        .params(Timestamp.from(agora), dono, id)
        .update();
  }

  public void apagarExercicios(long dono, long ficha) {
    jdbc.sql("delete from ficha_exercicio where usuario_id = ? and ficha_id = ?")
        .params(dono, ficha)
        .update();
  }

  public void inserirExercicio(long dono, long ficha, int posicao, ExercicioDaFicha exercicio) {
    jdbc.sql(
            """
            insert into ficha_exercicio (usuario_id, ficha_id, posicao, exercicio_id, series,
              repeticoes, descanso_segundos, peso_do_corpo)
            values (?, ?, ?, ?, ?, ?, ?, ?)
            """)
        .params(
            dono,
            ficha,
            posicao,
            exercicio.exercicioId(),
            exercicio.series(),
            exercicio.repeticoes(),
            exercicio.descansoSegundos(),
            exercicio.pesoDoCorpo())
        .update();
  }

  public boolean existe(long dono, long id) {
    return jdbc.sql(
            """
            select exists (select 1 from ficha
              where usuario_id = ? and id = ? and removida_em is null)
            """)
        .params(dono, id)
        .query(Boolean.class)
        .single();
  }

  public Optional<Ficha> buscar(long dono, long id) {
    List<Ficha> achadas =
        comExercicios(dono, jdbc.sql(ATIVAS + "and id = :id").param("dono", dono).param("id", id));
    return achadas.stream().findFirst();
  }

  /** Na ordem de criação. */
  public List<Ficha> listar(long dono) {
    return comExercicios(
        dono,
        jdbc.sql(ATIVAS + "order by id limit :limite")
            .param("dono", dono)
            .param("limite", LIMITE_DE_FICHAS));
  }

  /** Uma consulta para as fichas e outra para os exercícios de todas elas. */
  private List<Ficha> comExercicios(long dono, JdbcClient.StatementSpec fichas) {
    List<Ficha> semExercicios =
        fichas
            .query((row, n) ->
                new Ficha(
                    row.getLong("id"),
                    row.getString("nome"),
                    row.getString("descricao"),
                    List.of()))
            .list();
    if (semExercicios.isEmpty()) {
      return semExercicios;
    }
    Map<Long, List<ExercicioDaFicha>> exercicios =
        exercicios(dono, semExercicios.stream().map(Ficha::id).toList());
    return semExercicios.stream()
        .map(f ->
            new Ficha(
                f.id(),
                f.nome(),
                f.descricao(),
                exercicios.getOrDefault(f.id(), new ArrayList<>())))
        .toList();
  }

  private Map<Long, List<ExercicioDaFicha>> exercicios(long dono, List<Long> fichas) {
    record Linha(long ficha, ExercicioDaFicha exercicio) {}
    return jdbc
        .sql(
            """
            select f.ficha_id, f.exercicio_id, e.nome, f.series, f.repeticoes,
              f.descanso_segundos, f.peso_do_corpo
            from ficha_exercicio f
            join exercicio e on e.id = f.exercicio_id and e.usuario_id = f.usuario_id
            where f.usuario_id = :dono and f.ficha_id in (:fichas)
            order by f.ficha_id, f.posicao
            """)
        .param("dono", dono)
        .param("fichas", fichas)
        .query((row, n) ->
            new Linha(
                row.getLong("ficha_id"),
                new ExercicioDaFicha(
                    row.getLong("exercicio_id"),
                    row.getString("nome"),
                    row.getInt("series"),
                    row.getInt("repeticoes"),
                    row.getInt("descanso_segundos"),
                    row.getBoolean("peso_do_corpo"))))
        .list()
        .stream()
        .collect(
            Collectors.groupingBy(
                Linha::ficha, Collectors.mapping(Linha::exercicio, Collectors.toList())));
  }
}
