package dev.prumo.conta.service;

import dev.prumo.conta.model.ConexaoGoogleAgenda;
import dev.prumo.conta.repository.ConexaoGoogleAgendaRepository;
import dev.prumo.conta.service.UsoDaAgendaException.Motivo;
import java.time.Clock;
import java.time.Duration;
import java.util.function.Function;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;

/** O único caminho até o token da agenda, para quem for chamar a API do Google. */
@Service
public class AcessoGoogleAgenda {

  private static final Logger LOG = LoggerFactory.getLogger(AcessoGoogleAgenda.class);

  private static final Duration FOLGA = Duration.ofMinutes(1);

  private final ConexaoGoogleAgendaRepository conexoes;
  private final GoogleAgendaOAuth oauth;
  private final CofreDeTokens cofre;
  private final TokensDaAgenda tokens;
  private final Clock clock;

  AcessoGoogleAgenda(
      ConexaoGoogleAgendaRepository conexoes,
      GoogleAgendaOAuth oauth,
      CofreDeTokens cofre,
      TokensDaAgenda tokens,
      Clock clock) {
    this.conexoes = conexoes;
    this.oauth = oauth;
    this.cofre = cofre;
    this.tokens = tokens;
    this.clock = clock;
  }

  /**
   * Executa uma chamada à agenda do usuário com um token válido. Se a chamada receber 401 (lançado
   * como {@link HttpClientErrorException.Unauthorized}), renova e repete uma vez.
   *
   * @throws UsoDaAgendaException sem conexão, com o acesso perdido ou com o Google fora do ar
   */
  public <T> T comAcesso(long usuarioId, Function<String, T> chamada) {
    Atual atual = atual(usuarioId);
    if (atual.tokens().expiraEm().isBefore(clock.instant().plus(FOLGA))) {
      atual = renovar(usuarioId, atual);
    }
    try {
      return chamada.apply(atual.tokens().accessToken());
    } catch (HttpClientErrorException.Unauthorized e) {
      Atual renovado = renovar(usuarioId, atual(usuarioId));
      try {
        return chamada.apply(renovado.tokens().accessToken());
      } catch (HttpClientErrorException.Unauthorized recusadoDeNovo) {
        LOG.warn("Google recusou o acesso à agenda já renovado (usuário {})", usuarioId);
        throw perderAcesso(usuarioId, renovado.conexao());
      }
    }
  }

  private Atual atual(long usuarioId) {
    if (!oauth.disponivel() || !cofre.disponivel()) {
      throw new UsoDaAgendaException(Motivo.GOOGLE_INDISPONIVEL);
    }
    ConexaoGoogleAgenda conexao =
        conexoes.buscar(usuarioId).orElseThrow(() -> new UsoDaAgendaException(Motivo.DESCONECTADA));
    return tokens
        .abrir(usuarioId, conexao)
        .map(abertos -> new Atual(conexao, abertos))
        .orElseThrow(() -> {
          // Sem token de renovação o acesso já foi dado como perdido, e isso já foi registrado.
          if (conexao.refreshToken() != null) {
            LOG.warn("Tokens da agenda ilegíveis (usuário {})", usuarioId);
          }
          return new UsoDaAgendaException(Motivo.RECONECTAR);
        });
  }

  private Atual renovar(long usuarioId, Atual atual) {
    TokensDoGoogle novos =
        oauth.renovar(atual.tokens()).orElseThrow(() -> perderAcesso(usuarioId, atual.conexao()));
    ConexaoGoogleAgenda gravada = tokens.fechar(usuarioId, novos);
    conexoes.renovar(usuarioId, atual.conexao().refreshToken(), gravada);
    return new Atual(gravada, novos);
  }

  private UsoDaAgendaException perderAcesso(long usuarioId, ConexaoGoogleAgenda conexao) {
    conexoes.perderAcesso(usuarioId, conexao.refreshToken());
    LOG.info("Agenda marcada para reconexão (usuário {})", usuarioId);
    return new UsoDaAgendaException(Motivo.RECONECTAR);
  }

  private record Atual(ConexaoGoogleAgenda conexao, TokensDoGoogle tokens) {}
}
