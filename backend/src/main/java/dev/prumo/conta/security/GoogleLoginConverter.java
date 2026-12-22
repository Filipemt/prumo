package dev.prumo.conta.security;

import dev.prumo.conta.model.Usuario;
import dev.prumo.conta.service.ContaService;
import java.util.Optional;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.client.authentication.OAuth2LoginAuthenticationToken;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Component;

/** Troca o principal do Google pelo do Prumo, antes de qualquer gravação em sessão. */
@Component
public class GoogleLoginConverter {

  static final String NAO_AUTORIZADA = "conta_nao_autorizada";

  private final ContaService contas;

  public GoogleLoginConverter(ContaService contas) {
    this.contas = contas;
  }

  public OAuth2AuthenticationToken converter(OAuth2LoginAuthenticationToken google) {
    UsuarioAutenticado usuario =
        (google.getPrincipal() instanceof OidcUser conta
                ? contas.registrarAcesso(
                    conta.getEmail(),
                    Boolean.TRUE.equals(conta.getEmailVerified()),
                    conta.getFullName())
                : Optional.<Usuario>empty())
            .map(UsuarioAutenticado::de)
            .orElseThrow(() -> new OAuth2AuthenticationException(new OAuth2Error(NAO_AUTORIZADA)));
    return new OAuth2AuthenticationToken(
        usuario, usuario.getAuthorities(), google.getClientRegistration().getRegistrationId());
  }
}
