package dev.prumo.conta;

import java.net.URI;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** Variáveis de ambiente do login, validadas na subida. As mensagens não repetem os valores. */
@ConfigurationProperties("prumo.auth")
record AuthProperties(
    @DefaultValue("http://localhost:4200") URI publicUrl,
    @DefaultValue List<String> allowedEmails,
    @DefaultValue Google google,
    @DefaultValue LoginLimit loginLimit) {

  private static final Pattern EMAIL = Pattern.compile("[^@\\s]+@[^@\\s]+");
  private static final Set<String> LOCAL_HOSTS = Set.of("localhost", "127.0.0.1");

  AuthProperties {
    boolean origemPura =
        publicUrl.getHost() != null
            && publicUrl.getRawPath().isEmpty()
            && publicUrl.getRawQuery() == null
            && publicUrl.getRawFragment() == null
            && publicUrl.getRawUserInfo() == null;
    boolean seguro =
        "https".equals(publicUrl.getScheme())
            || "http".equals(publicUrl.getScheme()) && LOCAL_HOSTS.contains(publicUrl.getHost());
    if (!origemPura || !seguro) {
      throw new IllegalArgumentException(
          "PRUMO_PUBLIC_URL deve ser só a origem, sem barra final, e usar https fora de localhost.");
    }
    allowedEmails =
        allowedEmails.stream().map(AuthProperties::normalize).filter(e -> !e.isEmpty()).toList();
    if (!allowedEmails.stream().allMatch(e -> EMAIL.matcher(e).matches() && e.length() <= 254)) {
      throw new IllegalArgumentException("PRUMO_ALLOWED_EMAILS tem um e-mail inválido.");
    }
  }

  static String normalize(String email) {
    return email.strip().toLowerCase(Locale.ROOT);
  }

  Set<String> allowedEmailSet() {
    return allowedEmails.stream().collect(Collectors.toUnmodifiableSet());
  }

  record Google(@DefaultValue("") String clientId, @DefaultValue("") String clientSecret) {

    Google {
      if (clientId.isBlank() != clientSecret.isBlank()) {
        throw new IllegalArgumentException(
            "Defina PRUMO_GOOGLE_CLIENT_ID e PRUMO_GOOGLE_CLIENT_SECRET juntos, ou nenhum.");
      }
    }

    @Override
    public String toString() {
      return "Google[credencial omitida]";
    }
  }

  record LoginLimit(@DefaultValue("20") int max, @DefaultValue("5m") Duration window) {

    LoginLimit {
      if (max < 1 || window.compareTo(Duration.ofSeconds(1)) < 0) {
        throw new IllegalArgumentException(
            "PRUMO_LOGIN_LIMIT_MAX e PRUMO_LOGIN_LIMIT_WINDOW devem ser positivos.");
      }
    }
  }
}
