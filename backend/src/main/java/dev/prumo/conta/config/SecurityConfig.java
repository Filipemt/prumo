package dev.prumo.conta.config;

import dev.prumo.conta.config.properties.AuthProperties;
import dev.prumo.conta.security.GoogleAuthorizationRequestResolver;
import dev.prumo.conta.security.GoogleLoginConverter;
import dev.prumo.conta.security.LoginFailureHandler;
import dev.prumo.conta.security.LoginRateLimitFilter;
import dev.prumo.conta.security.LoginRateLimiter;
import dev.prumo.conta.security.NoAuthorizedClientRepository;
import dev.prumo.conta.security.ProblemWriter;
import dev.prumo.conta.security.RevokedAccessFilter;
import dev.prumo.conta.service.ContaService;
import dev.prumo.conta.service.LoginTesteService;
import jakarta.servlet.DispatcherType;
import java.time.Clock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.ObjectPostProcessor;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.oauth2.client.endpoint.OAuth2AccessTokenResponseClient;
import org.springframework.security.oauth2.client.endpoint.OAuth2AuthorizationCodeGrantRequest;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestRedirectFilter;
import org.springframework.security.oauth2.client.web.OAuth2LoginAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.SecurityContextHolderFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.savedrequest.NullRequestCache;

@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(AuthProperties.class)
class SecurityConfig {

  private static final Logger LOG = LoggerFactory.getLogger(SecurityConfig.class);

  private static final int MAX_IPS = 10_000;

  /** Cookie XSRF-TOKEN e cabeçalho X-XSRF-TOKEN, os padrões do Angular. */
  @Bean
  CsrfTokenRepository csrfTokenRepository() {
    CookieCsrfTokenRepository repository = CookieCsrfTokenRepository.withHttpOnlyFalse();
    repository.setCookiePath("/");
    repository.setCookieCustomizer(cookie -> cookie.secure(true).sameSite("Lax"));
    return repository;
  }

  @Bean
  SecurityFilterChain securityFilterChain(
      HttpSecurity http,
      AuthProperties auth,
      ContaService contas,
      GoogleLoginConverter googleLogin,
      ProblemWriter problems,
      CsrfTokenRepository csrfTokens,
      ObjectProvider<ClientRegistrationRepository> google,
      ObjectProvider<LoginTesteService> testUser,
      OAuth2AccessTokenResponseClient<OAuth2AuthorizationCodeGrantRequest> tokenClient)
      throws Exception {
    var limiter =
        new LoginRateLimiter(
            auth.loginLimit().max(), auth.loginLimit().window(), Clock.systemUTC(), MAX_IPS);

    http.authorizeHttpRequests(
            requests -> {
              requests.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll();
              requests.requestMatchers("/api/auth/login/google").permitAll();
              requests.requestMatchers("/api/health").permitAll();
              testUser.ifAvailable(
                  user -> requests.requestMatchers("/api/auth/test-login").permitAll());
              requests.requestMatchers("/api/**").authenticated();
              requests.anyRequest().denyAll();
            })
        .csrf(csrf -> csrf.spa().csrfTokenRepository(csrfTokens))
        // Sem guardar a rota pedida: isso é do frontend, e um 401 não deve abrir sessão.
        .requestCache(cache -> cache.requestCache(new NullRequestCache()))
        .exceptionHandling(errors ->
            errors
                .authenticationEntryPoint((request, response, e) ->
                    problems.write(
                        request, response, HttpStatus.UNAUTHORIZED, "Entre para continuar."))
                .accessDeniedHandler((request, response, e) -> {
                  LOG.warn("Requisição recusada com 403 (causa: {})", e.getClass().getSimpleName());
                  problems.write(request, response, HttpStatus.FORBIDDEN, "Requisição recusada.");
                }))
        .logout(logout ->
            logout
                .logoutUrl("/api/auth/logout")
                .logoutSuccessHandler((request, response, authentication) -> {
                  // Sem autenticação não havia o que encerrar.
                  if (authentication != null) {
                    LOG.info("Logout (usuário {})", authentication.getName());
                  }
                  response.setStatus(HttpStatus.NO_CONTENT.value());
                }))
        .addFilterAfter(new RevokedAccessFilter(contas), SecurityContextHolderFilter.class)
        .addFilterBefore(
            new LoginRateLimitFilter(limiter, problems, auth.publicUrl()),
            OAuth2AuthorizationRequestRedirectFilter.class);

    ClientRegistrationRepository registrations = google.getIfAvailable();
    if (registrations != null) {
      http.oauth2Login(login ->
          login
              .authorizationEndpoint(endpoint ->
                  endpoint.authorizationRequestResolver(
                      new GoogleAuthorizationRequestResolver(registrations)))
              .redirectionEndpoint(endpoint -> endpoint.baseUri("/api/auth/callback/*"))
              .tokenEndpoint(endpoint -> endpoint.accessTokenResponseClient(tokenClient))
              .authorizedClientRepository(new NoAuthorizedClientRepository())
              .defaultSuccessUrl(auth.publicUrl() + "/", true)
              .failureHandler(new LoginFailureHandler(auth.publicUrl()))
              .withObjectPostProcessor(
                  new ObjectPostProcessor<OAuth2LoginAuthenticationFilter>() {
                    @Override
                    public <F extends OAuth2LoginAuthenticationFilter> F postProcess(F filter) {
                      filter.setAuthenticationResultConverter(googleLogin::converter);
                      return filter;
                    }
                  }));
    }
    return http.build();
  }
}
