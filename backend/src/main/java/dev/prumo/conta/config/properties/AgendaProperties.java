package dev.prumo.conta.config.properties;

import java.util.Base64;
import java.util.Optional;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Chave que cifra os tokens da agenda: 32 bytes em Base64. Sem ela o backend sobe, mas a agenda
 * fica indisponível.
 */
@ConfigurationProperties("prumo.agenda")
public record AgendaProperties(@DefaultValue("") String tokenKey) {

  private static final int TAMANHO_DA_CHAVE = 32;

  public AgendaProperties {
    if (!tokenKey.isBlank() && decodificar(tokenKey).length != TAMANHO_DA_CHAVE) {
      // A mensagem não repete o valor recebido.
      throw new IllegalArgumentException("PRUMO_TOKEN_KEY deve ter 32 bytes em Base64.");
    }
  }

  public Optional<byte[]> chave() {
    return tokenKey.isBlank() ? Optional.empty() : Optional.of(decodificar(tokenKey));
  }

  private static byte[] decodificar(String valor) {
    try {
      return Base64.getDecoder().decode(valor.strip());
    } catch (IllegalArgumentException e) {
      return new byte[0];
    }
  }

  @Override
  public String toString() {
    return "AgendaProperties[chave omitida]";
  }
}
