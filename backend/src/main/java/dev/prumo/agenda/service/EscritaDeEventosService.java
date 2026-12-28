package dev.prumo.agenda.service;

import dev.prumo.agenda.model.DadosDoEvento;
import dev.prumo.agenda.model.Evento;
import dev.prumo.agenda.model.Repeticao;
import dev.prumo.conta.service.AcessoGoogleAgenda;
import java.util.List;
import org.springframework.stereotype.Service;

/** Escreve direto no Google; nada é guardado no Prumo. */
@Service
public class EscritaDeEventosService {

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
    return TraducaoDeEventos.traduzir(agenda(usuarioId).inserir(corpo), repeticao);
  }

  private AgendaDoUsuario agenda(long usuarioId) {
    return new AgendaDoUsuario(acesso, google, usuarioId);
  }

  private static void repetir(CorpoDoEvento corpo, Repeticao repeticao) {
    List<String> regras = RegrasDaSerie.nova(repeticao);
    if (!regras.isEmpty()) {
      corpo.put("recurrence", regras);
    }
  }
}
