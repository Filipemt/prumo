package dev.prumo.financas.repository;

import dev.prumo.financas.model.Categoria;
import dev.prumo.financas.model.DadosDoLancamento;
import dev.prumo.financas.model.GastosDoDia;
import dev.prumo.financas.model.Lancamento;
import dev.prumo.financas.model.SomaDoDia;
import dev.prumo.financas.model.SomaPorCategoria;
import dev.prumo.financas.model.SomaPorTipo;
import dev.prumo.financas.model.TipoLancamento;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Toda consulta filtra pelo dono. */
@Repository
public class LancamentoRepository {

  private static final String SELECAO =
      """
      select l.id, l.tipo, l.valor, l.categoria_id, c.nome as categoria, l.descricao, l.data
      from lancamento l
      left join categoria c on c.id = l.categoria_id
      """;

  private final JdbcClient jdbc;

  LancamentoRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /**
   * Até o fim da transação, as outras escritas do mesmo dono esperam. É o que faz a conferência dos
   * saldos valer para pedidos simultâneos.
   */
  public void travarDono(long dono) {
    jdbc.sql("select pg_advisory_xact_lock(hashtext('lancamento'), hashtext(?))")
        .param(Long.toString(dono))
        .query()
        .singleRow();
  }

  public long inserir(long dono, DadosDoLancamento dados, UUID chave) {
    return jdbc.sql(
            """
            insert into lancamento (usuario_id, tipo, valor, categoria_id, descricao, data, chave)
            values (?, ?, ?, ?, ?, ?, ?)
            returning id
            """)
        .params(
            dono,
            dados.tipo().name(),
            dados.valor(),
            dados.categoriaId(),
            dados.descricao(),
            dados.data(),
            chave)
        .query(Long.class)
        .single();
  }

  public void atualizar(long dono, long id, DadosDoLancamento dados) {
    jdbc.sql(
            """
            update lancamento
            set tipo = ?, valor = ?, categoria_id = ?, descricao = ?, data = ?
            where usuario_id = ? and id = ?
            """)
        .params(
            dados.tipo().name(),
            dados.valor(),
            dados.categoriaId(),
            dados.descricao(),
            dados.data(),
            dono,
            id)
        .update();
  }

  public void excluir(long dono, long id) {
    jdbc.sql("delete from lancamento where usuario_id = ? and id = ?").params(dono, id).update();
  }

  public Optional<Lancamento> buscar(long dono, long id) {
    return jdbc.sql(SELECAO + "where l.usuario_id = ? and l.id = ?")
        .params(dono, id)
        .query((row, n) -> lancamento(row))
        .optional();
  }

  public Optional<Lancamento> buscarPelaChave(long dono, UUID chave) {
    return jdbc.sql(SELECAO + "where l.usuario_id = ? and l.chave = ?")
        .params(dono, chave)
        .query((row, n) -> lancamento(row))
        .optional();
  }

  /** Por data e, no mesmo dia, o criado por último primeiro. */
  public List<Lancamento> listar(long dono, YearMonth mes, int limite, long inicio) {
    return jdbc.sql(
            SELECAO
                + """
                where l.usuario_id = ? and l.data between ? and ?
                order by l.data desc, l.id desc
                limit ? offset ?
                """)
        .params(dono, mes.atDay(1), mes.atEndOfMonth(), limite, inicio)
        .query((row, n) -> lancamento(row))
        .list();
  }

  public long contar(long dono, YearMonth mes) {
    return jdbc.sql("select count(*) from lancamento where usuario_id = ? and data between ? and ?")
        .params(dono, mes.atDay(1), mes.atEndOfMonth())
        .query(Long.class)
        .single();
  }

