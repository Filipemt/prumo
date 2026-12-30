package dev.prumo.comum;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import dev.prumo.conta.CredencialDeTeste;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/** No perfil local, que tem todas as rotas, inclusive a do login de teste. */
@SpringBootTest
@ActiveProfiles("local")
@Import(TestcontainersConfiguration.class)
class CatalogoDeRotasTest {

  @Autowired
  @Qualifier("requestMappingHandlerMapping")
  private RequestMappingHandlerMapping rotas;

  @DynamicPropertySource
  static void credencial(DynamicPropertyRegistry registry) {
    CredencialDeTeste.registrar(registry);
  }

  @Test
  @DisplayName("Toda rota do Prumo tem um texto próprio no log")
  void todaRotaTemTexto() {
    List<String> esperadas = new ArrayList<>();
    rotas
        .getHandlerMethods()
        .forEach((rota, metodo) -> {
          if (metodo.getBeanType().getPackageName().startsWith("dev.prumo")) {
            rota.getMethodsCondition()
                .getMethods()
                .forEach(verbo ->
                    rota.getPatternValues().forEach(padrao -> esperadas.add(verbo + " " + padrao)));
          }
        });
    // Atendidas pelos filtros de segurança, antes de qualquer controller.
    esperadas.add("POST /api/auth/logout");
    esperadas.add("GET /api/auth/callback/{provedor}");

    // Health check não entra no log.
    assertThat(esperadas.remove("GET /api/health")).isTrue();
    assertThat(esperadas).hasSizeGreaterThan(40);
    assertThat(esperadas.stream().filter(rota -> !temTexto(rota)))
        .as("rotas sem texto no CatalogoDeRotas")
        .isEmpty();
  }

  private static boolean temTexto(String esperada) {
    String[] partes = esperada.split(" ");
    return CatalogoDeRotas.de(partes[0], partes[1].replaceAll("\\{\\w+}", "1"))
        .filter(rota -> rota.padrao().getPatternString().equals(partes[1]))
        .isPresent();
  }
}
