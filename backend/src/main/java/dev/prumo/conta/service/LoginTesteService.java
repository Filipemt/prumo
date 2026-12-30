package dev.prumo.conta.service;

import dev.prumo.conta.config.properties.CredencialTeste;
import dev.prumo.conta.model.Cadastro;
import dev.prumo.conta.model.Usuario;
import dev.prumo.conta.repository.UsuarioRepository;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

/** Login do usuário fictício, no lugar do Google. A senha fica em memória apenas como hash. */
@Service
@Profile("local")
public class LoginTesteService {

  private static final Logger LOG = LoggerFactory.getLogger(LoginTesteService.class);

  private static final String NOME = "Usuário de Teste";

  private final UsuarioRepository usuarios;
  private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
  private final String email;
  private final String senhaHash;

  LoginTesteService(UsuarioRepository usuarios, CredencialTeste credencial) {
    this.usuarios = usuarios;
    this.email = credencial.email();
    this.senhaHash = encoder.encode(credencial.senha());
  }

  public Optional<Usuario> autenticar(String emailInformado, String senha) {
    // A senha é sempre comparada, para o tempo de resposta não revelar se o e-mail existe.
    boolean senhaCerta = encoder.matches(senha, senhaHash);
    if (!senhaCerta || !email.equals(Usuario.normalizarEmail(emailInformado))) {
      return Optional.empty();
    }
    return Optional.of(registrarUsuario());
  }

  public Usuario registrarUsuario() {
    Cadastro cadastro = usuarios.gravarSeNovo(email, NOME);
    if (cadastro.novo()) {
      LOG.info("Conta criada (usuário {})", cadastro.usuario().id());
    }
    return cadastro.usuario();
  }
}
