package dev.prumo.conta.service;

import dev.prumo.conta.config.properties.AuthProperties;
import dev.prumo.conta.config.properties.CredencialTeste;
import dev.prumo.conta.model.Cadastro;
import dev.prumo.conta.model.Usuario;
import dev.prumo.conta.repository.UsuarioRepository;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

/** Quem pode entrar no Prumo. */
@Service
public class ContaService {

  private static final Logger LOG = LoggerFactory.getLogger(ContaService.class);

  private static final int TAMANHO_DO_NOME = 200;

  private final UsuarioRepository usuarios;
  private final Set<String> autorizados;

  ContaService(
      UsuarioRepository usuarios, AuthProperties auth, ObjectProvider<CredencialTeste> teste) {
    this.usuarios = usuarios;
    Set<String> emails = new HashSet<>(auth.allowedEmailSet());
    teste.ifAvailable(credencial -> emails.add(credencial.email()));
    this.autorizados = Set.copyOf(emails);
  }

  public boolean autorizado(String email) {
    return email != null && autorizados.contains(Usuario.normalizarEmail(email));
  }

  /**
   * Grava a conta no primeiro acesso. Vazio quando ela não pode entrar: e-mail não verificado ou
   * fora da lista.
   */
  public Optional<Usuario> registrarAcesso(String email, boolean emailVerificado, String nome) {
    if (!emailVerificado || !autorizado(email)) {
      return Optional.empty();
    }
    String endereco = Usuario.normalizarEmail(email);
    String exibido = nome == null ? endereco : nome;
    Cadastro cadastro =
        usuarios.gravarSeNovo(
            endereco, exibido.substring(0, Math.min(exibido.length(), TAMANHO_DO_NOME)));
    if (cadastro.novo()) {
      LOG.info("Conta criada (usuário {})", cadastro.usuario().id());
    }
    return Optional.of(cadastro.usuario());
  }
}
