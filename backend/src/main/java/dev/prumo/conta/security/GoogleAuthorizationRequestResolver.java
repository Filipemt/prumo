package dev.prumo.conta.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;

/**
 * Só o caminho do Google inicia login. Os demais seguem para a autorização, que responde como a
 * qualquer rota de /api, em vez do 500 do resolvedor padrão para um provedor desconhecido.
 */
public class GoogleAuthorizationRequestResolver implements OAuth2AuthorizationRequestResolver {

  private final RequestMatcher google =
      PathPatternRequestMatcher.withDefaults().matcher("/api/auth/login/google");
  private final OAuth2AuthorizationRequestResolver delegate;

  public GoogleAuthorizationRequestResolver(ClientRegistrationRepository registrations) {
    this.delegate = new DefaultOAuth2AuthorizationRequestResolver(registrations, "/api/auth/login");
  }

  @Override
  public OAuth2AuthorizationRequest resolve(HttpServletRequest request) {
    return google.matches(request) ? delegate.resolve(request) : null;
  }

  @Override
  public OAuth2AuthorizationRequest resolve(HttpServletRequest request, String registrationId) {
    return delegate.resolve(request, registrationId);
  }
}
