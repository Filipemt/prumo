package dev.prumo.conta.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Janela deslizante em memória, por chave. Tentativa recusada não conta, então o bloqueio termina
 * quando a mais antiga sai da janela.
 */
public class LoginRateLimiter {

  private final int max;
  private final Duration window;
  private final Clock clock;
  private final Map<String, Deque<Instant>> attempts;

  public LoginRateLimiter(int max, Duration window, Clock clock, int maxKeys) {
    this.max = max;
    this.window = window;
    this.clock = clock;
    // Ordem de acesso: ao encher, sai a chave parada há mais tempo.
    this.attempts =
        new LinkedHashMap<>(16, 0.75f, true) {
          @Override
          protected boolean removeEldestEntry(Map.Entry<String, Deque<Instant>> eldest) {
            return size() > maxKeys;
          }
        };
  }

  /** Zero se a tentativa passa; senão, quantos segundos esperar. */
  synchronized long retryAfterSeconds(String key) {
    Instant now = clock.instant();
    Deque<Instant> recent = attempts.computeIfAbsent(key, k -> new ArrayDeque<>());
    while (!recent.isEmpty() && !recent.peekFirst().plus(window).isAfter(now)) {
      recent.removeFirst();
    }
    if (recent.size() < max) {
      recent.addLast(now);
      return 0;
    }
    return Duration.between(now, recent.peekFirst().plus(window)).plusMillis(999).toSeconds();
  }
}
