package dev.prumo.conta.service;

import dev.prumo.conta.model.ConexaoGoogleAgenda;
import java.util.Optional;
import org.springframework.stereotype.Component;

/** Traduz entre os tokens do Google e a forma cifrada em que são gravados. */
@Component
class TokensDaAgenda {

  private static final String RENOVACAO = ":renovacao";
  private static final String ACESSO = ":acesso";

  private final CofreDeTokens cofre;

  TokensDaAgenda(CofreDeTokens cofre) {
    this.cofre = cofre;
  }

  ConexaoGoogleAgenda fechar(long usuarioId, TokensDoGoogle tokens) {
    return new ConexaoGoogleAgenda(
        cofre.fechar(tokens.refreshToken(), usuarioId + RENOVACAO),
        cofre.fechar(tokens.accessToken(), usuarioId + ACESSO),
        tokens.expiraEm());
  }

  Optional<TokensDoGoogle> abrir(long usuarioId, ConexaoGoogleAgenda conexao) {
    if (conexao.refreshToken() == null) {
      return Optional.empty();
    }
    Optional<String> renovacao = cofre.abrir(conexao.refreshToken(), usuarioId + RENOVACAO);
    Optional<String> acesso = cofre.abrir(conexao.accessToken(), usuarioId + ACESSO);
    return renovacao.flatMap(
        refresh -> acesso.map(access -> new TokensDoGoogle(access, refresh, conexao.expiraEm())));
  }
}
