package dev.prumo.agenda;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;
import tools.jackson.databind.json.JsonMapper;

/**
 * As rotas de leitura da API do Google Agenda usadas pelo Prumo: {@code events.list} e {@code
 * events.get} do calendário principal. Repetidos são informados já expandidos: o mestre com a regra
 * e cada ocorrência à parte.
 */
final class CalendarioSimulado {

  static final CalendarioSimulado INSTANCIA = new CalendarioSimulado();

  private static final String EVENTOS = "/calendar/v3/calendars/primary/events";
  private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

  private final JsonMapper json = JsonMapper.builder().build();
  private final String base;

  /** Ocorrências e eventos avulsos, na ordem em que o teste os cadastrou. */
  final List<Map<String, Object>> eventos = new CopyOnWriteArrayList<>();

  final List<Map<String, Object>> mestres = new CopyOnWriteArrayList<>();

  /** Os pedidos recebidos: caminho e parâmetros já decodificados. */
  final List<Pedido> pedidos = new CopyOnWriteArrayList<>();

  volatile int tamanhoDaPagina;
  volatile int falha;
  volatile int recusas;
  volatile long atrasoEmMillis;
  volatile boolean ignorarPeriodo;
  volatile boolean omitirMestresDaLista;

  record Pedido(String caminho, Map<String, String> parametros, String token) {}

  private CalendarioSimulado() {
    try {
      HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
      server.createContext(EVENTOS, this::atender);
      server.setExecutor(
          Executors.newCachedThreadPool(tarefa -> {
            Thread thread = new Thread(tarefa);
            thread.setDaemon(true);
            return thread;
          }));
      server.start();
      base = "http://127.0.0.1:" + server.getAddress().getPort() + "/calendar/v3";
    } catch (IOException e) {
      throw new IllegalStateException(e);
    }
  }

  String endereco() {
    return base;
  }

  void reiniciar() {
    eventos.clear();
    mestres.clear();
    pedidos.clear();
    tamanhoDaPagina = 1000;
    falha = 0;
    recusas = 0;
    atrasoEmMillis = 0;
    ignorarPeriodo = false;
    omitirMestresDaLista = false;
  }

  private void atender(HttpExchange exchange) throws IOException {
    String caminho = exchange.getRequestURI().getPath();
    Map<String, String> parametros = parametros(exchange.getRequestURI().getRawQuery());
    String autorizacao = exchange.getRequestHeaders().getFirst("Authorization");
    pedidos.add(new Pedido(caminho, parametros, autorizacao.replace("Bearer ", "")));
    esperar();
    if (recusas > 0) {
      recusas--;
      responder(exchange, 401, Map.of("error", Map.of("code", 401)));
    } else if (falha != 0) {
      responder(exchange, falha, Map.of("error", Map.of("code", falha, "message", "segredo")));
    } else if (caminho.equals(EVENTOS)) {
      responder(exchange, 200, pagina(parametros));
    } else {
      buscar(exchange, caminho.substring(EVENTOS.length() + 1));
    }
  }

  private void buscar(HttpExchange exchange, String id) throws IOException {
    var mestre = mestres.stream().filter(m -> id.equals(m.get("id"))).findFirst();
    if (mestre.isPresent()) {
      responder(exchange, 200, mestre.get());
    } else {
      responder(exchange, 404, Map.of("error", Map.of("code", 404)));
    }
  }

  /** {@code timeMin} limita o fim e {@code timeMax} o início, os dois sem incluir o limite. */
  private Map<String, Object> pagina(Map<String, String> parametros) {
    OffsetDateTime de = OffsetDateTime.parse(parametros.get("timeMin"));
    OffsetDateTime ate = OffsetDateTime.parse(parametros.get("timeMax"));
    List<Map<String, Object>> noPeriodo =
        eventos.stream()
            .filter(e ->
                ignorarPeriodo
                    || instante(e, "end").isAfter(de) && instante(e, "start").isBefore(ate))
            .toList();
    List<Map<String, Object>> itens = new ArrayList<>(noPeriodo);
    if (!"true".equals(parametros.get("singleEvents"))) {
      itens.removeIf(e -> e.containsKey("recurringEventId"));
      var series = noPeriodo.stream().map(e -> e.get("recurringEventId")).toList();
      mestres.stream()
          .filter(m -> !omitirMestresDaLista && series.contains(m.get("id")))
          .forEach(itens::add);
    }
    int inicio = Integer.parseInt(parametros.getOrDefault("pageToken", "p/0+").split("[/+]")[1]);
    int fim = Math.min(inicio + tamanhoDaPagina, itens.size());
    Map<String, Object> pagina = new LinkedHashMap<>();
    pagina.put("kind", "calendar#events");
    pagina.put("items", itens.subList(inicio, fim));
    if (fim < itens.size()) {
      // Com caracteres que precisam ser codificados na volta.
      pagina.put("nextPageToken", "p/" + fim + "+=");
    }
    return pagina;
  }

  @SuppressWarnings("unchecked")
  private static OffsetDateTime instante(Map<String, Object> evento, String ponta) {
    var valor = (Map<String, String>) evento.get(ponta);
    return valor.containsKey("date")
        ? LocalDate.parse(valor.get("date")).atStartOfDay(FUSO).toOffsetDateTime()
        : OffsetDateTime.parse(valor.get("dateTime"));
  }

  private static Map<String, String> parametros(String query) {
    if (query == null) {
      return Map.of();
    }
    return Arrays.stream(query.split("&"))
        .map(par -> par.split("=", 2))
        .collect(
            Collectors.toMap(
                par -> par[0], par -> URLDecoder.decode(par[1], StandardCharsets.UTF_8)));
  }

  private void esperar() {
    try {
      Thread.sleep(atrasoEmMillis);
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
    }
  }

  private void responder(HttpExchange exchange, int status, Object corpo) throws IOException {
    byte[] bytes = json.writeValueAsBytes(corpo);
    exchange.getResponseHeaders().add("Content-Type", "application/json; charset=UTF-8");
    exchange.sendResponseHeaders(status, bytes.length);
    exchange.getResponseBody().write(bytes);
    exchange.close();
  }
}
