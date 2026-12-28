package dev.prumo.conta.service;

import dev.prumo.conta.config.properties.AuthProperties;
import dev.prumo.conta.model.PedidoDeConexao;
import dev.prumo.conta.model.ResultadoDaConexao;
import dev.prumo.conta.model.Usuario;
import dev.prumo.conta.service.UsoDaAgendaException.Motivo;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.crypto.keygen.Base64StringKeyGenerator;
import org.springframework.security.crypto.keygen.StringKeyGenerator;
import org.springframework.security.oauth2.client.endpoint.OAuth2AccessTokenResponseClient;
import org.springframework.security.oauth2.client.endpoint.OAuth2AuthorizationCodeGrantRequest;
import org.springframework.security.oauth2.client.endpoint.OAuth2RefreshTokenGrantRequest;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.security.oauth2.core.OAuth2AuthorizationException;
import org.springframework.security.oauth2.core.OAuth2RefreshToken;
import org.springframework.security.oauth2.core.endpoint.OAuth2AccessTokenResponse;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationExchange;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationResponse;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoderFactory;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;

/**
 * A conversa OAuth da agenda, separada da do login: usa o mesmo cliente do Google, com o escopo de
 * eventos e acesso renovável, pedidos só quando o usuário conecta.
 */
@Component
class GoogleAgendaOAuth {

  /** O menor escopo que lê e altera eventos: só das agendas do próprio usuário. */
  static final String ESCOPO = "https://www.googleapis.com/auth/calendar.events.owned";

  private static final String RETORNO = "/api/conta/agenda/retorno";
  private static final Logger LOG = LoggerFactory.getLogger(GoogleAgendaOAuth.class);

  /** Códigos que podem ir para o log; a descrição do erro nunca vai. */
  private static final Set<String> CAUSAS_CONHECIDAS =
      Set.of(
          "invalid_client",
          "invalid_grant",
          "invalid_request",
          "invalid_token_response",
          "server_error",
          "unauthorized_client");

  private final ObjectProvider<ClientRegistrationRepository> google;
  private final OAuth2AccessTokenResponseClient<OAuth2AuthorizationCodeGrantRequest> codigos;
  private final OAuth2AccessTokenResponseClient<OAuth2RefreshTokenGrantRequest> renovacoes;
  private final JwtDecoderFactory<ClientRegistration> idTokens;
  private final AuthProperties auth;
  private final Clock clock;
  private final StringKeyGenerator sorteio =
      new Base64StringKeyGenerator(Base64.getUrlEncoder().withoutPadding(), 32);

  GoogleAgendaOAuth(
      ObjectProvider<ClientRegistrationRepository> google,
      OAuth2AccessTokenResponseClient<OAuth2AuthorizationCodeGrantRequest> codigos,
      OAuth2AccessTokenResponseClient<OAuth2RefreshTokenGrantRequest> renovacoes,
      JwtDecoderFactory<ClientRegistration> idTokens,
      AuthProperties auth,
      Clock clock) {
    this.google = google;
    this.codigos = codigos;
    this.renovacoes = renovacoes;
    this.idTokens = idTokens;
    this.auth = auth;
    this.clock = clock;
  }

  boolean disponivel() {
    return google.getIfAvailable() != null;
  }

  PedidoDeConexao novoPedido() {
    return new PedidoDeConexao(sorteio.generateKey(), sorteio.generateKey());
  }

  URI enderecoDeConsentimento(PedidoDeConexao pedido, String email) {
    return URI.create(
        autorizacao(
                pedido,
                Map.of(
                    "access_type", "offline",
                    // Sem isto o Google não repete o token de renovação a quem já autorizou.
                    "prompt", "consent",
                    "login_hint", email,
                    "code_challenge", desafio(pedido.codeVerifier()),
                    "code_challenge_method", "S256"))
            .getAuthorizationRequestUri());
  }

