package dev.prumo.agenda;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.agenda.config.EnderecoDaAgenda;
import dev.prumo.conta.AgendaConectada;
import java.net.URI;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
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

  JsonNode ler(String texto) {
    return json.readTree(texto);
  }

  static List<String> ids(List<JsonNode> eventos) {
    return eventos.stream().map(e -> e.get("id").asString()).toList();
  }
}
