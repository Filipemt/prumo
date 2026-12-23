package dev.prumo.financas.model;

/** O valor gravado é sempre positivo; o tipo diz o que ele faz com cada saldo. */
public enum TipoLancamento {
  GASTO(-1, 0),
  RECEITA(1, 0),
  INVESTIMENTO(-1, 1),
  RESGATE(1, -1);

  private final int sinalNoSaldo;
  private final int sinalNoInvestido;

  TipoLancamento(int sinalNoSaldo, int sinalNoInvestido) {
    this.sinalNoSaldo = sinalNoSaldo;
    this.sinalNoInvestido = sinalNoInvestido;
  }

  public int sinalNoSaldo() {
    return sinalNoSaldo;
  }

  public int sinalNoInvestido() {
    return sinalNoInvestido;
  }
}
