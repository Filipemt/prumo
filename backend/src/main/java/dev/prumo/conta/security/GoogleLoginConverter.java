package dev.prumo.conta.security;

import dev.prumo.conta.service.ContaService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.client.authentication.OAuth2LoginAuthenticationToken;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Component;

/** Troca o principal do Google pelo do Prumo, antes de qualquer gravação em sessão. */
@Component
public class GoogleLoginConverter {

  private static final Logger LOG = LoggerFactory.getLogger(GoogleLoginConverter.class);

  static final String NAO_AUTORIZADA = "conta_nao_autorizada";

  private final ContaService contas;

  GoogleLoginConverter(ContaService contas) {
    this.contas = contas;
  }

  public OAuth2AuthenticationToken converter(OAuth2LoginAuthenticationToken google) {
    if (!(google.getPrincipal() instanceof OidcUser conta)) {
      throw recusa();
    }
    UsuarioAutenticado usuario =
        contas
            .registrarAcesso(
                conta.getEmail(),
                Boolean.TRUE.equals(conta.getEmailVerified()),
                conta.getFullName())
            .map(UsuarioAutenticado::de)
            .orElseThrow(GoogleLoginConverter::recusa);
    LOG.info("Login com Google aceito (usuário {})", usuario.id());
    return new OAuth2AuthenticationToken(
        usuario, usuario.getAuthorities(), google.getClientRegistration().getRegistrationId());
  }

  private static OAuth2AuthenticationException recusa() {
    return new OAuth2AuthenticationException(new OAuth2Error(NAO_AUTORIZADA));
  }
}
