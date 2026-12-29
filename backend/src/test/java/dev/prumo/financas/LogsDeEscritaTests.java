package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class LogsDeEscritaTests extends TesteDeFinancas {

  @Test
  @DisplayName("A escrita de lançamento é registrada sem valor nem descrição")
  void lancamento(CapturedOutput saida) {
    assertThat(dona.post(LANCAMENTOS, corpo("GASTO", "7391.53", null)).statusCode()).isEqualTo(201);

    assertThat(saida)
        .contains("Escrita POST /api/financas/lancamentos {} -> 201")
        .doesNotContain("7391", "item fictício", "Mercado");
  }
}
