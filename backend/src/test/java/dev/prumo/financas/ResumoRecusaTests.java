package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;

class ResumoRecusaTests extends TesteDeResumo {

  @ParameterizedTest
  @CsvSource({
    "mes=2027-01, O mês não pode ser futuro.",
    "mes=9999-12, O mês não pode ser futuro.",
    "mes=, Valor inválido.",
    "mes=2026-13, Valor inválido.",
    "mes=2026-00, Valor inválido.",
    "mes=2026-1, Valor inválido.",
    "mes=2026-12-01, Valor inválido.",
    "mes=dezembro, Valor inválido.",
    "mes=+999999999-01, Valor inválido.",
    "mes=1899-12, Valor inválido.",
    "mes=2026-11&mes=2026-12, Valor inválido."
  })
  @DisplayName("CA7: mês futuro ou inválido é erro de validação no campo")
  void mesRecusado(String consulta, String mensagem) {
    HttpResponse<String> resposta = dona.get(RESUMO + "?" + consulta.replace("+", "%2B"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    JsonNode problema = json(resposta);
    assertThat(problema.get("detail").asString()).isEqualTo("Confira os campos.");
    assertThat(problema.get("instance").asString()).isEqualTo(RESUMO);
    assertThat(problema.get("erros").get("mes").asString()).isEqualTo(mensagem);
  }

  @Test
  @DisplayName("CA7: o primeiro mês aceito é janeiro de 1900")
  void mesMaisAntigo() {
    assertThat(resumo("1900-01").get("mes").asString()).isEqualTo("1900-01");
  }

  @Test
  @DisplayName("CA8: sem sessão não há resumo")
  void semSessao() {
    assertThat(new TestBrowser(port).get(RESUMO).statusCode()).isEqualTo(401);
  }
}
