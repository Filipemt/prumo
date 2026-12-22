package dev.prumo.conta;

import dev.prumo.conta.model.Usuario;
import dev.prumo.conta.repository.UsuarioRepository;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Usuário fictício do QA, criado só no perfil local. A credencial vem do ambiente e não tem valor
 * padrão; a senha fica em memória apenas como hash.
 */
@Component
@Profile("local")
class LocalTestUser implements ApplicationRunner {

  private static final String NOME = "Usuário de Teste";
  private static final Pattern EMAIL = Pattern.compile("[^@\\s]+@[^@\\s]+");
  private static final int LIMITE_DO_BCRYPT = 72;

  private final UsuarioRepository usuarios;
  private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
  private final String email;
  private final String passwordHash;

  LocalTestUser(
      UsuarioRepository usuarios,
      @Value("${prumo.auth.test-user.email}") String email,
      @Value("${prumo.auth.test-user.password}") String password) {
    this.usuarios = usuarios;
    this.email = Usuario.normalizarEmail(email);
    if (!EMAIL.matcher(this.email).matches()
        || this.email.length() > 254
        || password.isBlank()
        || password.getBytes(StandardCharsets.UTF_8).length > LIMITE_DO_BCRYPT) {
      // A mensagem não repete os valores recebidos.
      throw new IllegalStateException(
          "No perfil local, defina PRUMO_TEST_USER_EMAIL (um e-mail) e"
              + " PRUMO_TEST_USER_PASSWORD (até 72 bytes).");
    }
    this.passwordHash = encoder.encode(password);
  }

  String email() {
    return email;
  }

  boolean confere(String informado, String password) {
    // A senha é sempre comparada, para o tempo de resposta não revelar se o e-mail existe.
    boolean senhaCerta = encoder.matches(password, passwordHash);
    return senhaCerta && email.equals(Usuario.normalizarEmail(informado));
  }

  Usuario usuario() {
    return usuarios.gravarSeNovo(email, NOME);
  }

  @Override
  public void run(ApplicationArguments args) {
    usuario();
  }
}
