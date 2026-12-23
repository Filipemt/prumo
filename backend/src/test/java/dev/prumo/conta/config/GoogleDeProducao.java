package dev.prumo.conta.config;

import dev.prumo.conta.config.properties.AuthProperties;
import java.net.URI;
import java.util.List;
import org.springframework.security.oauth2.client.registration.ClientRegistration;

/** O registro do Google como a produção o monta, para o dublê trocar só os endereços. */
public final class GoogleDeProducao {

  private GoogleDeProducao() {}

  public static ClientRegistration registro() {
    var auth =
        new AuthProperties(
            URI.create("http://localhost:4200"),
            List.of(),
            new AuthProperties.Google("cliente-de-teste", "segredo-de-teste"),
            null);
    return new GoogleLoginConfig().googleRegistrations(auth).findByRegistrationId("google");
  }
}
