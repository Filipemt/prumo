package dev.prumo.agenda.service;

import dev.prumo.agenda.model.Alcance;
import dev.prumo.agenda.model.DadosDoEvento;
import dev.prumo.agenda.model.Evento;
import dev.prumo.agenda.model.Repeticao;
import dev.prumo.conta.service.AcessoGoogleAgenda;
import java.util.List;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Cria, edita e exclui direto no Google; nada é guardado no Prumo. */
@Service
public class EscritaDeEventosService {

  private static final Logger LOG = LoggerFactory.getLogger(EscritaDeEventosService.class);

  /** O id entra no endereço da API do Google: nada que mude o caminho. */
  private static final Pattern ID = Pattern.compile("[A-Za-z0-9_-]{1,1024}");

  private final AcessoGoogleAgenda acesso;
  private final GoogleCalendario google;

  EscritaDeEventosService(AcessoGoogleAgenda acesso, GoogleCalendario google) {
    this.acesso = acesso;
    this.google = google;
  }

  public Evento criar(long usuarioId, DadosDoEvento dados) {
    Repeticao repeticao = dados.repeticao() == null ? Repeticao.NAO_REPETE : dados.repeticao();
    var corpo = CorpoDoEvento.de(dados).semNulos();
    repetir(corpo, repeticao);
    Evento criado = TraducaoDeEventos.traduzir(agenda(usuarioId).inserir(corpo), repeticao);
    LOG.info("Evento criado (usuário {}, id {})", usuarioId, semData(criado.id()));
    return criado;
  }

  /** {@code alcance} só importa no evento repetido. */
  public Evento editar(long usuarioId, String id, Alcance alcance, DadosDoEvento dados) {
    AgendaDoUsuario agenda = agenda(usuarioId);
    EventoDoGoogle alvo = proprio(agenda, id);
    Evento editado =
        repetido(alvo)
            ? EscritaDeSerie.de(agenda, alvo, alcance).editar(dados)
            : editarSimples(agenda, id, dados);
    LOG.info("Evento editado (usuário {}, id {})", usuarioId, semData(id));
    return editado;
  }

  private static Evento editarSimples(AgendaDoUsuario agenda, String id, DadosDoEvento dados) {
    Repeticao repeticao = dados.repeticao() == null ? Repeticao.NAO_REPETE : dados.repeticao();
    var corpo = CorpoDoEvento.de(dados);
    repetir(corpo, repeticao);
    return TraducaoDeEventos.traduzir(agenda.alterar(id, corpo), repeticao);
  }

  public void excluir(long usuarioId, String id, Alcance alcance) {
    AgendaDoUsuario agenda = agenda(usuarioId);
    EventoDoGoogle alvo = proprio(agenda, id);
    if (repetido(alvo)) {
      EscritaDeSerie.de(agenda, alvo, alcance).excluir();
    } else {
      agenda.excluir(id);
    }
    LOG.info("Evento excluído (usuário {}, id {})", usuarioId, semData(id));
  }

  private static String semData(String id) {
    int sufixo = id.indexOf('_');
    String base = sufixo < 0 ? id : id.substring(0, sufixo);
    return ID.matcher(base).matches() ? base : "desconhecido";
  }

  private AgendaDoUsuario agenda(long usuarioId) {
    return new AgendaDoUsuario(acesso, google, usuarioId);
  }

  /** O evento que o usuário pode mudar. */
  private static EventoDoGoogle proprio(AgendaDoUsuario agenda, String id) {
    if (!ID.matcher(id).matches()) {
      throw new EventoNaoEncontradoException();
    }
    EventoDoGoogle evento = agenda.buscar(id).orElseThrow(EventoNaoEncontradoException::new);
    if (TraducaoDeEventos.deOutraPessoa(evento)) {
      throw new EventoSomenteLeituraException();
    }
    return evento;
  }

  private static boolean repetido(EventoDoGoogle evento) {
    return evento.recurringEventId() != null || evento.recurrence() != null;
  }

  private static void repetir(CorpoDoEvento corpo, Repeticao repeticao) {
    List<String> regras = RegrasDaSerie.nova(repeticao);
    if (!regras.isEmpty()) {
      corpo.put("recurrence", regras);
    }
  }
}
