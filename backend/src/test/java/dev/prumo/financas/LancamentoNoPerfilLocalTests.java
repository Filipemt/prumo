package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import dev.prumo.conta.CredencialDeTeste;
import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** O login de teste, usado pelo QA, abre outro tipo de autenticação; o dono é o mesmo. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("local")
@Import(TestcontainersConfiguration.class)
class LancamentoNoPerfilLocalTests {

  @LocalServerPort private int port;
  @Autowired private JdbcClient jdbc;

  @DynamicPropertySource
  static void credencial(DynamicPropertyRegistry registry) {
    CredencialDeTeste.registrar(registry);
  }

  @Test
  @DisplayName("Com o usuário de teste, o lançamento é gravado com ele como dono")
  void usuarioDeTeste() {
    TestBrowser browser = new TestBrowser(port);
    assertThat(browser.post("/api/auth/test-login", CredencialDeTeste.json()).statusCode())
        .isEqualTo(204);

    HttpResponse<String> resposta =
        browser.post("/api/financas/lancamentos", "{\"tipo\":\"RECEITA\",\"valor\":1}");

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    assertThat(
            jdbc.sql("select u.email from lancamento l join usuario u on u.id = l.usuario_id")
                .query(String.class)
                .list())
        .containsExactly(CredencialDeTeste.EMAIL.toLowerCase(java.util.Locale.ROOT));
  }
}
