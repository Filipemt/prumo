package dev.prumo.tarefas;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;

class HistoricoTests extends TesteDeTarefas {

  private static final String HISTORICO = TAREFAS + "/historico";

  @Test
  @DisplayName("CA1: conclusões agrupadas pelo dia, do mais recente para o mais antigo")
  void agrupadasPorDia() {
    long alongar = diaria("Alongar");
    long ler = diaria("Ler");
    concluirEm("2026-12-20", ler);
    concluirEm(HOJE, alongar);
    concluirEm("2026-12-05", alongar);
    concluirEm("2026-12-20", alongar);

    // No mesmo dia, na ordem em que foram marcadas.
    assertThat(dias(historico("")))
        .containsExactly("2026-12-22: Alongar", "2026-12-20: Ler, Alongar", "2026-12-05: Alongar");
  }

  @Test
  @DisplayName("CA2: cada conclusão traz o título daquele dia e o tipo da tarefa")
  void tituloDaEpocaETipo() {
    long diaria = diaria("Ler 10 páginas");
    irPara(ONTEM);
    long avulsa = avulsa("Pagar boleto", null);
    concluirEm(ONTEM, diaria);
    concluirEm(ONTEM, avulsa);
    irPara(HOJE);
    editar(dona, diaria, "Ler 20 páginas", null);
    concluirEm(HOJE, diaria);

    JsonNode dias = historico("").get("dias");

    assertThat(dias.get(0).get("tarefas").get(0).get("titulo").asString())
        .isEqualTo("Ler 20 páginas");
    JsonNode deOntem = dias.get(1).get("tarefas");
    assertThat(deOntem.get(0).get("id").asLong()).isEqualTo(diaria);
    assertThat(deOntem.get(0).get("tipo").asString()).isEqualTo("DIARIA");
    assertThat(deOntem.get(0).get("titulo").asString()).isEqualTo("Ler 10 páginas");
    assertThat(deOntem.get(1).get("id").asLong()).isEqualTo(avulsa);
    assertThat(deOntem.get(1).get("tipo").asString()).isEqualTo("AVULSA");
    assertThat(deOntem.get(1).get("titulo").asString()).isEqualTo("Pagar boleto");
  }

  @Test
  @DisplayName("CA3: tarefa removida depois de concluída continua no dia")
  void removidaContinua() {
    long id = diaria("Regar plantas");
    concluirEm(ONTEM, id);
    irPara(HOJE);
    assertThat(remover(dona, id).statusCode()).isEqualTo(204);

    assertThat(dias(historico(""))).containsExactly("2026-12-21: Regar plantas");
  }

  @Test
  @DisplayName("CA4: as páginas chegam a todos os dias, sem repetir nem faltar")
  void paginas() {
    long alongar = diaria("Alongar");
    long ler = diaria("Ler");
    for (String dia : List.of("2026-11-30", "2026-12-01", "2026-12-10", "2026-12-20", HOJE)) {
      concluirEm(dia, alongar);
      concluirEm(dia, ler);
    }

    JsonNode primeira = historico("?tamanho=2");
    JsonNode segunda = historico("?tamanho=2&antes=" + primeira.get("proximo").asString());
    JsonNode terceira = historico("?tamanho=2&antes=" + segunda.get("proximo").asString());

    assertThat(dias(primeira))
        .containsExactly("2026-12-22: Alongar, Ler", "2026-12-20: Alongar, Ler");
    assertThat(dias(segunda))
        .containsExactly("2026-12-10: Alongar, Ler", "2026-12-01: Alongar, Ler");
    assertThat(dias(terceira)).containsExactly("2026-11-30: Alongar, Ler");
    assertThat(terceira.get("proximo").isNull()).isTrue();
  }

  @Test
  @DisplayName("CA4: a última página cheia não anuncia uma próxima")
  void ultimaPaginaCheia() {
    long id = diaria("Alongar");
    concluirEm(ONTEM, id);
    concluirEm(HOJE, id);

    JsonNode pagina = historico("?tamanho=2");

    assertThat(pagina.get("dias")).hasSize(2);
    assertThat(pagina.get("proximo").isNull()).isTrue();
  }

  @Test
  @DisplayName("CA4: uma conclusão nova entre duas páginas não repete nem pula dia")
  void conclusaoNovaDuranteAPaginacao() {
    long id = diaria("Alongar");
    concluirEm("2026-12-19", id);
    concluirEm("2026-12-20", id);
    concluirEm(ONTEM, id);
    JsonNode primeira = historico("?tamanho=2");
    concluirEm(HOJE, id);

    JsonNode segunda = historico("?tamanho=2&antes=" + primeira.get("proximo").asString());

    assertThat(dias(segunda)).containsExactly("2026-12-19: Alongar");
  }

  @Test
  @DisplayName("Sem tamanho, a página traz 14 dias; o máximo é 31")
  void tamanhoDaPagina() {
    long id = diaria("Alongar");
    for (int dia = 1; dia <= 15; dia++) {
      concluirEm("2026-12-%02d".formatted(dia), id);
    }

    assertThat(historico("").get("dias")).hasSize(14);
    assertThat(historico("").get("proximo").asString()).isEqualTo("2026-12-02");
    assertThat(historico("?tamanho=31").get("dias")).hasSize(15);
  }

