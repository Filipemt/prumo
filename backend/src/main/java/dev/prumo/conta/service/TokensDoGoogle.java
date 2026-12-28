package dev.prumo.conta.service;

import java.time.Instant;

record TokensDoGoogle(String accessToken, String refreshToken, Instant expiraEm) {

  @Override
  public String toString() {
    return "TokensDoGoogle[valores omitidos]";
  }
}
