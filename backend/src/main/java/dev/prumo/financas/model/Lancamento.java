package dev.prumo.financas.model;

import java.math.BigDecimal;
import java.time.LocalDate;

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

  /** Quanto o lançamento soma ao saldo da conta, com sinal. */
  public BigDecimal efeitoNoSaldo() {
    return valor.multiply(BigDecimal.valueOf(tipo.sinalNoSaldo()));
  }
}
