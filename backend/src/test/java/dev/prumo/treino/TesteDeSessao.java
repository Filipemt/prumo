package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.RelogioDeTeste;
import dev.prumo.conta.TestBrowser;
import java.math.BigDecimal;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;
import tools.jackson.databind.JsonNode;

/** O treino com relógio acertado pelo teste: meio-dia de terça, 22/12/2026, em São Paulo. */
@Import(RelogioDeTeste.Configuracao.class)
abstract class TesteDeSessao extends TesteDeTreino {

  static final String HOJE = "/api/treino/hoje";
  static final String SESSOES = "/api/treino/sessoes";

  @Autowired RelogioDeTeste relogio;

  @BeforeEach
  void meioDiaDeTerca() {
    relogio.reiniciar();
  }

  static String supino() {
    return exercicio("Supino", 4, 10, 90, false);
  }

  static String barra() {
    return exercicio("Barra fixa", 3, 8, 60, true);
  }

  HttpResponse<String> iniciar(TestBrowser browser, Object ficha) {
    return escrever(browser, "POST", SESSOES, "{\"fichaId\":" + ficha + "}");
  }

  long iniciado(long ficha) {
    HttpResponse<String> resposta = iniciar(dona, ficha);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    return json(resposta).get("id").asLong();
  }

  HttpResponse<String> marcar(
      TestBrowser browser, long sessao, int posicao, Object feito, Object carga) {
    return escrever(
        browser,
        "PUT",
        SESSOES + "/" + sessao + "/exercicios/" + posicao,
        "{\"feito\":" + feito + ",\"carga\":" + carga + "}");
  }

  JsonNode marcado(long sessao, int posicao, boolean feito, Object carga) {
    HttpResponse<String> resposta = marcar(dona, sessao, posicao, feito, carga);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    return json(resposta);
  }

  HttpResponse<String> concluir(TestBrowser browser, long sessao) {
    return escrever(browser, "POST", SESSOES + "/" + sessao + "/conclusao", null);
  }

  JsonNode concluido(long sessao) {
    HttpResponse<String> resposta = concluir(dona, sessao);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    return json(resposta);
  }

  HttpResponse<String> descartar(TestBrowser browser, long sessao) {
    return escrever(browser, "DELETE", SESSOES + "/" + sessao, null);
  }

  /** Um treino concluído com a carga no primeiro exercício. */
  long treinoComCarga(long ficha, Object carga) {
    long sessao = iniciado(ficha);
    marcado(sessao, 1, true, carga);
    concluido(sessao);
    return sessao;
  }

  long exercicioId(long ficha, int posicao) {
    return ler(dona, FICHAS + "/" + ficha)
        .get("exercicios")
        .get(posicao - 1)
        .get("exercicioId")
        .asLong();
  }

  BigDecimal ultimaCarga(long exercicio) {
    return numero(ler(dona, EXERCICIOS + "/" + exercicio + "/ultima-carga").get("carga"));
  }

  static BigDecimal numero(JsonNode valor) {
    return valor.isNull() ? null : valor.decimalValue();
  }

  /** Cada exercício como "Supino feito 80/75": marcação, carga e última carga. */
  static List<String> linhas(JsonNode sessao) {
    List<String> linhas = new ArrayList<>();
    sessao
        .get("exercicios")
        .forEach(e ->
            linhas.add(
                "%s %s %s/%s"
                    .formatted(
                        e.get("nome").asString(),
                        e.get("feito").asBoolean() ? "feito" : "aberto",
                        simples(e.get("carga")),
                        simples(e.get("ultimaCarga")))));
    return linhas;
  }

  static String simples(JsonNode valor) {
    return valor.isNull() ? "-" : valor.decimalValue().stripTrailingZeros().toPlainString();
  }
}
