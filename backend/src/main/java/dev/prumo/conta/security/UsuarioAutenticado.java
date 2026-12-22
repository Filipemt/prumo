package dev.prumo.conta.security;

import dev.prumo.conta.model.Usuario;
import java.io.Serial;
import java.io.Serializable;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.core.user.OAuth2User;

/**
 * O único dado de identidade que vai para a sessão gravada no banco. Substitui o principal do
 * Google, que carrega o ID token.
 */
public record UsuarioAutenticado(long id, String nome, String email)
    implements OAuth2User, Serializable {

  @Serial private static final long serialVersionUID = 1L;

  public static UsuarioAutenticado de(Usuario usuario) {
    return new UsuarioAutenticado(usuario.id(), usuario.nome(), usuario.email());
  }

  @Override
  public String getName() {
    return Long.toString(id);
  }

  @Override
  public Map<String, Object> getAttributes() {
    return Map.of();
  }

  @Override
  public Collection<? extends GrantedAuthority> getAuthorities() {
    return List.of();
  }
}
