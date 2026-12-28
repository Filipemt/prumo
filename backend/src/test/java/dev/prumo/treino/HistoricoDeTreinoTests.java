package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class HistoricoDeTreinoTests extends TesteDeHistorico {

  @Test
  @DisplayName("CA5: sem sessões encerradas, o histórico vem vazio")
  void vazio() {
    iniciado(criar("Treino A", supino()));

    JsonNode pagina = ler(dona, HISTORICO);

    assertThat(pagina.get("treinos")).isEmpty();
    assertThat(pagina.get("proximo").isNull()).isTrue();
  }

  @Test
  @DisplayName("CA1: do mais recente para o mais antigo, com dois treinos do dia separados")
  void maisRecentePrimeiro() {
    long a = criar("Treino A", supino(), barra());
    relogio.acertar("2026-12-21T15:00:00Z");
    treinoComCarga(a, 70);
    relogio.acertar("2026-12-22T12:00:00Z");
    long manha = iniciado(a);
    marcado(manha, 1, true, 80);
    marcado(manha, 2, true, null);
    relogio.acertar("2026-12-22T12:30:00Z");
    concluido(manha);
    relogio.acertar("2026-12-22T20:00:00Z");
    treinoComCarga(a, 82.5);

    assertThat(treinos(ler(dona, HISTORICO)))
        .containsExactly(
            "2026-12-22 Treino A 0s [Supino 82.5]",
            "2026-12-22 Treino A 1800s [Supino 80, Barra fixa -]",
            "2026-12-21 Treino A 0s [Supino 70]");
  }

  @Test
  @DisplayName("CA1: traz os dados do exercício feito, na ordem do treino")
  void dadosDoExercicio() {
    long a = criar("Treino A", barra(), supino());
    long sessao = iniciado(a);
    marcado(sessao, 2, true, 80);
    marcado(sessao, 1, false, null);
    concluido(sessao);

    JsonNode treino = ler(dona, HISTORICO).get("treinos").get(0);

    assertThat(treino.get("id").asLong()).isEqualTo(sessao);
    assertThat(treino.get("exercicios")).hasSize(1);
    JsonNode feito = treino.get("exercicios").get(0);
    assertThat(feito.get("posicao").asInt()).isEqualTo(2);
    assertThat(feito.get("exercicioId").asLong()).isEqualTo(exercicioId(a, 2));
    assertThat(feito.get("series").asInt()).isEqualTo(4);
    assertThat(feito.get("repeticoes").asInt()).isEqualTo(10);
    assertThat(feito.get("pesoDoCorpo").asBoolean()).isFalse();
  }

  @Test
  @DisplayName("CA1: o não concluído de ontem entra sem duração; o de hoje em andamento, não")
  void encerradoPelaVirada() {
    long a = criar("Treino A", supino());
    relogio.acertar("2026-12-21T15:00:00Z");
    iniciado(a);
    relogio.acertar("2026-12-22T15:00:00Z");
    marcado(iniciado(a), 1, true, 80);

    assertThat(treinos(ler(dona, HISTORICO))).containsExactly("2026-12-21 Treino A - []");
  }

  @Test
  @DisplayName("CA1: o dia é o de São Paulo, e o em andamento ainda não vira às 00h UTC")
  void viradaEmSaoPaulo() {
    long a = criar("Treino A", supino());
    relogio.acertar("2026-12-23T01:00:00Z");
    iniciado(a);
    assertThat(ler(dona, HISTORICO).get("treinos")).isEmpty();

    relogio.acertar("2026-12-23T03:00:00Z");

    assertThat(treinos(ler(dona, HISTORICO))).containsExactly("2026-12-22 Treino A - []");
  }

  @Test
  @DisplayName("CA3: ficha renomeada ou excluída não muda os nomes das sessões antigas")
  void nomesDaEpoca() {
    long a = criar("Treino A", supino());
    treinoComCarga(a, 80);
    assertThat(editar(dona, a, ficha("Outro nome", null, barra())).statusCode()).isEqualTo(200);
    assertThat(treinos(ler(dona, HISTORICO))).containsExactly("2026-12-22 Treino A 0s [Supino 80]");

    assertThat(excluir(dona, a).statusCode()).isEqualTo(204);

    assertThat(treinos(ler(dona, HISTORICO))).containsExactly("2026-12-22 Treino A 0s [Supino 80]");
  }

  @Test
  @DisplayName("CA4: percorre as páginas sem repetir nem faltar, mesmo com inícios iguais")
  void paginas() {
    long a = criar("Treino A", supino());
    List<Long> criadas = new ArrayList<>();
    relogio.acertar("2026-12-21T15:00:00Z");
    criadas.add(treinoComCarga(a, 1));
    relogio.acertar("2026-12-22T15:00:00Z");
    // Relógio parado: o desempate é pelo identificador.
    for (int i = 0; i < 4; i++) {
      criadas.add(treinoComCarga(a, 1));
    }

    assertThat(percorrer(HISTORICO, "treinos", "id", 2))
        .containsExactlyElementsOf(criadas.reversed());
    assertThat(percorrer(HISTORICO, "treinos", "id", 5))
        .containsExactlyElementsOf(criadas.reversed());
    assertThat(ler(dona, HISTORICO + "?tamanho=5").get("proximo").isNull()).isTrue();
    assertThat(ler(dona, HISTORICO + "?tamanho=4").get("proximo").isNull()).isFalse();
  }

  @Test
  @DisplayName("CA4: a página padrão tem 20 treinos")
  void tamanhoPadrao() {
    long a = criar("Treino A", supino());
    for (int i = 0; i < 21; i++) {
      treinoComCarga(a, 1);
    }

    JsonNode primeira = ler(dona, HISTORICO);

    assertThat(primeira.get("treinos")).hasSize(20);
    assertThat(primeira.get("proximo").isNull()).isFalse();
  }
}
