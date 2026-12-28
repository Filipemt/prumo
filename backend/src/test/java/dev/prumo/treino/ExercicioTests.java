package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.databind.JsonNode;

class ExercicioTests extends TesteDeTreino {

  private long idDoExercicio(long ficha) {
    return ler(dona, FICHAS + "/" + ficha).get("exercicios").get(0).get("exercicioId").asLong();
  }

  private List<String> sugestoes(String consulta) {
    List<String> nomes = new ArrayList<>();
    ler(dona, EXERCICIOS + consulta)
        .get("exercicios")
        .forEach(exercicio -> nomes.add(exercicio.get("nome").asString()));
    return nomes;
  }

  @ParameterizedTest
  @ValueSource(strings = {"Elevação lateral", "  ELEVAÇÃO LATERAL  ", "\u00a0elevação Lateral\t"})
  @DisplayName("CA4: mesmo nome, sem diferenciar maiúsculas nem pontas, é o mesmo exercício")
  void mesmoExercicio(String variante) {
    long primeira = criar("Treino A", exercicio("Elevação lateral"));

    long segunda = criar("Treino B", exercicio(variante, 5, 5, 30, true));

    assertThat(idDoExercicio(segunda)).isEqualTo(idDoExercicio(primeira));
    assertThat(nomes(ler(dona, FICHAS + "/" + segunda))).containsExactly("Elevação lateral");
    assertThat(contar("exercicio")).isEqualTo(1);
    // Séries e repetições são da ficha, não do exercício.
    JsonNode daPrimeira = ler(dona, FICHAS + "/" + primeira).get("exercicios").get(0);
    assertThat(daPrimeira.get("series").asInt()).isEqualTo(3);
  }

  @Test
  @DisplayName("CA4: o mesmo nome com o acento composto ou separado é o mesmo exercício")
  void formasUnicode() {
    long primeira = criar("Treino A", exercicio("Eleva\u00e7\u00e3o"));
    long segunda = criar("Treino B", exercicio("ELEVAC\u0327A\u0303O"));

    assertThat(idDoExercicio(segunda)).isEqualTo(idDoExercicio(primeira));
    assertThat(sugestoes("?trecho=c%CC%A7a%CC%83")).containsExactly("Eleva\u00e7\u00e3o");
  }

  @Test
  @DisplayName("CA4: nomes diferentes são exercícios diferentes")
  void exerciciosDiferentes() {
    long primeira = criar("Treino A", exercicio("Supino reto"));
    long segunda = criar("Treino B", exercicio("Supino  reto"));

    assertThat(idDoExercicio(segunda)).isNotEqualTo(idDoExercicio(primeira));
  }

  @Test
  @DisplayName("CA4: criações simultâneas do mesmo nome novo não duplicam o exercício")
  void simultaneas() {
    dona.get("/api/auth/me");
    List<CompletableFuture<Integer>> pedidos =
        IntStream.range(0, 8)
            .mapToObj(i ->
                CompletableFuture.supplyAsync(
                    () -> dona.post(FICHAS, ficha("F" + i, null, exercicio("Novo"))).statusCode()))
            .toList();

    assertThat(pedidos.stream().map(CompletableFuture::join)).containsOnly(201);
    assertThat(contar("exercicio")).isEqualTo(1);
  }

  @Test
  @DisplayName("CA5: o trecho traz os cadastrados que combinam, em ordem alfabética")
  void combinam() {
    criar("Treino A", exercicio("Supino reto"), exercicio("Remada"), exercicio("Mini SUPINO"));

    assertThat(sugestoes("?trecho=%20suP%20")).containsExactly("Mini SUPINO", "Supino reto");
    assertThat(sugestoes("?trecho=agacha")).isEmpty();
  }

  @ParameterizedTest
  @ValueSource(
      strings = {"", "?trecho=", "?trecho=%20%20", "?trecho=%25", "?trecho=_", "?trecho=%00"})
  @DisplayName("CA5: sem trecho não há sugestão, e curinga vale como texto")
  void semTrecho(String consulta) {
    criar("Treino A", exercicio("Supino"));

    assertThat(sugestoes(consulta)).isEmpty();
  }

  @Test
  @DisplayName("CA5: no máximo 20 sugestões, e o exercício continua depois de a ficha sair")
  void limite() {
    long id =
        criar(
            "Treino A",
            IntStream.range(10, 35).mapToObj(i -> exercicio("Rosca " + i)).toArray(String[]::new));
    excluir(dona, id);

    assertThat(sugestoes("?trecho=rosca")).hasSize(20).startsWith("Rosca 10", "Rosca 11");
  }
}
