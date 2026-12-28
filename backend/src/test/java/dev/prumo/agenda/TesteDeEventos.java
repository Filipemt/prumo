package dev.prumo.agenda;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.agenda.config.EnderecoDaAgenda;
import dev.prumo.conta.AgendaConectada;
import java.net.URI;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Agenda conectada e a API do Google Agenda simulada. */
@Import(TesteDeEventos.Endereco.class)
abstract class TesteDeEventos extends AgendaConectada {

  static final String ROTA = "/api/agenda/eventos";

  /** A semana de 3 a 9 de janeiro de 2027. */
  static final String SEMANA = ROTA + "?inicio=2027-01-03&fim=2027-01-09";

  final CalendarioSimulado calendario = CalendarioSimulado.INSTANCIA;

  private final JsonMapper json = JsonMapper.builder().build();

  @TestConfiguration(proxyBeanMethods = false)
  static class Endereco {
    @Bean
    @Primary
    EnderecoDaAgenda agendaSimulada() {
      return new EnderecoDaAgenda(
          URI.create(CalendarioSimulado.INSTANCIA.endereco()),
          Duration.ofSeconds(2),
          Duration.ofMillis(800));
    }
  }

  @BeforeEach
  void agendaNova() {
    calendario.reiniciar();
    conectarAgenda();
  }

  List<JsonNode> consultar(String rota) {
    HttpResponse<String> resposta = navegador().get(rota);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    return json.readTree(resposta.body()).get("eventos").valueStream().toList();
  }

  HttpResponse<String> criar(Map<String, Object> pedido) {
    return escrever("POST", ROTA, pedido);
  }

  HttpResponse<String> editar(String idEAlcance, Map<String, Object> pedido) {
    return escrever("PUT", ROTA + "/" + idEAlcance, pedido);
  }

  HttpResponse<String> excluir(String idEAlcance) {
    return escrever("DELETE", ROTA + "/" + idEAlcance, null);
  }

  /** Como o frontend: cabeçalho X-XSRF-TOKEN copiado do cookie. */
  private HttpResponse<String> escrever(String metodo, String rota, Map<String, Object> pedido) {
    var navegador = navegador();
    if (navegador.cookie("XSRF-TOKEN") == null) {
      navegador.get("/api/auth/me");
    }
    return navegador.send(
        metodo,
        rota,
        pedido == null ? null : json.writeValueAsString(pedido),
        "X-XSRF-TOKEN",
        navegador.cookie("XSRF-TOKEN"));
  }

  /** Um pedido válido, com horário; {@code campos} troca ou acrescenta, em pares. */
  static Map<String, Object> pedido(Object... campos) {
    Map<String, Object> pedido = new LinkedHashMap<>();
    pedido.put("titulo", "Reunião");
    pedido.put("diaInteiro", false);
    pedido.put("inicio", "2027-01-04T09:00");
    pedido.put("fim", "2027-01-04T10:00");
    for (int i = 0; i < campos.length; i += 2) {
      pedido.put((String) campos[i], campos[i + 1]);
    }
    return pedido;
  }

  JsonNode ler(String texto) {
    return json.readTree(texto);
  }

  static List<String> ids(List<JsonNode> eventos) {
    return eventos.stream().map(e -> e.get("id").asString()).toList();
  }
}
