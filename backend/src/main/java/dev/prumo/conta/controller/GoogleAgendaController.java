package dev.prumo.conta.controller;

import dev.prumo.conta.config.properties.AuthProperties;
import dev.prumo.conta.dto.SituacaoDaAgendaResponse;
import dev.prumo.conta.model.PedidoDeConexao;
import dev.prumo.conta.model.ResultadoDaConexao;
import dev.prumo.conta.security.UsuarioAutenticado;
import dev.prumo.conta.service.ConexaoGoogleAgendaService;
import jakarta.servlet.http.HttpSession;
import java.net.URI;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/conta/agenda")
class GoogleAgendaController {

  private static final Logger LOG = LoggerFactory.getLogger(GoogleAgendaController.class);

  private static final String PEDIDO = "prumo.agenda.pedido";

  private final ConexaoGoogleAgendaService conexao;
  private final AuthProperties auth;

  GoogleAgendaController(ConexaoGoogleAgendaService conexao, AuthProperties auth) {
    this.conexao = conexao;
    this.auth = auth;
  }

  @GetMapping
  SituacaoDaAgendaResponse situacao(@AuthenticationPrincipal UsuarioAutenticado usuario) {
    return new SituacaoDaAgendaResponse(conexao.situacao(usuario.id()));
  }

  @GetMapping("/conectar")
  ResponseEntity<Void> conectar(
      @AuthenticationPrincipal UsuarioAutenticado usuario, HttpSession sessao) {
    if (!conexao.disponivel()) {
      return recusar(usuario, ResultadoDaConexao.INDISPONIVEL);
    }
    PedidoDeConexao pedido = conexao.novoPedido();
    sessao.setAttribute(PEDIDO, pedido);
    return redirecionar(conexao.enderecoDeConsentimento(pedido, usuario.email()));
  }

  /** Volta do Google. Só vale com o state do pedido aberto nesta sessão, uma única vez. */
  @GetMapping("/retorno")
  ResponseEntity<Void> retorno(
      @AuthenticationPrincipal UsuarioAutenticado usuario,
      HttpSession sessao,
      @RequestParam(required = false) String state,
      @RequestParam(required = false) String code,
      @RequestParam(required = false) String error) {
    if (!(sessao.getAttribute(PEDIDO) instanceof PedidoDeConexao pedido)
        || !pedido.state().equals(state)) {
      return recusar(usuario, ResultadoDaConexao.FALHA);
    }
    sessao.removeAttribute(PEDIDO);
    if ("access_denied".equals(error)) {
      return recusar(usuario, ResultadoDaConexao.CANCELADA);
    }
    if (error != null || code == null || code.isBlank()) {
      return recusar(usuario, ResultadoDaConexao.FALHA);
    }
    return voltar(conexao.concluir(usuario.id(), usuario.email(), code, pedido));
  }

  private ResponseEntity<Void> recusar(UsuarioAutenticado usuario, ResultadoDaConexao resultado) {
    LOG.info("Conexão da agenda: {} (usuário {})", resultado, usuario.id());
    return voltar(resultado);
  }

  private ResponseEntity<Void> voltar(ResultadoDaConexao resultado) {
    return redirecionar(
        URI.create(
            auth.publicUrl() + "/agenda?conexao=" + resultado.name().toLowerCase(Locale.ROOT)));
  }

  private static ResponseEntity<Void> redirecionar(URI destino) {
    return ResponseEntity.status(HttpStatus.FOUND).location(destino).build();
  }
}
