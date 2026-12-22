package dev.prumo.conta;

import java.util.UUID;
import org.springframework.test.context.DynamicPropertyRegistry;

/** Credencial do usuário fictício, gerada a cada execução: nenhuma fica escrita no projeto. */
final class CredencialDeTeste {

  static final String EMAIL = "qa-" + UUID.randomUUID() + "@example.com";
  static final String SENHA = UUID.randomUUID().toString();

  private CredencialDeTeste() {}

  static void registrar(DynamicPropertyRegistry registry) {
    registry.add("PRUMO_TEST_USER_EMAIL", () -> EMAIL);
    registry.add("PRUMO_TEST_USER_PASSWORD", () -> SENHA);
  }

  static String json() {
    return json(EMAIL, SENHA);
  }

  static String json(String email, String senha) {
    return "{\"email\":\"%s\",\"senha\":\"%s\"}".formatted(email, senha);
  }
}
