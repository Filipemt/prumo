package dev.prumo.treino.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;

import java.time.Duration;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class TextoDeTreinoTest {

  @ParameterizedTest
  @ValueSource(strings = {" ", "\t", "\r\n", "\u0085", "\u00a0", "\u2007", "\u202f", "\u3000"})
  @DisplayName("Todo espaço em branco sai das pontas e fica no meio")
  void pontas(String espaco) {
    assertThat(TextoDeTreino.limpar(espaco + espaco + "a" + espaco + "b" + espaco))
        .isEqualTo("a" + espaco + "b");
    assertThat(TextoDeTreino.limpar(espaco + espaco)).isEmpty();
  }

  @Test
  @DisplayName("Muitos espaços no meio não travam a limpeza")
  void tempoLinear() {
    String texto = "a" + " ".repeat(300_000) + "a";

    // Folga grande: linear leva milissegundos, e o retrocesso levaria minutos.
    String limpo =
        assertTimeoutPreemptively(Duration.ofSeconds(5), () -> TextoDeTreino.limpar(texto));

    assertThat(limpo).isEqualTo(texto);
  }
}
