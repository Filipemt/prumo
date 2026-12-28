package dev.prumo.conta.model;

import java.time.Instant;

/** A conexão como gravada: tokens cifrados, ou nulos quando o acesso foi perdido. */
public record ConexaoGoogleAgenda(byte[] refreshToken, byte[] accessToken, Instant expiraEm) {}
