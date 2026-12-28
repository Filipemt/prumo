package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class EvolucaoDeCargaTests extends TesteDeHistorico {

  @Test
  @DisplayName("CA2: a carga de cada sessão em que o exercício foi marcado, com a data")
  void porSessao() {
    long a = criar("Treino A", supino());
    long supino = exercicioId(a, 1);
    relogio.acertar("2026-12-20T15:00:00Z");
    treinoComCarga(a, 70);
    relogio.acertar("2026-12-21T15:00:00Z");
    treinoComCarga(a, null);
    relogio.acertar("2026-12-21T18:00:00Z");
    long desmarcado = iniciado(a);
    marcado(desmarcado, 1, false, 90);
    concluido(desmarcado);
    relogio.acertar("2026-12-22T15:00:00Z");
    treinoComCarga(a, 82.5);
    marcado(iniciado(a), 1, true, 100);

    JsonNode evolucao = ler(dona, cargas(supino));

    assertThat(evolucao.get("exercicioId").asLong()).isEqualTo(supino);
    assertThat(evolucao.get("nome").asString()).isEqualTo("Supino");
    assertThat(pontos(evolucao))
        .containsExactly("2026-12-22 82.5", "2026-12-21 -", "2026-12-20 70");
  }

  @Test
  @DisplayName("CA2: exercício repetido no treino conta uma vez, com a posição maior que tem carga")
  void repetido() {
    long a = criar("Treino A", supino(), supino(), supino());
    long sessao = iniciado(a);
    marcado(sessao, 1, true, 75);
    marcado(sessao, 2, true, 65);
    marcado(sessao, 3, true, null);
    concluido(sessao);

    assertThat(pontos(ler(dona, cargas(exercicioId(a, 1))))).containsExactly("2026-12-22 65");
  }

  @Test
  @DisplayName("CA2: vale em qualquer ficha, também a excluída e a sessão encerrada pela virada")
  void qualquerFicha() {
    long a = criar("Treino A", supino());
    long b = criar("Treino B", supino());
    long supino = exercicioId(a, 1);
    relogio.acertar("2026-12-21T15:00:00Z");
    marcado(iniciado(b), 1, true, 60);
    relogio.acertar("2026-12-22T15:00:00Z");
    treinoComCarga(a, 70);
    excluir(dona, a);

    assertThat(pontos(ler(dona, cargas(supino)))).containsExactly("2026-12-22 70", "2026-12-21 60");
  }

  @Test
  @DisplayName("CA5: exercício nunca marcado em sessão encerrada vem sem cargas")
  void vazio() {
    long supino = exercicioId(criar("Treino A", supino()), 1);

    JsonNode evolucao = ler(dona, cargas(supino));

    assertThat(evolucao.get("cargas")).isEmpty();
    assertThat(evolucao.get("proximo").isNull()).isTrue();
  }

  @Test
  @DisplayName("CA4: a evolução pagina sem repetir nem faltar")
  void paginas() {
    long a = criar("Treino A", supino());
    List<Long> criadas = new ArrayList<>();
    for (int i = 0; i < 5; i++) {
      criadas.add(treinoComCarga(a, 1));
    }

    assertThat(percorrer(cargas(exercicioId(a, 1)), "cargas", "sessaoId", 2))
        .containsExactlyElementsOf(criadas.reversed());
    assertThat(ler(dona, cargas(exercicioId(a, 1)) + "?tamanho=5").get("proximo").isNull())
        .isTrue();
  }

  private static List<String> pontos(JsonNode evolucao) {
    List<String> pontos = new ArrayList<>();
    evolucao
        .get("cargas")
        .forEach(c -> pontos.add(c.get("dia").asString() + " " + simples(c.get("carga"))));
    return pontos;
  }
}
