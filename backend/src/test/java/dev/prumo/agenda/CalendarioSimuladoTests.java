package dev.prumo.agenda;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse.BodyHandlers;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class CalendarioSimuladoTests {

  @Test
  @DisplayName("O pedido atrasado de um teste não grava na agenda do seguinte")
  void pedidoAtrasadoNaoGravaNaAgendaSeguinte() throws Exception {
    var calendario = CalendarioSimulado.INSTANCIA;
    calendario.reiniciar();
    calendario.atrasoEmMillis = 500;
    var pedido =
        HttpRequest.newBuilder(URI.create(calendario.endereco() + "/calendars/primary/events"))
            .header("Authorization", "Bearer x")
            .POST(HttpRequest.BodyPublishers.ofString("{}"))
            .build();
    HttpClient.newHttpClient().sendAsync(pedido, BodyHandlers.discarding());
    Thread.sleep(200);
    calendario.reiniciar();
    Thread.sleep(800);
    assertThat(calendario.eventos).isEmpty();
  }
}
