package dev.prumo.tarefas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;

class CriacaoTests extends TesteDeTarefas {

  @Test
  @DisplayName("CA1: avulsa, com ou sem prazo, e diária entram no fim da sua seção de hoje")
  void criarEntraNoFim() {
    diaria("Alongar");
    avulsa("Comprar lâmpada", null);
    diaria("Beber água");
    avulsa("Pagar boleto fictício", AMANHA);
    avulsa("Vence hoje", HOJE);

    assertThat(titulos("diarias")).containsExactly("Alongar", "Beber água");
    assertThat(titulos("avulsas"))
        .containsExactly("Comprar lâmpada", "Pagar boleto fictício", "Vence hoje");
    assertThat(doDia(dona).get("dia").asString()).isEqualTo(HOJE);
  }

  @Test
  @DisplayName("CA1: a resposta de criação traz a tarefa como a lista a mostra")
  void respostaDaCriacao() {
    HttpResponse<String> resposta =
        dona.post(TAREFAS, corpo("AVULSA", "  Levar o carro  ", AMANHA));

    assertThat(resposta.statusCode()).isEqualTo(201);
    JsonNode tarefa = json(resposta);
    assertThat(tarefa.get("tipo").asString()).isEqualTo("AVULSA");
    assertThat(tarefa.get("titulo").asString()).isEqualTo("Levar o carro");
    assertThat(tarefa.get("prazo").asString()).isEqualTo(AMANHA);
    assertThat(tarefa.get("concluida").asBoolean()).isFalse();
    assertThat(doDia(dona).get("avulsas").get(0)).isEqualTo(tarefa);
  }

  @ParameterizedTest
  @CsvSource(
      nullValues = "NULO",
      textBlock =
          """
          AVULSA, NULO,  NULO,       titulo, Informe o título.
          AVULSA, '',    NULO,       titulo, Informe o título.
          DIARIA, '   ', NULO,       titulo, Informe o título.
          DIARIA, '\u00a0', NULO,    titulo, Informe o título.
          AVULSA, x,     2026-12-21, prazo,  O prazo não pode ser anterior a hoje.
          DIARIA, x,     2026-12-23, prazo,  Tarefa diária não tem prazo.
          AVULSA, x,     22/12/2026, prazo,  Valor inválido.
          AVULSA, x,     2026-02-30, prazo,  Valor inválido.
          NULO,   x,     NULO,       tipo,   Informe o tipo.
          SEMANAL, x,    NULO,       tipo,   Valor inválido.
          """)
  @DisplayName("CA2: pedido inválido é 400 com o erro no campo, e nada é gravado")
  void invalido(String tipo, String titulo, String prazo, String campo, String mensagem) {
    HttpResponse<String> resposta = dona.post(TAREFAS, corpo(tipo, titulo, prazo));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get(campo).asString()).isEqualTo(mensagem);
    assertThat(gravadas()).isZero();
  }

  @Test
  @DisplayName("CA2: 200 caracteres passam e 201 não, contando cada emoji como um")
  void limiteDoTitulo() {
    assertThat(dona.post(TAREFAS, corpo("AVULSA", "é".repeat(200), null)).statusCode())
        .isEqualTo(201);
    assertThat(dona.post(TAREFAS, corpo("AVULSA", "\uD83D\uDE00".repeat(200), null)).statusCode())
        .isEqualTo(201);

    HttpResponse<String> resposta = dona.post(TAREFAS, corpo("AVULSA", "a".repeat(201), null));

    assertThat(resposta.statusCode()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get("titulo").asString())
        .isEqualTo("Use até 200 caracteres.");
    assertThat(gravadas()).isEqualTo(2);
  }

  @Test
  @DisplayName("CA2: caractere nulo no título é recusado antes do banco")
  void caractereNulo() {
    HttpResponse<String> resposta = dona.post(TAREFAS, corpo("AVULSA", "a\u0000b", null));

    assertThat(resposta.statusCode()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get("titulo").asString())
        .isEqualTo("O título tem caracteres inválidos.");
  }
}
