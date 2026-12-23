package dev.prumo.conta.config;

import dev.prumo.conta.config.properties.CredencialTeste;
import dev.prumo.conta.service.LoginTesteService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

/**
 * Só no perfil local: lê a credencial do ambiente, sem valor padrão, e grava o usuário fictício na
 * subida.
 */
@Configuration(proxyBeanMethods = false)
@Profile("local")
class LocalTestUserConfig {

  @Bean
  CredencialTeste credencialTeste(
      @Value("${prumo.auth.test-user.email}") String email,
      @Value("${prumo.auth.test-user.password}") String senha) {
    return new CredencialTeste(email, senha);
  }

  @Bean
  ApplicationRunner usuarioDeTeste(LoginTesteService login) {
    return args -> login.registrarUsuario();
  }
}
