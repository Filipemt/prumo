package dev.prumo.agenda;

import static dev.prumo.agenda.EventosDeExemplo.com;
import static dev.prumo.agenda.EventosDeExemplo.comHorario;
import static dev.prumo.agenda.EventosDeExemplo.diaInteiro;
import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class ConsultaDeEventosTests extends TesteDeEventos {

  @Test
  @DisplayName("CA1: recebo título, início, fim, cor, local, descrição e link do Meet")
  void campos() {
    var reuniao = comHorario("abc", "2027-01-04T12:00:00Z", "2027-01-04T13:00:00Z");
    com(reuniao, "summary", "Reunião");
    com(reuniao, "colorId", "7");
    com(reuniao, "location", "Sala 2");
    com(reuniao, "description", "Pauta fictícia");
    com(reuniao, "hangoutLink", "https://meet.example.com/abc");
    calendario.eventos.add(reuniao);

    assertThat(consultar(SEMANA))
        .containsExactly(
            ler(
                """
                {"id":"abc","titulo":"Reunião","diaInteiro":false,
                 "inicio":"2027-01-04T09:00:00-03:00","fim":"2027-01-04T10:00:00-03:00",
                 "cor":"7","local":"Sala 2","descricao":"Pauta fictícia",
                 "linkMeet":"https://meet.example.com/abc","repetido":false,
                 "repeticao":"NAO_REPETE","somenteLeitura":false}
                """));
  }

  @Test
  @DisplayName("CA1: no dia inteiro o fim é o último dia, e o que falta vem nulo ou vazio")
  void diaInteiroSemOpcionais() {
    var evento = diaInteiro("folga", "2027-01-04", "2027-01-05");
    evento.remove("summary");
    calendario.eventos.add(evento);

    assertThat(consultar(SEMANA))
        .containsExactly(
            ler(
                """
                {"id":"folga","titulo":"","diaInteiro":true,"inicio":"2027-01-04",
                 "fim":"2027-01-04","cor":null,"local":null,"descricao":null,"linkMeet":null,
                 "repetido":false,"repeticao":"NAO_REPETE","somenteLeitura":false}
                """));
  }

  @Test
  @DisplayName("CA1: consulto o calendário principal, nos dias de São Paulo, com as duas pontas")
  void limitesDoPeriodo() {
    calendario.eventos.add(
        comHorario("antes", "2027-01-02T23:00:00-03:00", "2027-01-03T00:00:00-03:00"));
    calendario.eventos.add(
        comHorario("primeiro", "2027-01-03T00:00:00-03:00", "2027-01-03T00:30:00-03:00"));
    calendario.eventos.add(comHorario("ultimo", "2027-01-10T02:30:00Z", "2027-01-10T02:45:00Z"));
    calendario.eventos.add(
        comHorario("depois", "2027-01-10T00:00:00-03:00", "2027-01-10T01:00:00-03:00"));

    assertThat(ids(consultar(SEMANA))).containsExactly("primeiro", "ultimo");
    assertThat(calendario.pedidos.getFirst().parametros())
        .containsEntry("timeMin", "2027-01-03T00:00:00-03:00")
        .containsEntry("timeMax", "2027-01-10T00:00:00-03:00")
        .containsEntry("singleEvents", "true")
        .containsEntry("timeZone", "America/Sao_Paulo");
    assertThat(calendario.pedidos.getFirst().token()).isEqualTo(tokensEmitidos().getFirst());
  }

  @ParameterizedTest
  @CsvSource({"2027-01-04", "2027-01-05", "2027-01-06"})
  @DisplayName("CA3: o evento de vários dias vem em qualquer um deles")
  void variosDias(String dia) {
    calendario.eventos.add(diaInteiro("viagem", "2027-01-04", "2027-01-07"));
    calendario.eventos.add(
        comHorario("plantao", "2027-01-04T18:00:00-03:00", "2027-01-06T08:00:00-03:00"));

    assertThat(ids(consultar(ROTA + "?inicio=" + dia + "&fim=" + dia)))
        .containsExactly("viagem", "plantao");
  }

  @Test
  @DisplayName("CA3: dia inteiro vizinho que o Google mande por fuso do calendário não entra")
  void diaInteiroForaDoPeriodo() {
    calendario.eventos.add(diaInteiro("dentro", "2027-01-03", "2027-01-04"));
    // Sem filtro no simulado, como o Google faz quando o calendário está em outro fuso.
    calendario.ignorarPeriodo = true;
    calendario.eventos.add(diaInteiro("vizinho", "2027-01-02", "2027-01-03"));

    assertThat(ids(consultar(SEMANA))).containsExactly("dentro");
  }

  @Test
  @DisplayName("Os eventos vêm em ordem de início, o dia inteiro primeiro no seu dia")
  void ordem() {
    calendario.eventos.add(
        comHorario("tarde", "2027-01-05T15:00:00-03:00", "2027-01-05T16:00:00-03:00"));
    calendario.eventos.add(comHorario("manha", "2027-01-05T12:00:00Z", "2027-01-05T13:00:00Z"));
    calendario.eventos.add(diaInteiro("feriado", "2027-01-05", "2027-01-06"));

    assertThat(ids(consultar(SEMANA))).containsExactly("feriado", "manha", "tarde");
  }

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      textBlock =
          """
          {"email":"outra@example.com"}              | true
          {"email":"outra@example.com","self":false} | true
          {"email":"dona@example.com","self":true}   | false
          """)
  @DisplayName("CA4: o evento organizado por outra pessoa vem só leitura")
  void somenteLeitura(String organizador, boolean esperado) {
    var evento = comHorario("x", "2027-01-04T09:00:00-03:00", "2027-01-04T10:00:00-03:00");
    com(evento, "organizer", ler(organizador));
    calendario.eventos.add(evento);

    assertThat(consultar(SEMANA).getFirst().get("somenteLeitura").asBoolean()).isEqualTo(esperado);
  }

  @Test
  @DisplayName("CA5: recebo os eventos de todas as páginas do Google")
  void paginas() {
    calendario.tamanhoDaPagina = 2;
    for (int dia = 3; dia <= 9; dia++) {
      calendario.eventos.add(
          comHorario(
              "e" + dia,
              "2027-01-0" + dia + "T09:00:00-03:00",
              "2027-01-0" + dia + "T10:00:00-03:00"));
    }

    assertThat(ids(consultar(SEMANA))).containsExactly("e3", "e4", "e5", "e6", "e7", "e8", "e9");
    assertThat(calendario.pedidos).hasSize(4);
  }

  @Test
  @DisplayName("CA6: a mudança feita no Google aparece na consulta seguinte")
  void semCopia() {
    var evento = comHorario("x", "2027-01-04T09:00:00-03:00", "2027-01-04T10:00:00-03:00");
    calendario.eventos.add(evento);
    assertThat(consultar(SEMANA).getFirst().get("titulo").asString()).isEqualTo("Evento x");

    com(evento, "summary", "Remarcado");
    assertThat(consultar(SEMANA).getFirst().get("titulo").asString()).isEqualTo("Remarcado");

    calendario.eventos.clear();
    assertThat(consultar(SEMANA)).isEmpty();
  }

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      textBlock =
          """
          fim=2027-01-09                      | inicio | Informe a data.
          inicio=2027-01-03                   | fim    | Informe a data.
          inicio=&fim=2027-01-09              | inicio | Valor inválido.
          inicio=2027-02-30&fim=2027-03-01    | inicio | Valor inválido.
          inicio=2027-01-03&fim=09/01/2027    | fim    | Valor inválido.
          inicio=2027-01-09&fim=2027-01-03    | fim    | O fim não pode ser antes do início.
          inicio=2027-01-01&fim=2027-02-12    | fim    | O período pode ter no máximo 42 dias.
          """)
  @DisplayName("Período ausente, inválido, invertido ou longo demais é recusado por campo")
  void periodoInvalido(String query, String campo, String mensagem) {
    var resposta = navegador().get(ROTA + "?" + query);

    assertThat(resposta.statusCode()).isEqualTo(400);
    assertThat(ler(resposta.body()).get("erros").get(campo).asString()).isEqualTo(mensagem);
    assertThat(calendario.pedidos).isEmpty();
  }

  @Test
  @DisplayName("O período de 42 dias, o da grade do mês, é aceito")
  void periodoMaximo() {
    assertThat(consultar(ROTA + "?inicio=2027-01-01&fim=2027-02-11")).isEmpty();
  }
}
