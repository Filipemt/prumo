package dev.prumo.conta;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Function;

/** A parte do Google que dá e renova o acesso à agenda. Todos os tokens são falsos. */
final class AgendaSimulada {

  static final String ESCOPO = "https://www.googleapis.com/auth/calendar.events.owned";

  enum Renovacao {
    ACEITA,
    REVOGADA,
    FORA_DO_AR
  }

  record Consentimento(String email, boolean verificado, String escopos, boolean comRefresh) {
    static Consentimento completo(String email) {
      return new Consentimento(email, true, "openid " + ESCOPO, true);
    }
  }

  record Resposta(int status, String json) {}

  private record Pendente(Consentimento consentimento, String challenge) {}

  private final Map<String, Pendente> codigos = new ConcurrentHashMap<>();
  private final Function<Map<String, Object>, String> assinar;
  private final AtomicInteger sequencia = new AtomicInteger();

  /** Todos os tokens já entregues, para conferir que nenhum vaza. */
  final List<String> emitidos = new CopyOnWriteArrayList<>();

  final List<String> renovados = new CopyOnWriteArrayList<>();
  volatile Renovacao renovacao = Renovacao.ACEITA;
  volatile Runnable duranteARenovacao = () -> {};

  AgendaSimulada(Function<Map<String, Object>, String> assinar) {
    this.assinar = assinar;
  }

  void reiniciar() {
    codigos.clear();
    emitidos.clear();
    renovados.clear();
    renovacao = Renovacao.ACEITA;
    duranteARenovacao = () -> {};
  }

  /** O dono aceita a tela de consentimento; devolve o código que o Google mandaria no retorno. */
  String consentir(Map<String, String> pedido, Consentimento consentimento) {
    String codigo = "agenda-" + UUID.randomUUID();
    codigos.put(codigo, new Pendente(consentimento, pedido.get("code_challenge")));
    return codigo;
  }

  Optional<Resposta> responder(Map<String, String> form) {
    if ("refresh_token".equals(form.get("grant_type"))) {
      return Optional.of(renovar(form.get("refresh_token")));
    }
    String codigo = form.get("code");
    if (codigo == null || !codigo.startsWith("agenda-")) {
      return Optional.empty();
    }
    Pendente pendente = codigos.remove(codigo);
    if (pendente == null
        || !pendente.challenge().equals(FakeGoogle.sha256(form.get("code_verifier")))) {
      return Optional.of(erro(400, "invalid_grant"));
    }
    return Optional.of(trocar(pendente.consentimento()));
  }

  private Resposta trocar(Consentimento consentimento) {
    String idToken =
        assinar.apply(
            Map.of(
                "sub", "sub-" + consentimento.email(),
                "email", consentimento.email(),
                "email_verified", consentimento.verificado()));
    List<String> campos = new ArrayList<>();
    campos.add("\"access_token\":\"" + novoToken("agenda-acesso") + "\"");
    if (consentimento.comRefresh()) {
      campos.add("\"refresh_token\":\"" + novoToken("agenda-renovacao") + "\"");
    }
    campos.add("\"token_type\":\"Bearer\",\"expires_in\":3600");
    campos.add("\"scope\":\"" + consentimento.escopos() + "\"");
    campos.add("\"id_token\":\"" + idToken + "\"");
    return new Resposta(200, "{" + String.join(",", campos) + "}");
  }

  private Resposta renovar(String refreshToken) {
    renovados.add(refreshToken);
    duranteARenovacao.run();
    return switch (renovacao) {
      case REVOGADA -> erro(400, "invalid_grant");
      case FORA_DO_AR -> new Resposta(503, "indisponivel");
      case ACEITA ->
          new Resposta(
              200,
              """
              {"access_token":"%s","token_type":"Bearer","expires_in":3600,"scope":"%s"}
              """
                  .formatted(novoToken("agenda-acesso"), ESCOPO));
    };
  }

  private String novoToken(String prefixo) {
    String token = prefixo + "-" + sequencia.incrementAndGet();
    emitidos.add(token);
    return token;
  }

  private static Resposta erro(int status, String codigo) {
    return new Resposta(status, "{\"error\":\"" + codigo + "\"}");
  }
}
