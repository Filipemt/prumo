package dev.prumo.conta;

import dev.prumo.conta.AgendaSimulada.Consentimento;
import dev.prumo.conta.AgendaSimulada.Renovacao;
import java.util.List;

/** Abre a base da conexão para os testes da área agenda, com tudo ainda simulado. */
public abstract class AgendaConectada extends TesteDeAgenda {

  protected TestBrowser navegador() {
    return browser;
  }

  protected TestBrowser navegadorDeOutraConta() {
    return entrar("outra@example.com");
  }

  protected TestBrowser navegadorSemLogin() {
    return new TestBrowser(port);
  }

  protected void conectarAgenda() {
    conectar(browser, Consentimento.completo(DONA));
  }

  /** Os tokens que o Google simulado já entregou, do mais antigo ao mais novo. */
  protected List<String> tokensEmitidos() {
    return google.emitidos;
  }

  /** Passa da validade do acesso, que o Google simulado então recusa renovar. */
  protected void revogarAcesso() {
    relogio.acertar("2026-12-22T16:00:00Z");
    google.renovacao = Renovacao.REVOGADA;
  }

  protected String situacaoDaAgenda() {
    return situacao(browser);
  }
}
