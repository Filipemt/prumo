package dev.prumo.agenda;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class CriacaoDeEventosTests extends TesteDeEventos {

  private Map<String, Object> enviado() {
    assertThat(calendario.escritas()).hasSize(1);
    var escrita = calendario.escritas().getFirst();
    assertThat(escrita.metodo()).isEqualTo("POST");
    assertThat(escrita.caminho()).isEqualTo("/calendar/v3/calendars/primary/events");
    return escrita.corpo();
  }

  @Test
  @DisplayName("CA1: o evento com horário chega ao calendário principal com os mesmos dados")
  void comHorario() {
    var resposta =
        criar(
            pedido("cor", "7", "local", "Sala 2", "descricao", "Pauta", "fim", "2027-01-05T00:30"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    assertThat(enviado())
        .containsEntry("summary", "Reunião")
        .containsEntry("colorId", "7")
        .containsEntry("location", "Sala 2")
        .containsEntry("description", "Pauta")
        .containsEntry(
            "start",
            Map.of("dateTime", "2027-01-04T09:00:00-03:00", "timeZone", "America/Sao_Paulo"))
        .containsEntry(
            "end", Map.of("dateTime", "2027-01-05T00:30:00-03:00", "timeZone", "America/Sao_Paulo"))
        .doesNotContainKey("recurrence");
    var evento = ler(resposta.body());
    assertThat(evento.get("id").asString()).isEqualTo("novo1");
    assertThat(evento.get("titulo").asString()).isEqualTo("Reunião");
    assertThat(evento.get("inicio").asString()).isEqualTo("2027-01-04T09:00:00-03:00");
    assertThat(evento.get("cor").asString()).isEqualTo("7");
    assertThat(evento.get("repeticao").asString()).isEqualTo("NAO_REPETE");
    assertThat(evento.get("somenteLeitura").asBoolean()).isFalse();
  }

  @Test
  @DisplayName("CA1: no dia inteiro o fim é o último dia, e o Google recebe o dia seguinte")
  void diaInteiro() {
    var resposta = criar(pedido("diaInteiro", true, "inicio", "2027-01-31", "fim", "2027-01-31"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    assertThat(enviado())
        .containsEntry("start", Map.of("date", "2027-01-31"))
        .containsEntry("end", Map.of("date", "2027-02-01"))
        .doesNotContainKeys("colorId", "location", "description");
    assertThat(ler(resposta.body()).get("fim").asString()).isEqualTo("2027-01-31");
  }

  @ParameterizedTest
  @CsvSource({"DIARIA,DAILY", "SEMANAL,WEEKLY", "MENSAL,MONTHLY", "ANUAL,YEARLY"})
  @DisplayName("CA3: a repetição escolhida vira a regra do Google")
  void repeticao(String escolha, String frequencia) {
    var resposta = criar(pedido("repeticao", escolha));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    assertThat(enviado()).containsEntry("recurrence", List.of("RRULE:FREQ=" + frequencia));
    assertThat(ler(resposta.body()).get("repeticao").asString()).isEqualTo(escolha);
    assertThat(ler(resposta.body()).get("repetido").asBoolean()).isTrue();
  }

  @Test
  @DisplayName("CA3: não repete não envia regra")
  void semRepeticao() {
    assertThat(criar(pedido("repeticao", "NAO_REPETE")).statusCode()).isEqualTo(201);

    assertThat(enviado()).doesNotContainKey("recurrence");
  }
}
