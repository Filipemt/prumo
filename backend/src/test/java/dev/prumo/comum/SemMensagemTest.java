package dev.prumo.comum;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.PrintWriter;
import java.io.StringWriter;
import org.junit.jupiter.api.Test;

class SemMensagemTest {

  @Test
  void causasEmCicloNaoTravamNemLevamMensagem() {
    var um = new IllegalStateException("sigilo um");
    var outro = new IllegalArgumentException("sigilo dois", um);
    um.initCause(outro);

    var texto = new StringWriter();
    SemMensagem.de(um).printStackTrace(new PrintWriter(texto));

    assertThat(texto.toString())
        .contains("java.lang.IllegalStateException", "java.lang.IllegalArgumentException")
        .doesNotContain("sigilo");
  }
}
