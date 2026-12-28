package dev.prumo.conta.service;

import dev.prumo.conta.model.PedidoDeConexao;
import dev.prumo.conta.model.ResultadoDaConexao;
import dev.prumo.conta.model.SituacaoDaAgenda;
import dev.prumo.conta.repository.ConexaoGoogleAgendaRepository;
import java.net.URI;
import org.springframework.stereotype.Service;

/** Conectar o Google Agenda e informar como está a conexão. */
@Service
public class ConexaoGoogleAgendaService {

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
    return conexoes
        .buscar(usuarioId)
        .map(conexao ->
            cofre.disponivel() && tokens.abrir(usuarioId, conexao).isPresent()
                ? SituacaoDaAgenda.CONECTADA
                : SituacaoDaAgenda.RECONECTAR)
        .orElse(SituacaoDaAgenda.DESCONECTADA);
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
      return ResultadoDaConexao.INDISPONIVEL;
    }
    Autorizacao autorizacao = oauth.trocar(codigo, pedido, email);
    if (autorizacao.tokens() != null) {
      conexoes.gravar(usuarioId, tokens.fechar(usuarioId, autorizacao.tokens()));
    }
    return autorizacao.resultado();
  }
}
