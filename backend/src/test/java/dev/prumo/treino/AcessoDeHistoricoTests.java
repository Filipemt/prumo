package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class AcessoDeHistoricoTests extends TesteDeHistorico {

  @ParameterizedTest
  @ValueSource(strings = {HISTORICO, "/api/treino/exercicios/1/cargas"})
  @DisplayName("CA6: sem login, a consulta é recusada")
  void semLogin(String caminho) {
    assertThat(new TestBrowser(port).get(caminho).statusCode()).isEqualTo(401);
  }

  @Test
  @DisplayName("Cada pessoa vê só o próprio histórico")
  void outroDono() {
    long a = criar("Treino A", supino());
    long sessao = treinoComCarga(a, 70);
    long supino = exercicioId(a, 1);
    TestBrowser outra = entrar("outra@example.com");

    assertThat(ler(outra, HISTORICO).get("treinos")).isEmpty();
    HttpResponse<String> cargasAlheias = outra.get(cargas(supino));
    assertThat(cargasAlheias.statusCode()).isEqualTo(404);
    assertThat(json(cargasAlheias).get("detail").asString()).isEqualTo("Exercício não encontrado.");
    assertThat(dona.get(cargas(999_999)).statusCode()).isEqualTo(404);
    recusado(outra.get(HISTORICO + "?antes=" + sessao), "antes");
  }

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      textBlock =
          """
          tamanho=0      | tamanho
          tamanho=51     | tamanho
          tamanho=muitos | tamanho
          antes=ontem    | antes
          antes=999999   | antes
          antes=-1       | antes
          """)
  @DisplayName("Tamanho fora de 1 a 50 ou cursor que não é treino seu: 400 no campo")
  void parametrosInvalidos(String consulta, String campo) {
    long supino = exercicioId(criar("Treino A", supino()), 1);

    recusado(dona.get(HISTORICO + "?" + consulta), campo);
    recusado(dona.get(cargas(supino) + "?" + consulta), campo);
  }

  @Test
  @DisplayName("Os limites 1 e 50 são aceitos")
  void limites() {
    assertThat(dona.get(HISTORICO + "?tamanho=1").statusCode()).isEqualTo(200);
    assertThat(dona.get(HISTORICO + "?tamanho=50").statusCode()).isEqualTo(200);
  }

  private static void recusado(HttpResponse<String> resposta, String campo) {
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").has(campo)).as(resposta.body()).isTrue();
  }
}
