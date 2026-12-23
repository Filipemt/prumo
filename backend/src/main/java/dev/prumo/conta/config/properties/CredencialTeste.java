package dev.prumo.conta.config.properties;

import dev.prumo.conta.model.Usuario;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

/** Credencial do usuário fictício do perfil local, validada na subida. */
public record CredencialTeste(String email, String senha) {

  private static final Pattern EMAIL = Pattern.compile("[^@\\s]+@[^@\\s]+");
  private static final int LIMITE_DO_BCRYPT = 72;

  public CredencialTeste {
    email = Usuario.normalizarEmail(email);
    if (!EMAIL.matcher(email).matches()
        || email.length() > 254
        || senha.isBlank()
        || senha.getBytes(StandardCharsets.UTF_8).length > LIMITE_DO_BCRYPT) {
      // A mensagem não repete os valores recebidos.
      throw new IllegalStateException(
          "No perfil local, defina PRUMO_TEST_USER_EMAIL (um e-mail) e"
              + " PRUMO_TEST_USER_PASSWORD (até 72 bytes).");
    }
  }

  @Override
  public String toString() {
    return "CredencialTeste[valores omitidos]";
  }
}
