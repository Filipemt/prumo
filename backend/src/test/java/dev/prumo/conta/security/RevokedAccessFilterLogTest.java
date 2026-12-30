package dev.prumo.conta.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import dev.prumo.conta.service.ContaService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

@ExtendWith(OutputCaptureExtension.class)
class RevokedAccessFilterLogTest {

  @AfterEach
  void limpar() {
    SecurityContextHolder.clearContext();
  }

  @Test
  void contaForaDaListaViraAvisoSoComOId(CapturedOutput saida) throws Exception {
    var usuario = new UsuarioAutenticado(42, "Pessoa Sigilosa", "fora@example.com");
    SecurityContextHolder.getContext()
        .setAuthentication(UsernamePasswordAuthenticationToken.authenticated(usuario, null, null));

    new RevokedAccessFilter(mock(ContaService.class))
        .doFilter(
            new MockHttpServletRequest(), new MockHttpServletResponse(), new MockFilterChain());

    assertThat(saida)
        .contains("WARN", "Sessão encerrada: conta fora da lista (usuário 42)")
        .doesNotContain("Sigilosa", "fora@example.com");
  }
}