  /**
   * Soma por tipo.
   *
   * @param mes o mês das parcelas {@code noMes}
   * @param ate último dia que entra no {@code total}
   */
  public List<SomaPorTipo> somar(long dono, YearMonth mes, LocalDate ate) {
    return jdbc.sql(
            """
            select tipo,
                   sum(valor) as total,
                   coalesce(sum(valor) filter (where data between ? and ?), 0) as no_mes
            from lancamento
            where usuario_id = ? and data <= ?
            group by tipo
            """)
        .params(mes.atDay(1), mes.atEndOfMonth(), dono, ate)
        .query((row, n) ->
            new SomaPorTipo(
                TipoLancamento.valueOf(row.getString("tipo")),
                row.getBigDecimal("total"),
                row.getBigDecimal("no_mes")))
        .list();
  }

  /** Do maior para o menor total; no empate, a categoria cadastrada primeiro. */
  public List<SomaPorCategoria> somarPorCategoria(long dono, YearMonth mes) {
    return jdbc.sql(
            """
            select c.id, c.nome, sum(l.valor) as total
            from lancamento l
            join categoria c on c.id = l.categoria_id
            where l.usuario_id = ? and l.tipo = 'GASTO' and l.data between ? and ?
            group by c.id, c.nome
            order by total desc, c.id
            limit 100
            """)
        .params(dono, mes.atDay(1), mes.atEndOfMonth())
        .query((row, n) ->
            new SomaPorCategoria(
                new Categoria(row.getLong("id"), row.getString("nome")),
                row.getBigDecimal("total")))
        .list();
  }

  /** O total e a quantidade contam o dia todo; a lista vem com o criado por último primeiro. */
  public GastosDoDia gastosDoDia(long dono, LocalDate dia, int limite) {
    List<Lancamento> gastos =
        jdbc.sql(
                SELECAO
                    + """
                    where l.usuario_id = ? and l.data = ? and l.tipo = 'GASTO'
                    order by l.id desc
                    limit ?
                    """)
            .params(dono, dia, limite)
            .query((row, n) -> lancamento(row))
            .list();
    return jdbc.sql(
            """
            select count(*) as quantidade, coalesce(sum(valor), 0.00) as total
            from lancamento
            where usuario_id = ? and data = ? and tipo = 'GASTO'
            """)
        .params(dono, dia)
        .query((row, n) ->
            new GastosDoDia(dia, row.getBigDecimal("total"), row.getLong("quantidade"), gastos))
        .single();
  }

  public Optional<LocalDate> primeiraData(long dono) {
    return jdbc.sql("select data from lancamento where usuario_id = ? order by data limit 1")
        .param(dono)
        .query((row, n) -> row.getObject("data", LocalDate.class))
        .optional();
  }

  /** O que mexe no saldo investido, somado por dia, em ordem de data. */
  public List<SomaDoDia> somarInvestidoPorDia(long dono) {
    List<String> tipos =
        Arrays.stream(TipoLancamento.values())
            .filter(tipo -> tipo.sinalNoInvestido() != 0)
            .map(TipoLancamento::name)
            .toList();
    return jdbc.sql(
            """
            select data, tipo, sum(valor) as total
            from lancamento
            where usuario_id = :dono and tipo in (:tipos)
            group by data, tipo
            order by data
            """)
        .param("dono", dono)
        .param("tipos", tipos)
        .query((row, n) ->
            new SomaDoDia(
                row.getObject("data", LocalDate.class),
                TipoLancamento.valueOf(row.getString("tipo")),
                row.getBigDecimal("total")))
        .list();
  }

  private static Lancamento lancamento(ResultSet row) throws SQLException {
    long categoriaId = row.getLong("categoria_id");
    Categoria categoria =
        row.wasNull() ? null : new Categoria(categoriaId, row.getString("categoria"));
    return new Lancamento(
        row.getLong("id"),
        TipoLancamento.valueOf(row.getString("tipo")),
        row.getBigDecimal("valor"),
        categoria,
        row.getString("descricao"),
        row.getObject("data", LocalDate.class));
  }
}
