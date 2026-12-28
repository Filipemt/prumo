package dev.prumo.agenda;

import static dev.prumo.agenda.EventosDeExemplo.com;
import static dev.prumo.agenda.EventosDeExemplo.mestre;
import static dev.prumo.agenda.EventosDeExemplo.ocorrencia;
import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

/**
 * A tabela de "este e os seguintes": primeira ou do meio, movida ou não, o que o dono muda, com ou
 * sem excluída depois. Horários como "dias depois do lugar da escolhida / hora".
 */
class MatrizDosSeguintesTests extends TesteDeEventos {

  private final Map<String, Object> serie = mestre("s", "RRULE:FREQ=WEEKLY");

  @BeforeEach
  void serieSemanal() {
    com(serie, "start", Map.of("dateTime", "2027-01-04T09:00:00-03:00"));
    com(serie, "end", Map.of("dateTime", "2027-01-04T10:00:00-03:00"));
    calendario.mestres.add(serie);
    for (String dia : List.of("2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25")) {
      calendario.eventos.add(ocorrencia("s", dia));
    }
  }

  /** atual da escolhida | enviado | começo esperado da série | nova repetição */
  private static final String[] TABELA = {
    "0/9  | 0/9  | 0/9  |", // não movida: só o título
    "0/9  | 0/11 | 0/11 |", // outra hora
    "0/9  | 1/9  | 1/9  |", // outro dia
    "0/9  | 0/9  | 0/9  | DIARIA",
    "2/9  | 2/9  | 0/9  |", // movida de dia: mantém
    "2/9  | 0/9  | 0/9  |", // devolve ao lugar
    "2/9  | 2/11 | 0/11 |", // só a hora
    "2/9  | 1/9  | 1/9  |", // só o dia
    "2/9  | 2/9  | 0/9  | DIARIA",
    "0/15 | 0/15 | 0/9  |", // movida de hora: mantém
    "0/15 | 0/9  | 0/9  |", // devolve ao lugar
    "0/15 | 0/11 | 0/11 |", // só a hora
    "0/15 | 1/15 | 1/9  |", // só o dia
    "0/15 | 0/15 | 0/9  | DIARIA"
  };

  static Stream<Arguments> casos() {
    return Stream.of("2027-01-04", "2027-01-11")
        .flatMap(lugar ->
            Stream.of(false, true)
                .flatMap(excluida ->
                    Stream.of(TABELA).map(linha -> Arguments.of(lugar, excluida, linha))));
  }

  private static LocalDateTime em(LocalDate lugar, String texto) {
    String[] partes = texto.strip().split("/");
    return lugar.plusDays(Long.parseLong(partes[0])).atTime(Integer.parseInt(partes[1]), 0);
  }

  private static Map<String, Object> pedidoEm(LocalDateTime inicio, Object repeticao) {
    return pedido(
        "titulo",
        "Outro",
        "inicio",
        inicio.toString(),
        "fim",
        inicio.plusHours(1).toString(),
        "repeticao",
        repeticao);
  }

  private static String comeco(Map<String, Object> evento) {
    return String.valueOf(((Map<?, ?>) evento.get("start")).get("dateTime")).substring(0, 16);
  }

  @ParameterizedTest(name = "{0} excluída={1} {2}")
  @MethodSource("casos")
  @DisplayName("CA4: a escolhida fica no enviado, a série só muda no que o dono mudou")
  void caso(String lugarDaSerie, boolean comExcluida, String linha) {
    String[] colunas = (linha + " ").split("\\|");
    LocalDate lugar = LocalDate.parse(lugarDaSerie);
    LocalDateTime atual = em(lugar, colunas[0]);
    LocalDateTime enviado = em(lugar, colunas[1]);
    LocalDateTime esperado = em(lugar, colunas[2]);
    String repeticao = colunas[3].isBlank() ? null : colunas[3].strip();
    String id = "s_" + lugarDaSerie;
    if (!atual.equals(lugar.atTime(9, 0))) {
      assertThat(editar(id + "?alcance=SOMENTE_ESTE", pedidoEm(atual, null)).statusCode())
          .isEqualTo(200);
    }
    if (comExcluida) {
      var depois = "s_" + lugar.plusDays(14);
      assertThat(excluir(depois + "?alcance=SOMENTE_ESTE").statusCode()).isEqualTo(204);
    }
    calendario.pedidos.clear();

    var resposta = editar(id + "?alcance=ESTE_E_SEGUINTES", pedidoEm(enviado, repeticao));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(ler(resposta.body()).get("inicio").asString()).startsWith(enviado.toString());
    var primeiraIntacta =
        lugarDaSerie.equals("2027-01-04")
            && repeticao == null
            && atual.equals(lugar.atTime(9, 0))
            && enviado.equals(atual);
    if (primeiraIntacta) {
      // A série inteira é alterada no lugar, sem mexer em horário nem em regra.
      assertThat(calendario.escritas())
          .singleElement()
          .satisfies(escrita ->
              assertThat(escrita.corpo()).doesNotContainKeys("start", "end", "recurrence"));
      return;
    }
    var insercao = calendario.escritas().getFirst();
    assertThat(insercao.metodo()).isEqualTo("POST");
    assertThat(comeco(insercao.corpo())).isEqualTo(esperado.toString());

    var ajuste = calendario.achar(insercao.corpo().get("id") + "_0");
    if (esperado.equals(enviado)) {
      assertThat(ajuste).isNull();
    } else {
      assertThat(comeco(ajuste)).isEqualTo(enviado.toString());
    }

    List<String> regras = new ArrayList<>();
    regras.add("RRULE:FREQ=" + (repeticao == null ? "WEEKLY" : "DAILY"));
    if (comExcluida) {
      // Mesma semana com a regra semanal; mesma data quando a frequência muda.
      long dias = repeticao == null ? esperado.toLocalDate().toEpochDay() - lugar.toEpochDay() : 0;
      regras.add(
          "EXDATE;TZID=America/Sao_Paulo:"
              + DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss")
                  .format(lugar.plusDays(14 + dias).atTime(esperado.toLocalTime())));
    }
    assertThat(insercao.corpo()).containsEntry("recurrence", regras);
  }
}