  @Test
  @DisplayName("Um dia traz no máximo 1000 conclusões")
  void tetoPorDia() {
    diaria("Semente");
    jdbc.sql(
            """
            insert into tarefa (usuario_id, tipo, titulo, dia_de_referencia, posicao)
            select usuario_id, 'DIARIA', 'Em massa', dia_de_referencia, 1
            from tarefa, generate_series(1, 1000)
            """)
        .update();
    jdbc.sql(
            """
            insert into conclusao (usuario_id, tarefa_id, dia, titulo)
            select usuario_id, id, dia, titulo
            from tarefa, (values (date '2026-12-20'), (date '2026-12-21')) as dias (dia)
            """)
        .update();

    JsonNode dias = historico("").get("dias");

    assertThat(dias).hasSize(2);
    assertThat(dias.get(0).get("tarefas")).hasSize(1000);
    assertThat(dias.get(1).get("tarefas")).hasSize(1000);
  }

  @Test
  @DisplayName("CA5: sem conclusões, a lista vem vazia")
  void vazio() {
    diaria("Nunca feita");
    long desmarcada = diaria("Desmarcada");
    marcar(dona, desmarcada, HOJE);
    desmarcar(dona, desmarcada, HOJE);

    JsonNode historico = historico("");

    assertThat(historico.get("dias")).isEmpty();
    assertThat(historico.get("proximo").isNull()).isTrue();
  }

  @Test
  @DisplayName("CA6: sem login, a consulta é recusada")
  void semLogin() {
    concluirEm(HOJE, diaria("Só da dona"));

    HttpResponse<String> resposta = new TestBrowser(port).get(HISTORICO);

    assertThat(resposta.statusCode()).isEqualTo(401);
    assertThat(resposta.body()).doesNotContain("Só da dona");
  }

  @Test
  @DisplayName("Em um dia concluído pelos dois donos, cada um vê só o seu")
  void outroDonoNoMesmoDia() {
    concluirEm(ONTEM, diaria("Só da dona"));
    TestBrowser outra = entrar("outra@example.com");
    concluirEm(outra, ONTEM, diariaDe(outra, "Só da outra"));

    assertThat(dias(historico(""))).containsExactly("2026-12-21: Só da dona");
    assertThat(dias(json(outra.get(HISTORICO)))).containsExactly("2026-12-21: Só da outra");
  }

  @Test
  @DisplayName("Os dias mais recentes de outro dono não ocupam a página")
  void diasDeOutroDonoForaDaPagina() {
    concluirEm("2026-12-20", diaria("Só da dona"));
    TestBrowser outra = entrar("outra@example.com");
    long alheia = diariaDe(outra, "Só da outra");
    concluirEm(outra, ONTEM, alheia);
    concluirEm(outra, HOJE, alheia);

    JsonNode pagina = historico("?tamanho=1");

    assertThat(dias(pagina)).containsExactly("2026-12-20: Só da dona");
    assertThat(pagina.get("proximo").isNull()).isTrue();
  }

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      textBlock =
          """
          antes=ontem          | antes   | Valor inválido.
          antes=2026-02-30     | antes   | Valor inválido.
          antes=%2B999999-01-01 | antes   | Valor inválido.
          antes=-0001-01-01    | antes   | Valor inválido.
          tamanho=0            | tamanho | O tamanho vai de 1 a 31.
          tamanho=32           | tamanho | O tamanho vai de 1 a 31.
          tamanho=muitos       | tamanho | Valor inválido.
          """)
  @DisplayName("Parâmetro inválido é recusado com a mensagem do campo")
  void parametroInvalido(String consulta, String campo, String mensagem) {
    HttpResponse<String> resposta = dona.get(HISTORICO + "?" + consulta);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get(campo).asString()).isEqualTo(mensagem);
  }

  private long diariaDe(TestBrowser browser, String titulo) {
    HttpResponse<String> resposta =
        escrever(browser, "POST", TAREFAS, corpo("DIARIA", titulo, null));
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    return json(resposta).get("id").asLong();
  }

  private void concluirEm(String dia, long id) {
    concluirEm(dona, dia, id);
  }

  private void concluirEm(TestBrowser browser, String dia, long id) {
    irPara(dia);
    HttpResponse<String> resposta = marcar(browser, id, dia);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
  }

  private JsonNode historico(String consulta) {
    HttpResponse<String> resposta = dona.get(HISTORICO + consulta);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    return json(resposta);
  }

  /** Cada dia como "dia: título, título", na ordem da resposta. */
  private static List<String> dias(JsonNode historico) {
    List<String> dias = new ArrayList<>();
    for (JsonNode dia : historico.get("dias")) {
      List<String> titulos = new ArrayList<>();
      dia.get("tarefas").forEach(tarefa -> titulos.add(tarefa.get("titulo").asString()));
      dias.add(dia.get("dia").asString() + ": " + String.join(", ", titulos));
    }
    return dias;
  }
}
