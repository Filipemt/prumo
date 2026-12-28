package dev.prumo.conta.service;

import dev.prumo.conta.model.ResultadoDaConexao;

/** Resposta do Google a um código: os tokens só existem quando o resultado é conectada. */
record Autorizacao(ResultadoDaConexao resultado, TokensDoGoogle tokens) {

  static Autorizacao aceita(TokensDoGoogle tokens) {
    return new Autorizacao(ResultadoDaConexao.CONECTADA, tokens);
  }

  static Autorizacao recusada(ResultadoDaConexao resultado) {
    return new Autorizacao(resultado, null);
  }
}
