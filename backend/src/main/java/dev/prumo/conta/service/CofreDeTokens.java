package dev.prumo.conta.service;

import dev.prumo.conta.config.properties.AgendaProperties;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Optional;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;

/**
 * Cifra os tokens em repouso com AES-256-GCM: vetor aleatório à frente e o contexto (dono e campo)
 * autenticado junto, para que um valor não sirva em outra linha ou coluna.
 */
@Component
class CofreDeTokens {

  private static final String ALGORITMO = "AES/GCM/NoPadding";
  private static final int TAMANHO_DO_VETOR = 12;
  private static final int BITS_DO_SELO = 128;

  private final SecureRandom aleatorio = new SecureRandom();
  private final Optional<SecretKeySpec> chave;

  CofreDeTokens(AgendaProperties agenda) {
    this.chave = agenda.chave().map(bytes -> new SecretKeySpec(bytes, "AES"));
  }

  boolean disponivel() {
    return chave.isPresent();
  }

  byte[] fechar(String token, String contexto) {
    byte[] vetor = new byte[TAMANHO_DO_VETOR];
    aleatorio.nextBytes(vetor);
    try {
      byte[] cifrado =
          cifra(Cipher.ENCRYPT_MODE, vetor, contexto)
              .doFinal(token.getBytes(StandardCharsets.UTF_8));
      return ByteBuffer.allocate(vetor.length + cifrado.length).put(vetor).put(cifrado).array();
    } catch (GeneralSecurityException e) {
      throw new IllegalStateException("Falha ao cifrar.", e);
    }
  }

  /** Vazio quando o valor não pode ser lido: outra chave, outro contexto ou bytes alterados. */
  Optional<String> abrir(byte[] fechado, String contexto) {
    if (fechado.length <= TAMANHO_DO_VETOR) {
      return Optional.empty();
    }
    byte[] vetor = Arrays.copyOf(fechado, TAMANHO_DO_VETOR);
    try {
      byte[] claro =
          cifra(Cipher.DECRYPT_MODE, vetor, contexto)
              .doFinal(fechado, TAMANHO_DO_VETOR, fechado.length - TAMANHO_DO_VETOR);
      return Optional.of(new String(claro, StandardCharsets.UTF_8));
    } catch (GeneralSecurityException e) {
      return Optional.empty();
    }
  }

  private Cipher cifra(int modo, byte[] vetor, String contexto) throws GeneralSecurityException {
    Cipher cifra = Cipher.getInstance(ALGORITMO);
    cifra.init(modo, chave.orElseThrow(), new GCMParameterSpec(BITS_DO_SELO, vetor));
    cifra.updateAAD(contexto.getBytes(StandardCharsets.UTF_8));
    return cifra;
  }
}
