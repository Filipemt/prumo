package dev.prumo.conta;

import dev.prumo.conta.model.Usuario;
import dev.prumo.conta.repository.UsuarioRepository;
import java.util.HashSet;
import java.util.Set;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.client.authentication.OAuth2LoginAuthenticationToken;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;

/** Quem pode entrar no Prumo. */
@Service
class ContaService {

  static final String NAO_AUTORIZADA = "conta_nao_autorizada";
  private static final int TAMANHO_DO_NOME = 200;

  private final UsuarioRepository usuarios;
  private final Set<String> autorizados;

  ContaService(
      UsuarioRepository usuarios, AuthProperties auth, ObjectProvider<LocalTestUser> teste) {
    this.usuarios = usuarios;
    Set<String> emails = new HashSet<>(auth.allowedEmailSet());
    teste.ifAvailable(user -> emails.add(user.email()));
    this.autorizados = Set.copyOf(emails);
  }

  boolean autorizado(String email) {
    return email != null && autorizados.contains(Usuario.normalizarEmail(email));
  }

  /** Troca o principal do Google pelo do Prumo, antes de qualquer gravação em sessão. */
  OAuth2AuthenticationToken entrar(OAuth2LoginAuthenticationToken google) {
    if (!(google.getPrincipal() instanceof OidcUser conta)
        || !Boolean.TRUE.equals(conta.getEmailVerified())
        || !autorizado(conta.getEmail())) {
      throw new OAuth2AuthenticationException(new OAuth2Error(NAO_AUTORIZADA));
    }
    String email = Usuario.normalizarEmail(conta.getEmail());
    String nome = conta.getFullName() == null ? email : conta.getFullName();
    UsuarioAutenticado usuario =
        UsuarioAutenticado.de(
            usuarios.gravarSeNovo(
                email, nome.substring(0, Math.min(nome.length(), TAMANHO_DO_NOME))));
    return new OAuth2AuthenticationToken(
        usuario, usuario.getAuthorities(), google.getClientRegistration().getRegistrationId());
  }
}
