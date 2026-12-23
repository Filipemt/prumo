package dev.prumo.financas.model;

/**
 * O tipo diz o que o valor faz com cada saldo. O valor gravado é positivo, menos o do ajuste, que é
 * a diferença com sinal.
 */
public enum TipoLancamento {
  GASTO(-1, 0),
  RECEITA(1, 0),
  INVESTIMENTO(-1, 1),
  RESGATE(1, -1),
  AJUSTE_SALDO(1, 0),
  AJUSTE_INVESTIDO(0, 1);

  private final int sinalNoSaldo;
  private final int sinalNoInvestido;

  TipoLancamento(int sinalNoSaldo, int sinalNoInvestido) {
    this.sinalNoSaldo = sinalNoSaldo;
    this.sinalNoInvestido = sinalNoInvestido;
  }

  public boolean ehAjuste() {
    return this == AJUSTE_SALDO || this == AJUSTE_INVESTIDO;
  }

  public int sinalNoSaldo() {
    return sinalNoSaldo;
  }

  public int sinalNoInvestido() {
    return sinalNoInvestido;
  }
}
