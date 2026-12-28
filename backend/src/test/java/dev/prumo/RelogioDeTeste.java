package dev.prumo;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

/** Relógio que o teste acerta. O padrão é meio-dia de 22/12/2026 em São Paulo. */
public final class RelogioDeTeste extends Clock {

  public static final Instant PADRAO = Instant.parse("2026-12-22T15:00:00Z");

  private volatile Instant agora = PADRAO;

  public void acertar(String instante) {
    agora = Instant.parse(instante);
  }

  public void reiniciar() {
    agora = PADRAO;
  }

  @Override
  public Instant instant() {
    return agora;
  }

  @Override
  public ZoneId getZone() {
    return ZoneOffset.UTC;
  }

  @Override
  public Clock withZone(ZoneId zone) {
    return Clock.fixed(agora, zone);
  }

  @TestConfiguration(proxyBeanMethods = false)
  public static class Configuracao {
    @Bean
    @Primary
    RelogioDeTeste relogioDeTeste() {
      return new RelogioDeTeste();
    }
  }
}
