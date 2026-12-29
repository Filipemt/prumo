package dev.prumo.comum;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.security.Principal;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.HandlerMapping;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Uma linha por escrita de qualquer área: rota, ids, resultado e usuário. Do pedido só entram o
 * padrão da rota e os ids numéricos, nunca o corpo nem o texto do endereço.
 */
@Configuration(proxyBeanMethods = false)
class RegistroDeEscritas implements WebMvcConfigurer, HandlerInterceptor {

  private static final Logger LOG = LoggerFactory.getLogger(RegistroDeEscritas.class);

  private static final Set<String> ESCRITAS = Set.of("POST", "PUT", "PATCH", "DELETE");
  private static final Pattern ID = Pattern.compile("[0-9]{1,19}");

  @Override
  public void addInterceptors(InterceptorRegistry registry) {
    // Login e logout têm o próprio registro.
    registry.addInterceptor(this).addPathPatterns("/api/**").excludePathPatterns("/api/auth/**");
  }

  @Override
  public void afterCompletion(
      HttpServletRequest request, HttpServletResponse response, Object handler, Exception falha) {
    // Falha que chega aqui é inesperada, e o registro dela é de RegistroDeErros.
    if (falha != null || !ESCRITAS.contains(request.getMethod())) {
      return;
    }
    HttpStatus.Series serie = HttpStatus.Series.resolve(response.getStatus());
    Object rota = request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
    Principal usuario = request.getUserPrincipal();
    // Falha do servidor já foi registrada onde aconteceu; recusa só interessa ao depurar.
    if (serie == HttpStatus.Series.SUCCESSFUL) {
      LOG.info(
          "Escrita {} {} {} -> {} (usuário {})",
          request.getMethod(),
          rota,
          ids(request),
          response.getStatus(),
          usuario == null ? "desconhecido" : usuario.getName());
    } else if (serie == HttpStatus.Series.CLIENT_ERROR) {
      LOG.debug("Escrita {} {} recusada -> {}", request.getMethod(), rota, response.getStatus());
    }
  }

  private static Map<String, String> ids(HttpServletRequest request) {
    Map<String, String> ids = new TreeMap<>();
    if (request.getAttribute(HandlerMapping.URI_TEMPLATE_VARIABLES_ATTRIBUTE)
        instanceof Map<?, ?> variaveis) {
      variaveis.forEach((nome, valor) -> {
        if (ID.matcher(String.valueOf(valor)).matches()) {
          ids.put(String.valueOf(nome), String.valueOf(valor));
        }
      });
    }
    return ids;
  }
}
