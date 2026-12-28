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
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * As rotas da API do Google Agenda usadas pelo Prumo no calendário principal: {@code events.list},
 * {@code get}, {@code instances}, {@code insert}, {@code patch} e {@code delete}. Repetidos são
 * informados já expandidos: o mestre com a regra e cada ocorrência à parte; a escrita não expande.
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

  /** Os pedidos recebidos: caminho e parâmetros já decodificados, e o corpo da escrita. */
  final List<Pedido> pedidos = new CopyOnWriteArrayList<>();

  /** Muda a cada reinício: separa os pedidos de um teste dos do seguinte. */
  private volatile int rodada;

  volatile int tamanhoDaPagina;
  volatile int falha;
  volatile int recusas;
  volatile long atrasoEmMillis;
  volatile boolean ignorarPeriodo;
  volatile boolean omitirMestresDaLista;

  /** Faz falhar só o pedido deste método, com este status. */
  volatile String metodoQueFalha;

  volatile int statusDaFalha;

  /** Faz falhar os pedidos que o teste escolher. */
  volatile Predicate<Pedido> quebra;

  /** O que quebra é gravado antes: o Google fez, e a resposta se perdeu. */
  volatile boolean gravaAntesDeQuebrar;

  /** Com atraso, o Google grava na hora e só a resposta demora. */
  volatile long atrasoDaRespostaAoCriar;

  record Pedido(
      String metodo,
      String caminho,
      Map<String, String> parametros,
      Map<String, Object> corpo,
      String token) {}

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
    rodada++;
    eventos.clear();
    mestres.clear();
    pedidos.clear();
    tamanhoDaPagina = 1000;
    falha = 0;
    recusas = 0;
    atrasoEmMillis = 0;
    ignorarPeriodo = false;
    omitirMestresDaLista = false;
    metodoQueFalha = null;
    statusDaFalha = 0;
    quebra = null;
    gravaAntesDeQuebrar = false;
    atrasoDaRespostaAoCriar = 0;
  }

  /** Os pedidos que mudam a agenda. */
  List<Pedido> escritas() {
    return pedidos.stream().filter(p -> !"GET".equals(p.metodo())).toList();
  }

  private void atender(HttpExchange exchange) throws IOException {
    String caminho = exchange.getRequestURI().getPath();
    Map<String, String> parametros = parametros(exchange.getRequestURI().getRawQuery());
    String autorizacao = exchange.getRequestHeaders().getFirst("Authorization");
    String metodo = exchange.getRequestMethod();
    byte[] recebido = exchange.getRequestBody().readAllBytes();
    Map<String, Object> corpo =
        recebido.length == 0 ? null : json.readValue(recebido, new TypeReference<>() {});
    var pedido = new Pedido(metodo, caminho, parametros, corpo, autorizacao.replace("Bearer ", ""));
    int rodadaDoPedido = rodada;
    pedidos.add(pedido);
    esperar(atrasoEmMillis);
    // O Prumo já desistiu e o teste acabou: gravar agora sujaria a agenda do seguinte.
    if (rodadaDoPedido != rodada) {
      exchange.close();
      return;
    }
    if (quebra != null && quebra.test(pedido)) {
      if (gravaAntesDeQuebrar) {
        gravar(metodo, caminho, corpo);
      }
      recusar(exchange, 500);
      return;
    }
    if (recusas > 0) {
      recusas--;
      responder(exchange, 401, Map.of("error", Map.of("code", 401)));
    } else if (falha != 0) {
      recusar(exchange, falha);
    } else if (metodo.equals(metodoQueFalha)) {
      recusar(exchange, statusDaFalha);
    } else if (caminho.equals(EVENTOS)) {
      if (metodo.equals("POST")) {
        inserir(exchange, corpo);
      } else {
        responder(exchange, 200, pagina(parametros));
      }
    } else if (caminho.endsWith("/instances")) {
      String serie = caminho.substring(EVENTOS.length() + 1, caminho.lastIndexOf('/'));
      responder(exchange, 200, paginar(ocorrencias(serie, parametros), parametros));
    } else {
      um(exchange, metodo, caminho.substring(EVENTOS.length() + 1), corpo);
    }
  }

  private void inserir(HttpExchange exchange, Map<String, Object> corpo) throws IOException {
    var evento = criado(corpo);
    esperar(atrasoDaRespostaAoCriar);
    responder(exchange, 200, evento);
  }

  private Map<String, Object> criado(Map<String, Object> corpo) {
    Map<String, Object> evento = new LinkedHashMap<>();
    evento.put("id", "novo" + pedidos.stream().filter(p -> "POST".equals(p.metodo())).count());
    evento.put("status", "confirmed");
    evento.put("organizer", Map.of("email", "dona@example.com", "self", true));
    mesclar(evento, corpo);
    (evento.containsKey("recurrence") ? mestres : eventos).add(evento);
    return evento;
  }

  private void gravar(String metodo, String caminho, Map<String, Object> corpo) {
    if (metodo.equals("POST")) {
      criado(corpo);
      return;
    }
    var alvo = achar(caminho.substring(EVENTOS.length() + 1));
    if (metodo.equals("PATCH")) {
      mesclar(alvo, corpo);
    } else {
      alvo.put("status", "cancelled");
    }
  }

  /**
   * As ocorrências cadastradas. A série criada durante o teste só ganha a primeira, que é a que o
   * Prumo procura.
   */
  private List<Map<String, Object>> ocorrencias(String serie, Map<String, String> parametros) {
    if (eventos.stream().noneMatch(e -> serie.equals(e.get("recurringEventId")))) {
      var mestre = achar(serie);
      Map<String, Object> primeira = new LinkedHashMap<>(mestre);
      primeira.remove("recurrence");
      primeira.put("id", serie + "_0");
      primeira.put("recurringEventId", serie);
      primeira.put("originalStartTime", mestre.get("start"));
      eventos.add(primeira);
    }
    OffsetDateTime ate =
        parametros.containsKey("timeMax")
            ? OffsetDateTime.parse(parametros.get("timeMax"))
            : OffsetDateTime.MAX;
    boolean comExcluidas = "true".equals(parametros.get("showDeleted"));
    return eventos.stream()
        .filter(e -> serie.equals(e.get("recurringEventId")))
        .filter(e -> comExcluidas || !"cancelled".equals(e.get("status")))
        .filter(e -> instante(e, "originalStartTime").isBefore(ate))
        .toList();
  }

  private void um(HttpExchange exchange, String metodo, String id, Map<String, Object> corpo)
      throws IOException {
    var achado = achar(id);
    if (achado == null) {
      recusar(exchange, 404);
    } else if (metodo.equals("GET")) {
      responder(exchange, 200, achado);
    } else if ("cancelled".equals(achado.get("status"))) {
      recusar(exchange, 410);
    } else if (metodo.equals("PATCH")) {
      mesclar(achado, corpo);
      responder(exchange, 200, achado);
    } else {
      achado.put("status", "cancelled");
      exchange.sendResponseHeaders(204, -1);
      exchange.close();
    }
  }

  Map<String, Object> achar(String id) {
    return Stream.concat(mestres.stream(), eventos.stream())
        .filter(e -> id.equals(e.get("id")))
        .findFirst()
        .orElse(null);
  }

  /** Como o {@code patch} do Google: objetos são mesclados, listas trocadas e nulo apaga. */
  @SuppressWarnings("unchecked")
  private static void mesclar(Map<String, Object> alvo, Map<String, Object> mudanca) {
    mudanca.forEach((campo, valor) -> {
      if (valor == null) {
        alvo.remove(campo);
      } else if (valor instanceof Map<?, ?> objeto) {
        Map<String, Object> junto =
            alvo.get(campo) instanceof Map<?, ?> antes
                ? new LinkedHashMap<>((Map<String, Object>) antes)
                : new LinkedHashMap<>();
        mesclar(junto, (Map<String, Object>) objeto);
        alvo.put(campo, junto);
      } else {
        alvo.put(campo, valor);
      }
    });
  }

  private void recusar(HttpExchange exchange, int status) throws IOException {
    responder(exchange, status, Map.of("error", Map.of("code", status, "message", "segredo")));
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
    return paginar(itens, parametros);
  }

  private Map<String, Object> paginar(
      List<Map<String, Object>> itens, Map<String, String> parametros) {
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

  private void esperar(long millis) {
    try {
      Thread.sleep(millis);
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
