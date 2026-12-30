package dev.prumo.conta.security;

import dev.prumo.conta.service.ContaService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/** A lista de e-mails vale em toda requisição: quem saiu dela perde a sessão que já tinha. */
public class RevokedAccessFilter extends OncePerRequestFilter {

  private static final Logger LOG = LoggerFactory.getLogger(RevokedAccessFilter.class);

  private final ContaService contas;

  public RevokedAccessFilter(ContaService contas) {
    this.contas = contas;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    Authentication atual = SecurityContextHolder.getContext().getAuthentication();
    if (atual != null
        && atual.getPrincipal() instanceof UsuarioAutenticado usuario
        && !contas.autorizado(usuario.email())) {
      HttpSession session = request.getSession(false);
      if (session != null) {
        session.invalidate();
      }
      SecurityContextHolder.clearContext();
      LOG.warn("Sessão encerrada: conta fora da lista (usuário {})", usuario.id());
    }
    chain.doFilter(request, response);
  }
}
