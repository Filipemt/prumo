package dev.prumo.conta.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class LoginRateLimiterTest {

  private Instant now = Instant.parse("2026-01-01T12:00:00Z");

  private final Clock clock =
      new Clock() {
        @Override
        public ZoneId getZone() {
          return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
          return this;
        }

        @Override
        public Instant instant() {
          return now;
        }
      };

  private final LoginRateLimiter limiter = new LoginRateLimiter(2, Duration.ofMinutes(5), clock, 2);

  @Test
  @DisplayName("A janela desliza, e tentativa recusada não prolonga o bloqueio")
  void janelaDeslizante() {
    assertThat(limiter.retryAfterSeconds("a")).isZero();
    now = now.plusSeconds(60);
    assertThat(limiter.retryAfterSeconds("a")).isZero();

    assertThat(limiter.retryAfterSeconds("a")).isEqualTo(240);
    now = now.plusSeconds(239).plusMillis(500);
    assertThat(limiter.retryAfterSeconds("a")).isEqualTo(1);
    now = now.plusMillis(500);
    assertThat(limiter.retryAfterSeconds("a")).isZero();
    assertThat(limiter.retryAfterSeconds("a")).isEqualTo(60);
  }

  @Test
  @DisplayName("Cada endereço tem o próprio limite e a memória tem teto")
  void porEnderecoComTeto() {
    limiter.retryAfterSeconds("a");
    limiter.retryAfterSeconds("a");
    assertThat(limiter.retryAfterSeconds("b")).isZero();
    assertThat(limiter.retryAfterSeconds("a")).isPositive();

    // Teto de 2 chaves: "c" descarta a parada há mais tempo ("b"), e "a" continua bloqueada.
    limiter.retryAfterSeconds("c");
    assertThat(limiter.retryAfterSeconds("a")).isPositive();

    // Com mais duas chaves novas, "a" sai da memória.
    limiter.retryAfterSeconds("d");
    limiter.retryAfterSeconds("e");
    assertThat(limiter.retryAfterSeconds("a")).isZero();
  }
}
