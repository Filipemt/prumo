package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class EncerramentoTests extends TesteDeSessao {

  @Test
  @DisplayName("CA5: concluir grava fim e duração e devolve feitos comparados à última carga")
  void conclui() {
    long a = criar("Treino A", supino(), barra());
    treinoComCarga(a, 75);
    relogio.acertar("2026-12-22T18:00:00Z");
    long sessao = iniciado(a);
    marcado(sessao, 1, true, 80);
    relogio.acertar("2026-12-22T18:50:30Z");

    JsonNode resumo = concluido(sessao);

    assertThat(resumo.get("fim").asString()).isEqualTo("2026-12-22T18:50:30Z");
    assertThat(resumo.get("duracaoSegundos").asLong()).isEqualTo(3030);
    assertThat(linhas(resumo)).containsExactly("Supino feito 80/75", "Barra fixa aberto -/-");
  }

  @Test
  @DisplayName("CA5: só o treino em andamento é concluído")
  void concluiUmaVez() {
    long sessao = iniciado(criar("Treino A", supino()));
    concluido(sessao);
    relogio.acertar("2026-12-22T19:00:00Z");

    HttpResponse<String> resposta = concluir(dona, sessao);

    assertThat(resposta.statusCode()).isEqualTo(409);
    assertThat(json(resposta).get("detail").asString())
        .isEqualTo("Este treino não está em andamento.");
    assertThat(ler(dona, HOJE).get("treinos").get(0).get("fim").asString())
        .isEqualTo("2026-12-22T15:00:00Z");
  }

  @Test
  @DisplayName("CA6: descartar apaga o treino sem deixar registro nem carga")
  void descarta() {
    long a = criar("Treino A", supino());
    long sessao = iniciado(a);
    marcado(sessao, 1, true, 80);

    assertThat(descartar(dona, sessao).statusCode()).isEqualTo(204);

    assertThat(contar("sessao_treino") + contar("sessao_exercicio")).isZero();
    assertThat(ultimaCarga(exercicioId(a, 1))).isNull();
    iniciado(a);
  }

  @Test
  @DisplayName("CA6: treino concluído não é descartado")
  void naoDescartaConcluido() {
    long sessao = treinoComCarga(criar("Treino A", supino()), 80);

    assertThat(descartar(dona, sessao).statusCode()).isEqualTo(409);
    assertThat(contar("sessao_treino")).isEqualTo(1);
  }

  @Test
  @DisplayName("CA7: o treino concluído hoje aceita correção, mantendo fim e duração")
  void corrigeHoje() {
    long a = criar("Treino A", supino());
    long sessao = treinoComCarga(a, 80);
    relogio.acertar("2026-12-23T02:59:00Z");

    JsonNode corrigido = marcado(sessao, 1, true, 82.5);

    assertThat(linhas(corrigido)).containsExactly("Supino feito 82.5/-");
    assertThat(corrigido.get("fim").asString()).isEqualTo("2026-12-22T15:00:00Z");
    assertThat(ultimaCarga(exercicioId(a, 1))).isEqualByComparingTo("82.5");
  }

  @Test
  @DisplayName("CA7: treino de dia anterior não é corrigido")
  void naoCorrigeDiaAnterior() {
    long a = criar("Treino A", supino());
    long sessao = treinoComCarga(a, 80);
    relogio.acertar("2026-12-23T03:00:00Z");

    HttpResponse<String> resposta = marcar(dona, sessao, 1, false, 90);

    assertThat(resposta.statusCode()).isEqualTo(409);
    assertThat(json(resposta).get("detail").asString())
        .isEqualTo("Só o treino de hoje pode ser corrigido.");
    assertThat(ultimaCarga(exercicioId(a, 1))).isEqualByComparingTo("80");
  }

  @Test
  @DisplayName("CA8: quando o dia vira, o treino aberto fica encerrado com o marcado, sem duração")
  void diaVira() {
    long a = criar("Treino A", supino());
    relogio.acertar("2026-12-23T02:50:00Z");
    long sessao = iniciado(a);
    marcado(sessao, 1, true, 70);
    relogio.acertar("2026-12-23T03:10:00Z");

    assertThat(ler(dona, HOJE).get("treinos")).isEmpty();
    assertThat(marcar(dona, sessao, 1, true, 90).statusCode()).isEqualTo(409);
    assertThat(concluir(dona, sessao).statusCode()).isEqualTo(409);
    assertThat(descartar(dona, sessao).statusCode()).isEqualTo(409);
    assertThat(ultimaCarga(exercicioId(a, 1))).isEqualByComparingTo("70");
    assertThat(
            jdbc.sql("select count(*) from sessao_treino where fim is null")
                .query(Long.class)
                .single())
        .isEqualTo(1);

    long novo = iniciado(a);

    assertThat(linhas(ler(dona, HOJE).get("treinos").get(0))).containsExactly("Supino aberto -/70");
    assertThat(novo).isNotEqualTo(sessao);
  }
}
