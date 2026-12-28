package dev.prumo.conta.config;

import com.nimbusds.jose.jwk.source.JWKSourceBuilder;
import com.nimbusds.jose.proc.SecurityContext;
import com.nimbusds.jose.util.DefaultResourceRetriever;
import dev.prumo.conta.config.properties.AuthProperties;
import java.net.MalformedURLException;
import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Conditional;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.http.converter.FormHttpMessageConverter;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.oauth2.client.endpoint.OAuth2AccessTokenResponseClient;
import org.springframework.security.oauth2.client.endpoint.OAuth2AuthorizationCodeGrantRequest;
import org.springframework.security.oauth2.client.endpoint.OAuth2RefreshTokenGrantRequest;
import org.springframework.security.oauth2.client.endpoint.RestClientAuthorizationCodeTokenResponseClient;
import org.springframework.security.oauth2.client.endpoint.RestClientRefreshTokenTokenResponseClient;
import org.springframework.security.oauth2.client.http.OAuth2ErrorResponseErrorHandler;
import org.springframework.security.oauth2.client.oidc.authentication.OidcIdTokenDecoderFactory;
import org.springframework.security.oauth2.client.oidc.authentication.OidcIdTokenValidator;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.converter.ClaimTypeConverter;
import org.springframework.security.oauth2.core.http.converter.OAuth2AccessTokenResponseHttpMessageConverter;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtDecoderFactory;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.web.client.RestClient;

/** Cliente OIDC do Google. As chamadas externas (token e chaves) têm timeout. */
@Configuration(proxyBeanMethods = false)
class GoogleLoginConfig {

  private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(5);
  private static final Duration READ_TIMEOUT = Duration.ofSeconds(10);

  @Bean
  @Conditional(GoogleCredentialPresent.class)
  ClientRegistrationRepository googleRegistrations(AuthProperties auth) {
    return new InMemoryClientRegistrationRepository(
        CommonOAuth2Provider.GOOGLE
            .getBuilder("google")
            .clientId(auth.google().clientId())
            .clientSecret(auth.google().clientSecret())
            .redirectUri(auth.publicUrl() + "/api/auth/callback/google")
            .scope("openid", "email", "profile")
            // O ID token já traz e-mail e nome; sem chamada ao userinfo.
            .userInfoUri(null)
            .build());
  }

  @Bean
  OAuth2AccessTokenResponseClient<OAuth2AuthorizationCodeGrantRequest> googleTokenClient() {
    var client = new RestClientAuthorizationCodeTokenResponseClient();
    client.setRestClient(clienteDeToken());
    client.setParametersCustomizer(ParametrosOcultos::ocultar);
    return client;
  }

  @Bean
  OAuth2AccessTokenResponseClient<OAuth2RefreshTokenGrantRequest> googleRefreshTokenClient() {
    var client = new RestClientRefreshTokenTokenResponseClient();
    client.setRestClient(clienteDeToken());
    client.setParametersCustomizer(ParametrosOcultos::ocultar);
    return client;
  }

  private static RestClient clienteDeToken() {
    JdkClientHttpRequestFactory factory =
        new JdkClientHttpRequestFactory(
            HttpClient.newBuilder().connectTimeout(CONNECT_TIMEOUT).build());
    factory.setReadTimeout(READ_TIMEOUT);
    return RestClient.builder()
        .requestFactory(factory)
        .configureMessageConverters(converters ->
            converters
                .addCustomConverter(new FormHttpMessageConverter())
                .addCustomConverter(new OAuth2AccessTokenResponseHttpMessageConverter()))
        .defaultStatusHandler(new OAuth2ErrorResponseErrorHandler())
        .build();
  }

  @Bean
  JwtDecoderFactory<ClientRegistration> idTokenDecoderFactory() {
    Map<String, JwtDecoder> decoders = new ConcurrentHashMap<>();
    return registration ->
        decoders.computeIfAbsent(
            registration.getRegistrationId(), id -> idTokenDecoder(registration));
  }

  private static JwtDecoder idTokenDecoder(ClientRegistration registration) {
    var retriever =
        new DefaultResourceRetriever(
            (int) CONNECT_TIMEOUT.toMillis(), (int) READ_TIMEOUT.toMillis());
    try {
      NimbusJwtDecoder decoder =
          NimbusJwtDecoder.withJwkSource(
                  JWKSourceBuilder.<SecurityContext>create(
                          URI.create(registration.getProviderDetails().getJwkSetUri()).toURL(),
                          retriever)
                      .build())
              .build();
      decoder.setJwtValidator(
          JwtValidators.createDefaultWithValidators(new OidcIdTokenValidator(registration)));
      decoder.setClaimSetConverter(
          new ClaimTypeConverter(OidcIdTokenDecoderFactory.createDefaultClaimTypeConverters()));
      return token -> decodificar(decoder, token);
    } catch (MalformedURLException e) {
      throw new IllegalStateException("Endereço das chaves do provedor inválido.", e);
    }
  }

  /**
   * Um ID token assinado mas com claim malformada (emissor sem https://, por exemplo) estoura fora
   * do tratamento do decoder. Vira recusa de login, e não erro 500.
   */
  private static Jwt decodificar(JwtDecoder decoder, String token) {
    try {
      return decoder.decode(token);
    } catch (JwtException e) {
      throw e;
    } catch (RuntimeException e) {
      throw new BadJwtException("ID token inválido.", e);
    }
  }
}
