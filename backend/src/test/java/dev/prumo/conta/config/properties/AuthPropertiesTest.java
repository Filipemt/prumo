package dev.prumo.conta.config.properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.net.URI;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class AuthPropertiesTest {

  @ParameterizedTest
  @ValueSource(
      strings = {
        "http://prumo.example.com",
        "http://localhost.evil.test",
        "https://prumo.example.com/",
        "https://prumo.example.com/app",
        "https://prumo.example.com?x=1",
        "https://alguem@prumo.example.com",
        "ftp://localhost",
        "/relativa"
      })
  @DisplayName("Origem pública que não é uma origem segura impede a subida")
  void origemPublicaInvalida(String url) {
    assertThatThrownBy(() -> properties(url, List.of()))
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessageContaining("PRUMO_PUBLIC_URL");
  }

  @ParameterizedTest
  @ValueSource(strings = {"http://localhost:4200", "http://127.0.0.1", "https://prumo.example.com"})
  void origemPublicaValida(String url) {
    assertThat(properties(url, List.of()).publicUrl()).isEqualTo(URI.create(url));
  }

  @ParameterizedTest
  @ValueSource(strings = {"sem-arroba", "a@@b.com", "a b@c.com", "a@b.com;c@d.com"})
  @DisplayName("E-mail malformado na lista impede a subida sem repetir o valor")
  void emailInvalido(String email) {
    assertThatThrownBy(() -> properties("http://localhost:4200", List.of(email)))
        .hasMessage("PRUMO_ALLOWED_EMAILS tem um e-mail inválido.");
  }

  @Test
  @DisplayName("A lista é normalizada e ignora entradas vazias")
  void listaNormalizada() {
    var auth = properties("http://localhost:4200", List.of(" Dona@Example.com ", " "));

    assertThat(auth.allowedEmailSet()).containsExactly("dona@example.com");
  }

  @Test
  @DisplayName("Credencial pela metade impede a subida, e a credencial não aparece em texto")
  void credencial() {
    assertThatThrownBy(() -> new AuthProperties.Google("id", ""))
        .hasMessageContaining("PRUMO_GOOGLE_CLIENT_SECRET");
    assertThatThrownBy(() -> new AuthProperties.Google(" ", "segredo"))
        .hasMessageContaining("PRUMO_GOOGLE_CLIENT_ID");
    assertThat(new AuthProperties.Google("id", "segredo").toString()).doesNotContain("segredo");
  }

  @Test
  @DisplayName("Limite de tentativas precisa ser positivo")
  void limite() {
    assertThatThrownBy(() -> new AuthProperties.LoginLimit(0, Duration.ofMinutes(1)))
        .hasMessageContaining("PRUMO_LOGIN_LIMIT_MAX");
    assertThatThrownBy(() -> new AuthProperties.LoginLimit(1, Duration.ZERO))
        .hasMessageContaining("PRUMO_LOGIN_LIMIT_WINDOW");
  }

  private static AuthProperties properties(String url, List<String> emails) {
    return new AuthProperties(
        URI.create(url),
        emails,
        new AuthProperties.Google("", ""),
        new AuthProperties.LoginLimit(1, Duration.ofSeconds(1)));
  }
}
