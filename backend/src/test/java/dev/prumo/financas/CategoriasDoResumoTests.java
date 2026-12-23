package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class CategoriasDoResumoTests extends TesteDeResumo {

  @Test
  @DisplayName("CA3: total por categoria, do maior para o menor, só com os gastos do mês")
  void totalEOrdem() {
    gastar("10.00", "Mercado", "2026-12-01");
    gastar("25.50", "Transporte", "2026-12-02");
    gastar("20.00", "Mercado", "2026-12-22");
    gastar("40.00", "Lazer", "2026-12-10");
    gastar("999.00", "Saúde", "2026-11-30");

    assertThat(categorias("2026-12"))
        .containsExactly("Lazer 40.00 42% 100", "Mercado 30.00 31% 75", "Transporte 25.50 27% 64");
    assertThat(categorias("2026-11")).containsExactly("Saúde 999.00 100% 100");
  }

  @Test
  @DisplayName("CA3: percentual inteiro, com o meio para cima; a soma pode passar de 100")
  void meioArredondaParaCima() {
    gastar("1.00", "Lazer", "2026-12-01");
    gastar("7.00", "Mercado", "2026-12-01");

    assertThat(categorias("2026-12")).containsExactly("Mercado 7.00 88% 100", "Lazer 1.00 13% 14");
  }

  @Test
  @DisplayName("CA3: empate segue a ordem das categorias, e a soma pode não chegar a 100")
  void empate() {
    gastar("1.00", "Lazer", "2026-12-01");
    gastar("1.00", "Transporte", "2026-12-01");
    gastar("1.00", "Saúde", "2026-12-01");

    assertThat(categorias("2026-12"))
        .containsExactly("Transporte 1.00 33% 100", "Saúde 1.00 33% 100", "Lazer 1.00 33% 100");
  }

  @Test
  @DisplayName("CA3: o meio exato sobe também onde ponto flutuante o erraria")
  void semPontoFlutuante() {
    gastar("23.00", "Mercado", "2026-12-01");
    gastar("17.00", "Lazer", "2026-12-01");

    assertThat(categorias("2026-12"))
        .containsExactly("Mercado 23.00 58% 100", "Lazer 17.00 43% 74");
  }

  /** "nome total percentual% percentualDaMaior". */
  private List<String> categorias(String mes) {
    List<String> linhas = new ArrayList<>();
    JsonNode categorias = resumo(mes).get("categorias");
    categorias.forEach(item ->
        linhas.add(
            "%s %s %d%% %d"
                .formatted(
                    item.get("categoria").get("nome").asString(),
                    item.get("total").decimalValue().setScale(2).toPlainString(),
                    item.get("percentual").asInt(),
                    item.get("percentualDaMaior").asInt())));
    return linhas;
  }
}
