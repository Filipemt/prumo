package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class TreinoDoDiaTests extends TesteDeSessao {

  @Test
  @DisplayName("CA1: o dia com ficha traz a ficha, os exercícios e a última carga de cada um")
  void diaComFicha() {
    long a = criar("Treino A", supino(), barra());
    escolher(dona, "TERCA", a);
    treinoComCarga(a, 80);
    relogio.acertar("2026-12-29T15:00:00Z");

    JsonNode hoje = ler(dona, HOJE);

    assertThat(hoje.get("dia").asString()).isEqualTo("2026-12-29");
    JsonNode ficha = hoje.get("ficha");
    assertThat(ficha.get("id").asLong()).isEqualTo(a);
    assertThat(ficha.get("nome").asString()).isEqualTo("Treino A");
    assertThat(nomes(ficha)).containsExactly("Supino", "Barra fixa");
    assertThat(ficha.get("exercicios").get(0).get("series").asInt()).isEqualTo(4);
    assertThat(simples(ficha.get("exercicios").get(0).get("ultimaCarga"))).isEqualTo("80");
    assertThat(ficha.get("exercicios").get(1).get("ultimaCarga").isNull()).isTrue();
    assertThat(hoje.get("treinos")).isEmpty();
  }

  @Test
  @DisplayName("CA1: sem ficha no dia da semana é descanso")
  void diaDeDescanso() {
    escolher(dona, "QUARTA", criar("Treino A", supino()));

    JsonNode hoje = ler(dona, HOJE);

    assertThat(hoje.get("ficha").isNull()).isTrue();
    assertThat(hoje.get("treinos")).isEmpty();
  }

  @Test
  @DisplayName("CA1: o dia é o de São Paulo, e não o do relógio em UTC")
  void diaDeSaoPaulo() {
    long a = criar("Treino A", supino());
    escolher(dona, "TERCA", a);
    relogio.acertar("2026-12-23T02:59:59Z");

    assertThat(ler(dona, HOJE).get("dia").asString()).isEqualTo("2026-12-22");
    assertThat(ler(dona, HOJE).get("ficha").get("id").asLong()).isEqualTo(a);

    relogio.acertar("2026-12-23T03:00:00Z");

    assertThat(ler(dona, HOJE).get("dia").asString()).isEqualTo("2026-12-23");
    assertThat(ler(dona, HOJE).get("ficha").isNull()).isTrue();
  }

  @Test
  @DisplayName("Os treinos de hoje vêm do mais recente, para outro aparelho continuar")
  void treinosDeHoje() {
    long a = criar("Treino A", supino());
    long primeiro = treinoComCarga(a, 80);
    relogio.acertar("2026-12-22T18:00:00Z");
    long segundo = iniciado(a);
    marcado(segundo, 1, true, 85);

    JsonNode treinos = ler(entrar("dona@example.com"), HOJE).get("treinos");

    assertThat(treinos.get(0).get("id").asLong()).isEqualTo(segundo);
    assertThat(treinos.get(0).get("fim").isNull()).isTrue();
    assertThat(linhas(treinos.get(0))).containsExactly("Supino feito 85/80");
    assertThat(treinos.get(1).get("id").asLong()).isEqualTo(primeiro);
    assertThat(linhas(treinos.get(1))).containsExactly("Supino feito 80/-");
    assertThat(treinos).hasSize(2);
  }
}
