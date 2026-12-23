package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.params.provider.Arguments.arguments;

import dev.prumo.PrumoApplication;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.core.env.StandardEnvironment;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@Testcontainers
@ExtendWith(OutputCaptureExtension.class)
class CredencialAusenteTests {

  @Container
  private static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:18.7");

  static Stream<Arguments> credenciaisIncompletas() {
    String email = CredencialDeTeste.EMAIL;
    String senha = CredencialDeTeste.SENHA;
    return Stream.of(
        arguments("sem as duas", "", ""),
        arguments("sem a senha", email, ""),
        arguments("sem o e-mail", "", senha),
        arguments("com e-mail malformado", "sem-arroba-" + senha, senha),
        arguments("com senha longa demais", email, senha + senha + senha));
  }

  @ParameterizedTest(name = "O perfil local não sobe {0}, e a mensagem não mostra valores")
  @MethodSource("credenciaisIncompletas")
  void perfilLocalExigeCredencial(String caso, String email, String senha, CapturedOutput log) {
    // Sem as variáveis da máquina, e a ausente nem é passada: um valor padrão apareceria aqui.
    StandardEnvironment environment = new StandardEnvironment();
    environment.getPropertySources().remove("systemEnvironment");
    List<String> argumentos =
        new ArrayList<>(
            List.of(
                "--server.port=0",
                "--spring.datasource.url=" + POSTGRES.getJdbcUrl(),
                "--spring.datasource.username=" + POSTGRES.getUsername(),
                "--spring.datasource.password=" + POSTGRES.getPassword()));
    if (!email.isEmpty()) {
      argumentos.add("--PRUMO_TEST_USER_EMAIL=" + email);
    }
    if (!senha.isEmpty()) {
      argumentos.add("--PRUMO_TEST_USER_PASSWORD=" + senha);
    }

    assertThatThrownBy(() ->
            new SpringApplicationBuilder(PrumoApplication.class)
                .environment(environment)
                .profiles("local")
                .run(argumentos.toArray(String[]::new))
                .close())
        .rootCause()
        .hasMessageContaining("PRUMO_TEST_USER_EMAIL")
        .hasMessageContaining("PRUMO_TEST_USER_PASSWORD");
    assertThat(log).doesNotContain(CredencialDeTeste.SENHA, CredencialDeTeste.EMAIL);
  }
}
