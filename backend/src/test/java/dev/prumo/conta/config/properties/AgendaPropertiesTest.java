package dev.prumo.conta.config.properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Base64;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class AgendaPropertiesTest {

  private static final String CHAVE = Base64.getEncoder().encodeToString(new byte[32]);

  @ParameterizedTest(name = "chave inválida \"{0}\" impede a subida sem repetir o valor")
  @ValueSource(strings = {"nao-e-base64!", "Y3VydGE=", "YWJjZGVmZ2hpamtsbW5vcHFyc3R1dnd4eXo="})
  void chaveInvalida(String valor) {
    assertThatThrownBy(() -> new AgendaProperties(valor))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessageContaining("PRUMO_TOKEN_KEY")
        .hasMessageNotContaining(valor);
  }

  @Test
  @DisplayName("sem chave a agenda fica indisponível, e a chave nunca aparece no texto do objeto")
  void chaveOpcionalEOculta() {
    assertThat(new AgendaProperties("").chave()).isEmpty();
    assertThat(new AgendaProperties(CHAVE).chave())
        .hasValueSatisfying(c -> assertThat(c).hasSize(32));
    assertThat(new AgendaProperties(CHAVE).toString()).doesNotContain(CHAVE);
  }
}
