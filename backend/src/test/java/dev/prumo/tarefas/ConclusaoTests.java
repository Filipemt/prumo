package dev.prumo.tarefas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class ConclusaoTests extends TesteDeTarefas {

  @Test
  @DisplayName("CA7: marcar grava a conclusão de hoje, desmarcar apaga, e a posição não muda")
  void marcarEDesmarcar() {
    diaria("Primeira");
    long meio = diaria("Meio");
    diaria("Última");

    HttpResponse<String> marcada = marcar(dona, meio, HOJE);
    assertThat(marcada.statusCode()).as(marcada.body()).isEqualTo(200);
    assertThat(json(marcada).get("concluida").asBoolean()).isTrue();
    assertThat(conclusoes(meio)).containsExactly("2026-12-22 Meio");
    assertThat(titulos("diarias")).containsExactly("Primeira", "Meio", "Última");

    HttpResponse<String> desmarcada = desmarcar(dona, meio, HOJE);
    assertThat(desmarcada.statusCode()).isEqualTo(200);
    assertThat(json(desmarcada).get("concluida").asBoolean()).isFalse();
    assertThat(conclusoes(meio)).isEmpty();
    assertThat(titulos("diarias")).containsExactly("Primeira", "Meio", "Última");
  }

  @Test
  @DisplayName("CA7: desmarcar hoje não apaga as conclusões dos outros dias")
  void desmarcarPreservaOsOutrosDias() {
    long id = diaria("Alongar");
    marcar(dona, id, HOJE);
    irPara(AMANHA);
    marcar(dona, id, AMANHA);

    assertThat(desmarcar(dona, id, AMANHA).statusCode()).isEqualTo(200);

    assertThat(conclusoes(id)).containsExactly("2026-12-22 Alongar");
  }

  @Test
  @DisplayName("CA7: marcar ou desmarcar de novo devolve o mesmo resultado")
  void repetir() {
    long id = avulsa("Uma vez", null);

    assertThat(marcar(dona, id, HOJE).body()).isEqualTo(marcar(dona, id, HOJE).body());
    assertThat(conclusoes(id)).hasSize(1);
    assertThat(desmarcar(dona, id, HOJE).body()).isEqualTo(desmarcar(dona, id, HOJE).body());
    assertThat(conclusoes(id)).isEmpty();
  }

  @Test
  @DisplayName("CA8: marcar ou desmarcar um dia anterior é erro e não muda nada")
  void diaAnterior() {
    long id = diaria("Alongar");
    marcar(dona, id, HOJE);
    irPara(AMANHA);

    assertDiaEncerrado(desmarcar(dona, id, HOJE));
    assertDiaEncerrado(marcar(dona, id, ONTEM));
    assertThat(conclusoes(id)).containsExactly("2026-12-22 Alongar");
  }

  @Test
  @DisplayName("CA8: dia futuro também é recusado, e data malformada é 400")
  void outrosDias() {
    long id = diaria("Alongar");

    assertDiaEncerrado(marcar(dona, id, AMANHA));
    HttpResponse<String> malformada = marcar(dona, id, "hoje");
    assertThat(malformada.statusCode()).isEqualTo(400);
    assertThat(json(malformada).get("erros").get("dia").asString()).isEqualTo("Valor inválido.");
    assertThat(conclusoes(id)).isEmpty();
  }

  private static void assertDiaEncerrado(HttpResponse<String> resposta) {
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(409);
    assertThat(json(resposta).get("codigo").asString()).isEqualTo("DIA_ENCERRADO");
    assertThat(json(resposta).get("detail").asString()).isEqualTo("O dia mudou. Atualize a lista.");
  }
}
