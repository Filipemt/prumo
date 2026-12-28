package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class UltimaCargaTests extends TesteDeSessao {

  @Test
  @DisplayName("CA10: vem da sessão encerrada mais recente com o exercício marcado, em toda ficha")
  void maisRecenteEmQualquerFicha() {
    long a = criar("Treino A", supino());
    long b = criar("Treino B", barra(), supino());
    long supino = exercicioId(a, 1);
    assertThat(ultimaCarga(supino)).isNull();

    treinoComCarga(a, 70);
    relogio.acertar("2026-12-22T16:00:00Z");
    long emB = iniciado(b);
    marcado(emB, 2, true, 60);
    concluido(emB);

    assertThat(ultimaCarga(supino)).isEqualByComparingTo("60");
  }

  @Test
  @DisplayName("CA10: não contam o desmarcado, o marcado sem carga nem o que está em andamento")
  void oQueNaoConta() {
    long a = criar("Treino A", supino());
    long supino = exercicioId(a, 1);
    treinoComCarga(a, 70);

    relogio.acertar("2026-12-22T16:00:00Z");
    long desmarcado = iniciado(a);
    marcado(desmarcado, 1, false, 90);
    concluido(desmarcado);
    relogio.acertar("2026-12-22T17:00:00Z");
    treinoComCarga(a, null);
    relogio.acertar("2026-12-22T18:00:00Z");
    marcado(iniciado(a), 1, true, 100);

    assertThat(ultimaCarga(supino)).isEqualByComparingTo("70");
  }

  @Test
  @DisplayName("CA10: no exercício repetido no treino, vale o marcado mais adiante")
  void repetidoNaFicha() {
    long a = criar("Treino A", supino(), supino());
    long sessao = iniciado(a);
    marcado(sessao, 2, true, 65);
    marcado(sessao, 1, true, 75);
    concluido(sessao);

    assertThat(ultimaCarga(exercicioId(a, 1))).isEqualByComparingTo("65");
  }

  @Test
  @DisplayName("Como peso do corpo, o exercício não mostra última carga, nem hoje nem no treino")
  void pesoDoCorpoSemUltimaCarga() {
    treinoComCarga(criar("Treino A", supino()), 70);
    long b = criar("Treino B", exercicio("Supino", 3, 8, 60, true));
    escolher(dona, "TERCA", b);
    relogio.acertar("2026-12-22T16:00:00Z");

    assertThat(ler(dona, HOJE).get("ficha").get("exercicios").get(0).get("ultimaCarga").isNull())
        .isTrue();
    iniciado(b);
    assertThat(linhas(ler(dona, HOJE).get("treinos").get(0))).containsExactly("Supino aberto -/-");
  }

  @Test
  @DisplayName("Exercício inexistente ou de outra pessoa não tem última carga a consultar")
  void exercicioDeOutroDono() {
    long supino = exercicioId(criar("Treino A", supino()), 1);

    HttpResponse<String> alheia =
        entrar("outra@example.com").get(EXERCICIOS + "/" + supino + "/ultima-carga");

    assertThat(alheia.statusCode()).isEqualTo(404);
    assertThat(dona.get(EXERCICIOS + "/999999/ultima-carga").statusCode()).isEqualTo(404);
  }
}
