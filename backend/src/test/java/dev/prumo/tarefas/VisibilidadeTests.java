package dev.prumo.tarefas;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class VisibilidadeTests extends TesteDeTarefas {

  @Test
  @DisplayName("CA3: avulsa sem prazo some quando o dia vira em São Paulo, e não em UTC")
  void semPrazoSomeNaVirada() {
    avulsa("Só hoje", null);

    relogio.acertar("2026-12-23T02:59:59Z");
    assertThat(titulos("avulsas")).containsExactly("Só hoje");

    relogio.acertar("2026-12-23T03:00:00Z");
    assertThat(titulos("avulsas")).isEmpty();
    assertThat(doDia(dona).get("dia").asString()).isEqualTo(AMANHA);
  }

  @Test
  @DisplayName("CA3: ao remover o prazo, vale o dia da edição")
  void prazoRemovidoValeODiaDaEdicao() {
    long id = avulsa("Tinha prazo", "2026-12-30");
    irPara("2026-12-24");

    assertThat(editar(dona, id, "Tinha prazo", null).statusCode()).isEqualTo(200);

    assertThat(titulos("avulsas")).containsExactly("Tinha prazo");
    irPara("2026-12-25");
    assertThat(titulos("avulsas")).isEmpty();
  }

  @Test
  @DisplayName("CA4: avulsa com prazo aparece em todo dia até o prazo, e não depois")
  void comPrazoAteOPrazo() {
    avulsa("Até o dia 24", "2026-12-24");

    for (String dia : new String[] {HOJE, AMANHA, "2026-12-24"}) {
      irPara(dia);
      assertThat(titulos("avulsas")).as(dia).containsExactly("Até o dia 24");
    }
    irPara("2026-12-25");
    assertThat(titulos("avulsas")).isEmpty();
  }

  @Test
  @DisplayName("CA5: avulsa concluída antes do prazo aparece concluída hoje e some na virada")
  void concluidaSomeNaVirada() {
    long comPrazo = avulsa("Feita antes do prazo", "2026-12-30");
    long semPrazo = avulsa("Feita sem prazo", null);
    marcar(dona, comPrazo, HOJE);
    marcar(dona, semPrazo, HOJE);

    assertThat(titulos("avulsas")).containsExactly("Feita antes do prazo", "Feita sem prazo");
    assertThat(concluida(comPrazo)).isTrue();

    irPara(AMANHA);
    assertThat(titulos("avulsas")).isEmpty();
    irPara("2026-12-30");
    assertThat(titulos("avulsas")).isEmpty();
  }

  @Test
  @DisplayName("CA6: a diária volta no dia seguinte, não concluída")
  void diariaVolta() {
    long id = diaria("Alongar");
    marcar(dona, id, HOJE);
    assertThat(concluida(id)).isTrue();

    irPara(AMANHA);

    assertThat(titulos("diarias")).containsExactly("Alongar");
    assertThat(concluida(id)).isFalse();
    assertThat(conclusoes(id)).containsExactly("2026-12-22 Alongar");
  }
}
