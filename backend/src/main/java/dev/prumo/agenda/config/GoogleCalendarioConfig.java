package dev.prumo.agenda.config;

import java.net.URI;
import java.time.Duration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
class GoogleCalendarioConfig {

  @Bean
  EnderecoDaAgenda enderecoDaAgenda() {
    // Fixo: o token do usuário só pode ir para o Google.
    return new EnderecoDaAgenda(
        URI.create("https://www.googleapis.com/calendar/v3"),
        Duration.ofSeconds(5),
        Duration.ofSeconds(10));
  }
}