  /** Troca o código pelos tokens, ou diz por que a conexão não vale. */
  Autorizacao trocar(String codigo, PedidoDeConexao pedido, String emailDoUsuario) {
    ClientRegistration registro = registro();
    var resposta =
        OAuth2AuthorizationResponse.success(codigo)
            .redirectUri(redirectUri())
            .state(pedido.state())
            .build();
    try {
      OAuth2AccessTokenResponse tokens =
          codigos.getTokenResponse(
              new OAuth2AuthorizationCodeGrantRequest(
                  registro,
                  new OAuth2AuthorizationExchange(autorizacao(pedido, Map.of()), resposta)));
      if (!tokens.getAccessToken().getScopes().contains(ESCOPO)) {
        return Autorizacao.recusada(ResultadoDaConexao.CANCELADA);
      }
      if (!mesmaConta(registro, tokens, emailDoUsuario)) {
        return Autorizacao.recusada(ResultadoDaConexao.OUTRA_CONTA);
      }
      if (tokens.getRefreshToken() == null) {
        return Autorizacao.recusada(ResultadoDaConexao.FALHA);
      }
      return Autorizacao.aceita(
          tokens(tokens.getAccessToken(), tokens.getRefreshToken().getTokenValue()));
    } catch (OAuth2AuthorizationException e) {
      registrarFalha("troca do código", e);
      return Autorizacao.recusada(ResultadoDaConexao.FALHA);
    } catch (JwtException e) {
      LOG.warn("Conexão da agenda recusada: identificação do Google inválida");
      return Autorizacao.recusada(ResultadoDaConexao.FALHA);
    }
  }

  /**
   * Vazio quando o acesso foi revogado ou expirou. Outra falha é indisponibilidade, e não apaga o
   * que está guardado.
   */
  Optional<TokensDoGoogle> renovar(TokensDoGoogle atuais) {
    var vencido =
        new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER, atuais.accessToken(), null, null);
    try {
      OAuth2AccessTokenResponse tokens =
          renovacoes.getTokenResponse(
              new OAuth2RefreshTokenGrantRequest(
                  registro(), vencido, new OAuth2RefreshToken(atuais.refreshToken(), null)));
      OAuth2RefreshToken novo = tokens.getRefreshToken();
      return Optional.of(
          tokens(
              tokens.getAccessToken(),
              novo == null ? atuais.refreshToken() : novo.getTokenValue()));
    } catch (OAuth2AuthorizationException e) {
      registrarFalha("renovação", e);
      if ("invalid_grant".equals(e.getError().getErrorCode())) {
        return Optional.empty();
      }
      throw new UsoDaAgendaException(Motivo.GOOGLE_INDISPONIVEL);
    }
  }

  private TokensDoGoogle tokens(OAuth2AccessToken acesso, String renovacao) {
    var validade = Duration.between(acesso.getIssuedAt(), acesso.getExpiresAt());
    return new TokensDoGoogle(acesso.getTokenValue(), renovacao, clock.instant().plus(validade));
  }

  private boolean mesmaConta(
      ClientRegistration registro, OAuth2AccessTokenResponse tokens, String emailDoUsuario) {
    if (!(tokens.getAdditionalParameters().get("id_token") instanceof String idToken)) {
      return false;
    }
    Jwt conta = idTokens.createDecoder(registro).decode(idToken);
    return Boolean.TRUE.equals(conta.getClaimAsBoolean("email_verified"))
        && conta.getClaimAsString("email") != null
        && Usuario.normalizarEmail(conta.getClaimAsString("email")).equals(emailDoUsuario);
  }

  private OAuth2AuthorizationRequest autorizacao(
      PedidoDeConexao pedido, Map<String, Object> parametros) {
    ClientRegistration registro = registro();
    return OAuth2AuthorizationRequest.authorizationCode()
        .authorizationUri(registro.getProviderDetails().getAuthorizationUri())
        .clientId(registro.getClientId())
        .redirectUri(redirectUri())
        .scopes(Set.of("openid", "email", ESCOPO))
        .state(pedido.state())
        .attributes(Map.of("code_verifier", pedido.codeVerifier()))
        .additionalParameters(parametros)
        .build();
  }

  private ClientRegistration registro() {
    return google.getObject().findByRegistrationId("google");
  }

  private String redirectUri() {
    return auth.publicUrl() + RETORNO;
  }

  private static void registrarFalha(String etapa, OAuth2AuthorizationException e) {
    String codigo = e.getError().getErrorCode();
    LOG.warn(
        "Falha do Google na {} da agenda (causa: {})",
        etapa,
        CAUSAS_CONHECIDAS.contains(codigo) ? codigo : "desconhecida");
  }

  private static String desafio(String verificador) {
    try {
      byte[] resumo =
          MessageDigest.getInstance("SHA-256")
              .digest(verificador.getBytes(StandardCharsets.US_ASCII));
      return Base64.getUrlEncoder().withoutPadding().encodeToString(resumo);
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }
}
