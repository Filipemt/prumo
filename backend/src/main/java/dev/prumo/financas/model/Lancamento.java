package dev.prumo.financas.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Objects;

/** Como gravado no banco. A categoria só existe em gasto. */
public record Lancamento(
    long id,
    TipoLancamento tipo,
    BigDecimal valor,
    Categoria categoria,
    String descricao,
    LocalDate data) {

  /** O maior valor que um lançamento guarda, com ou sem sinal. */
  public static final String VALOR_MAXIMO = "999999999999.99";

  /** Se os dados, já normalizados, são os que estão gravados. */
  public boolean temOConteudoDe(DadosDoLancamento dados) {
    Long categoriaId = categoria == null ? null : categoria.id();
    return tipo == dados.tipo()
        && valor.compareTo(dados.valor()) == 0
        && Objects.equals(categoriaId, dados.categoriaId())
        && descricao.equals(dados.descricao())
        && data.equals(dados.data());
  }

  /** Quanto o lançamento soma ao saldo da conta, com sinal. */
  public BigDecimal efeitoNoSaldo() {
    return valor.multiply(BigDecimal.valueOf(tipo.sinalNoSaldo()));
  }
}
