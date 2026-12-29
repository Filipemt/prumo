package dev.prumo.conta.service;

import dev.prumo.conta.model.PedidoDeConexao;
import dev.prumo.conta.model.ResultadoDaConexao;
import dev.prumo.conta.model.SituacaoDaAgenda;
import dev.prumo.conta.repository.ConexaoGoogleAgendaRepository;
import java.net.URI;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Conectar o Google Agenda e informar como está a conexão. */
@Service
public class ConexaoGoogleAgendaService {

  private static final Logger LOG = LoggerFactory.getLogger(ConexaoGoogleAgendaService.class);

  private final ConexaoGoogleAgendaRepository conexoes;
  private final GoogleAgendaOAuth oauth;
  private final CofreDeTokens cofre;
  private final TokensDaAgenda tokens;

  ConexaoGoogleAgendaService(
      ConexaoGoogleAgendaRepository conexoes,
      GoogleAgendaOAuth oauth,
      CofreDeTokens cofre,
      TokensDaAgenda tokens) {
    this.conexoes = conexoes;
    this.oauth = oauth;
    this.cofre = cofre;
    this.tokens = tokens;
  }

  /** Falso sem a credencial do Google ou sem a chave dos tokens. */
  public boolean disponivel() {
    return oauth.disponivel() && cofre.disponivel();
  }

  /** Lê só o banco: uma revogação é descoberta quando a agenda é usada. */
  public SituacaoDaAgenda situacao(long usuarioId) {
    SituacaoDaAgenda situacao =
        conexoes
            .buscar(usuarioId)
            .map(conexao ->
                cofre.disponivel() && tokens.abrir(usuarioId, conexao).isPresent()
                    ? SituacaoDaAgenda.CONECTADA
                    : SituacaoDaAgenda.RECONECTAR)
            .orElse(SituacaoDaAgenda.DESCONECTADA);
    LOG.info("Consulta da conexão da agenda (usuário {}, {})", usuarioId, situacao);
    return situacao;
  }

  public PedidoDeConexao novoPedido() {
    return oauth.novoPedido();
  }

  public URI enderecoDeConsentimento(PedidoDeConexao pedido, String email) {
    return oauth.enderecoDeConsentimento(pedido, email);
  }

  /** Só grava quando o Google autorizou a agenda da própria conta; senão nada muda. */
  public ResultadoDaConexao concluir(
      long usuarioId, String email, String codigo, PedidoDeConexao pedido) {
    if (!disponivel()) {
      LOG.info("Conexão da agenda: {} (usuário {})", ResultadoDaConexao.INDISPONIVEL, usuarioId);
      return ResultadoDaConexao.INDISPONIVEL;
    }
    Autorizacao autorizacao = oauth.trocar(codigo, pedido, email);
    if (autorizacao.tokens() != null) {
      conexoes.gravar(usuarioId, tokens.fechar(usuarioId, autorizacao.tokens()));
    }
    LOG.info("Conexão da agenda: {} (usuário {})", autorizacao.resultado(), usuarioId);
    return autorizacao.resultado();
  }
}
