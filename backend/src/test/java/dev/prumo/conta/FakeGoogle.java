package dev.prumo.conta;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import dev.prumo.conta.config.GoogleDeProducao;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Arrays;
import java.util.Base64;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;
import org.springframework.security.oauth2.client.registration.ClientRegistration;

/** Provedor OIDC local no lugar do Google: assina o ID token e confere o PKCE. */
public final class FakeGoogle {

  static final String ASSINATURA_FORJADA = "assinatura_forjada";
  static final String ACCESS_TOKEN = "access-token-falso-do-google";
  static final String REFRESH_TOKEN = "refresh-token-falso-do-google";
  public static final FakeGoogle INSTANCE = new FakeGoogle();

  private final Map<String, Grant> grants = new ConcurrentHashMap<>();
  private final RSAKey key;
  private final RSAKey outraChave;
  private final String base;
  volatile String lastIdToken;

  /** Consentimento da agenda e renovação do acesso, no mesmo provedor do login. */
  final AgendaSimulada agenda = new AgendaSimulada(this::assinarIdToken);

  private record Grant(Map<String, Object> claims, String nonce, String challenge) {}

  private FakeGoogle() {
    try {
      key = new RSAKeyGenerator(2048).keyID("teste").generate();
      outraChave = new RSAKeyGenerator(2048).keyID("teste").generate();
      HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
      server.createContext(
          "/jwks", exchange -> reply(exchange, 200, new JWKSet(key.toPublicJWK()).toString()));
      server.createContext("/token", this::token);
      server.start();
      base = "http://127.0.0.1:" + server.getAddress().getPort();
    } catch (IOException | JOSEException e) {
      throw new IllegalStateException(e);
    }
  }

  /** O registro é o de produção; só mudam os endereços que o backend chama. */
  ClientRegistration registration() {
    ClientRegistration producao = GoogleDeProducao.registro();
    return ClientRegistration.withClientRegistration(producao)
        .tokenUri(base + "/token")
        .jwkSetUri(base + "/jwks")
        .build();
  }

  /** Percorre início, consentimento simulado e callback com a identidade informada. */
  public HttpResponse<String> login(TestBrowser browser, Map<String, Object> claims) {
    Map<String, String> query = start(browser);
    String code = UUID.randomUUID().toString();
    grants.put(code, new Grant(claims, query.get("nonce"), query.get("code_challenge")));
    return browser.get(
        "/api/auth/callback/google?code=" + code + "&state=" + query.get("state"),
        "Accept",
        "text/html");
  }

  Map<String, String> start(TestBrowser browser) {
    HttpResponse<String> response = browser.get("/api/auth/login/google", "Accept", "text/html");
    String location =
        response
            .headers()
            .firstValue("Location")
            .orElseThrow(() ->
                new AssertionError(
                    "Início do login sem Location: status "
                        + response.statusCode()
                        + ", corpo "
                        + response.body()));
    return parse(location.substring(location.indexOf('?') + 1));
  }

  public static Map<String, Object> conta(String email, String nome) {
    return Map.of("sub", "sub-" + email, "email", email, "email_verified", true, "name", nome);
  }

  static Map<String, String> parse(String query) {
    return Arrays.stream(query.split("&"))
        .map(pair -> pair.split("=", 2))
        .collect(
            Collectors.toMap(
                pair -> pair[0],
                pair ->
                    pair[0].equals("state")
                        ? pair[1]
                        : URLDecoder.decode(pair[1], StandardCharsets.UTF_8)));
  }

  private void token(HttpExchange exchange) throws IOException {
    Map<String, String> form =
        parse(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
    Optional<AgendaSimulada.Resposta> daAgenda = agenda.responder(form);
    if (daAgenda.isPresent()) {
      reply(exchange, daAgenda.get().status(), daAgenda.get().json());
      return;
    }
    Grant grant = grants.remove(form.get("code"));
    if (grant == null || !grant.challenge().equals(sha256(form.get("code_verifier")))) {
      reply(exchange, 400, "{\"error\":\"invalid_grant\"}");
      return;
    }
    Map<String, Object> claims = new HashMap<>(grant.claims());
    claims.put("nonce", claims.getOrDefault("nonce", grant.nonce()));
    lastIdToken = assinarIdToken(claims);
    reply(
        exchange,
        200,
        """
        {"access_token":"%s","refresh_token":"%s","token_type":"Bearer",
         "expires_in":300,"scope":"openid email profile","id_token":"%s"}
        """
            .formatted(ACCESS_TOKEN, REFRESH_TOKEN, lastIdToken));
  }

  private String assinarIdToken(Map<String, Object> informadas) {
    JWTClaimsSet.Builder claims =
        new JWTClaimsSet.Builder()
            .issuer("https://accounts.google.com")
            .audience(List.of("cliente-de-teste"))
            .issueTime(new Date())
            .expirationTime(Date.from(Instant.now().plusSeconds(300)));
    informadas.forEach(claims::claim);
    RSAKey assinante = informadas.containsKey(ASSINATURA_FORJADA) ? outraChave : key;
    try {
      SignedJWT jwt =
          new SignedJWT(
              new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("teste").build(), claims.build());
      jwt.sign(new RSASSASigner(assinante));
      return jwt.serialize();
    } catch (JOSEException e) {
      throw new IllegalStateException(e);
    }
  }

  static String sha256(String value) {
    try {
      byte[] digest =
          MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.US_ASCII));
      return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }

  private static void reply(HttpExchange exchange, int status, String json) throws IOException {
    byte[] body = json.getBytes(StandardCharsets.UTF_8);
    exchange.getResponseHeaders().add("Content-Type", "application/json");
    exchange.sendResponseHeaders(status, body.length);
    exchange.getResponseBody().write(body);
    exchange.close();
  }
}
