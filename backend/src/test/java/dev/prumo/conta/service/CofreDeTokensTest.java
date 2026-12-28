package dev.prumo.conta.service;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.config.properties.AgendaProperties;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Base64;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class CofreDeTokensTest {

  private static final String TOKEN = "token-ficticio";

  private final CofreDeTokens cofre = cofre((byte) 1);

  private static CofreDeTokens cofre(byte preenchimento) {
    byte[] chave = new byte[32];
    Arrays.fill(chave, preenchimento);
    return new CofreDeTokens(new AgendaProperties(Base64.getEncoder().encodeToString(chave)));
  }

  @Test
  @DisplayName("o que é guardado abre de volta e não traz o token legível")
  void idaEVolta() {
    byte[] fechado = cofre.fechar(TOKEN, "1:acesso");

    assertThat(new String(fechado, StandardCharsets.ISO_8859_1)).doesNotContain(TOKEN);
    assertThat(cofre.abrir(fechado, "1:acesso")).contains(TOKEN);
  }

  @Test
  @DisplayName("o mesmo token fechado duas vezes gera bytes diferentes")
  void vetorNovoACadaVez() {
    assertThat(cofre.fechar(TOKEN, "1:acesso")).isNotEqualTo(cofre.fechar(TOKEN, "1:acesso"));
  }

  @Test
  @DisplayName("não abre com outra chave, para outro dono ou campo, adulterado ou truncado")
  void recusa() {
    byte[] fechado = cofre.fechar(TOKEN, "1:acesso");
    byte[] adulterado = fechado.clone();
    adulterado[adulterado.length - 1] ^= 1;

    assertThat(cofre((byte) 2).abrir(fechado, "1:acesso")).isEmpty();
    assertThat(cofre.abrir(fechado, "2:acesso")).isEmpty();
    assertThat(cofre.abrir(fechado, "1:renovacao")).isEmpty();
    assertThat(cofre.abrir(adulterado, "1:acesso")).isEmpty();
    assertThat(cofre.abrir(new byte[] {1, 2}, "1:acesso")).isEmpty();
  }
}
