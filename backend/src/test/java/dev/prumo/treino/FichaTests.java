package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class FichaTests extends TesteDeTreino {

  @Test
  @DisplayName("CA1: a ficha criada é gravada com a descrição e os exercícios na ordem informada")
  void cria() {
    HttpResponse<String> resposta =
        dona.post(
            FICHAS, ficha("  Treino A ", "Peito", exercicio("Supino"), exercicio("Crucifixo")));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    JsonNode gravada = ler(dona, FICHAS + "/" + json(resposta).get("id").asLong());
    assertThat(gravada).isEqualTo(json(resposta));
    assertThat(gravada.get("nome").asString()).isEqualTo("Treino A");
    assertThat(gravada.get("descricao").asString()).isEqualTo("Peito");
    assertThat(nomes(gravada)).containsExactly("Supino", "Crucifixo");
  }

  @Test
  @DisplayName("CA1: a descrição é opcional, e em branco fica nula")
  void semDescricao() {
    long id = criar("Treino A");
    assertThat(ler(dona, FICHAS + "/" + id).get("descricao").isNull()).isTrue();

    editar(dona, id, ficha("Treino A", "Peito"));
    editar(dona, id, ficha("Treino A", "   "));

    assertThat(ler(dona, FICHAS + "/" + id).get("descricao").isNull()).isTrue();
  }

  @Test
  @DisplayName("CA1: a edição substitui nome, descrição e exercícios, na ordem nova")
  void edita() {
    long id = criar("Treino A", exercicio("Supino"), exercicio("Crucifixo"));
    editar(dona, id, ficha("Treino A", "Peito", exercicio("Supino"), exercicio("Crucifixo")));

    HttpResponse<String> resposta =
        editar(
            dona,
            id,
            ficha("Treino B", "Costas", exercicio("Remada"), exercicio("Supino", 5, 5, 0, true)));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    JsonNode gravada = ler(dona, FICHAS + "/" + id);
    assertThat(gravada).isEqualTo(json(resposta));
    assertThat(gravada.get("nome").asString()).isEqualTo("Treino B");
    assertThat(gravada.get("descricao").asString()).isEqualTo("Costas");
    assertThat(nomes(gravada)).containsExactly("Remada", "Supino");
    assertThat(gravada.get("exercicios").get(1).get("series").asInt()).isEqualTo(5);
  }

  @Test
  @DisplayName("CA1: a lista traz cada ficha com os seus exercícios, na ordem de criação")
  void lista() {
    criar("Treino B", exercicio("Remada"));
    criar("Treino A", exercicio("Supino"), exercicio("Crucifixo"));

    JsonNode fichas = ler(dona, FICHAS).get("fichas");

    assertThat(fichas).hasSize(2);
    assertThat(fichas.get(0).get("nome").asString()).isEqualTo("Treino B");
    assertThat(nomes(fichas.get(0))).containsExactly("Remada");
    assertThat(nomes(fichas.get(1))).containsExactly("Supino", "Crucifixo");
  }

  @Test
  @DisplayName("CA2: o exercício guarda nome, séries, repetições, descanso e peso do corpo")
  void camposDoExercicio() {
    long id = criar("Treino A", exercicio("Barra fixa", 1, 1, 0, true));

    JsonNode exercicio = ler(dona, FICHAS + "/" + id).get("exercicios").get(0);

    assertThat(exercicio.get("nome").asString()).isEqualTo("Barra fixa");
    assertThat(exercicio.get("series").asInt()).isEqualTo(1);
    assertThat(exercicio.get("repeticoes").asInt()).isEqualTo(1);
    assertThat(exercicio.get("descansoSegundos").asInt()).isZero();
    assertThat(exercicio.get("pesoDoCorpo").asBoolean()).isTrue();
  }

  @Test
  @DisplayName("Ficha de outro dono não aparece, e toda operação nela é 404 sem efeito")
  void outroDono() {
    long alheia = criar("Só da dona", exercicio("Supino"));
    escolher(dona, "SEGUNDA", alheia);
    TestBrowser outra = entrar("outra@example.com");

    assertThat(ler(outra, FICHAS).get("fichas")).isEmpty();
    assertThat(ler(outra, EXERCICIOS + "?trecho=sup").get("exercicios")).isEmpty();
    assertThat(outra.get(FICHAS + "/" + alheia).statusCode()).isEqualTo(404);
    assertThat(editar(outra, alheia, ficha("Invadida", null)).statusCode()).isEqualTo(404);
    assertThat(excluir(outra, alheia).statusCode()).isEqualTo(404);
    assertThat(escolher(outra, "TERCA", alheia).statusCode()).isEqualTo(404);
    descansar(outra, "SEGUNDA");

    assertThat(semana(outra)).doesNotContain("Só da dona");
    assertThat(semana(dona)).startsWith("SEGUNDA=Só da dona TERCA=-");
    assertThat(nomes(ler(dona, FICHAS + "/" + alheia))).containsExactly("Supino");
  }
}
