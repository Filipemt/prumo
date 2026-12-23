package dev.prumo.conta;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;

/** Aponta o cliente OIDC para o provedor local; o resto da configuração é o de produção. */
@TestConfiguration(proxyBeanMethods = false)
public class FakeGoogleConfiguration {

  @Bean
  @Primary
  ClientRegistrationRepository fakeGoogleRegistrations() {
    return new InMemoryClientRegistrationRepository(FakeGoogle.INSTANCE.registration());
  }
}
