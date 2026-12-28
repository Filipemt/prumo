package dev.prumo.agenda;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

/** CA2 e CA6: o pedido inválido é recusado antes de qualquer chamada ao Google. */
class ValidacaoDeEventosTests extends TesteDeEventos {

  static Stream<Arguments> invalidos() {
    return Stream.of(
        caso("titulo", "Informe o título.", "titulo", ""),
        caso("titulo", "Informe o título.", "titulo", "   "),
        caso("titulo", "Informe o título.", "titulo", null),
        caso("titulo", "Use no máximo 1024 caracteres.", "titulo", "a".repeat(1025)),
        caso("local", "Use no máximo 1024 caracteres.", "local", "a".repeat(1025)),
        caso("descricao", "Use no máximo 8192 caracteres.", "descricao", "a".repeat(8193)),
        caso("diaInteiro", "Informe se é o dia inteiro.", "diaInteiro", null),
        caso("inicio", "Informe o início.", "inicio", null),
        caso("fim", "Informe o fim.", "fim", null),
        caso("inicio", "Valor inválido.", "inicio", "2027-01-04"),
        caso("inicio", "Valor inválido.", "inicio", "2027-02-30T09:00"),
        caso("fim", "Valor inválido.", "fim", "2027-01-04T10:00:00-03:00"),
        caso("inicio", "Valor inválido.", "diaInteiro", true, "fim", "2027-01-04"),
        caso("fim", "O fim não pode ser antes do início.", "fim", "2027-01-04T08:59"),
        caso(
            "fim",
            "O fim não pode ser antes do início.",
            "diaInteiro",
            true,
            "inicio",
            "2027-01-04",
            "fim",
            "2027-01-03"),
        caso("cor", "Valor inválido.", "cor", "0"),
        caso("cor", "Valor inválido.", "cor", "12"),
        caso("cor", "Valor inválido.", "cor", ""),
        caso("repeticao", "Valor inválido.", "repeticao", "PERSONALIZADA"),
        caso("repeticao", "Valor inválido.", "repeticao", "QUINZENAL"));
  }

  private static Arguments caso(String campo, String mensagem, Object... troca) {
    return Arguments.of(campo, mensagem, pedido(troca));
  }

  @ParameterizedTest(name = "{0}: {1}")
  @MethodSource("invalidos")
  @DisplayName("CA2: criar com dado inválido é recusado e nada vai ao Google")
  void criacao(String campo, String mensagem, Map<String, Object> pedido) {
    var resposta = criar(pedido);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(ler(resposta.body()).get("erros").get(campo).asString()).isEqualTo(mensagem);
    assertThat(calendario.pedidos).isEmpty();
  }

  @ParameterizedTest(name = "{0}: {1}")
  @MethodSource("invalidos")
  @DisplayName("CA2: editar com dado inválido é recusado e nada vai ao Google")
  void edicao(String campo, String mensagem, Map<String, Object> pedido) {
    var resposta = editar("qualquer", pedido);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(ler(resposta.body()).get("erros").get(campo).asString()).isEqualTo(mensagem);
    assertThat(calendario.pedidos).isEmpty();
  }

  @ParameterizedTest(name = "cor {0}")
  @MethodSource("cores")
  @DisplayName("CA6: as 11 cores do Google são aceitas")
  void cor(String cor) {
    assertThat(criar(pedido("cor", cor)).statusCode()).isEqualTo(201);

    assertThat(calendario.escritas().getFirst().corpo()).containsEntry("colorId", cor);
  }

  static Stream<String> cores() {
    return Stream.iterate(1, n -> n + 1).limit(11).map(String::valueOf);
  }

  @Test
  @DisplayName("CA2: fim igual ao início não é fim anterior")
  void fimIgualAoInicio() {
    assertThat(criar(pedido("fim", "2027-01-04T09:00")).statusCode()).isEqualTo(201);
  }

  @Test
  @DisplayName("Sem o token CSRF a escrita é recusada; sem login também")
  void protecoes() {
    assertThat(navegador().send("POST", ROTA, "{}").statusCode()).isEqualTo(403);
    assertThat(navegadorSemLogin().post(ROTA, "{}").statusCode()).isEqualTo(401);
    assertThat(calendario.pedidos).isEmpty();
  }

  @Test
  @DisplayName("Sem a agenda conectada, escrever pede a conexão")
  void semConexao() {
    var resposta =
        navegadorDeOutraConta()
            .post(
                ROTA,
                "{\"titulo\":\"A\",\"diaInteiro\":true,\"inicio\":\"2027-01-04\",\"fim\":\"2027-01-04\"}");

    assertThat(resposta.statusCode()).isEqualTo(409);
    assertThat(ler(resposta.body()).get("codigo").asString()).isEqualTo("AGENDA_DESCONECTADA");
    assertThat(calendario.pedidos).isEmpty();
  }

  @ParameterizedTest
  @MethodSource("idsEstranhos")
  @DisplayName("Um id que não é de evento não vira outro caminho na API do Google")
  void idEstranho(String id) {
    assertThat(excluir(id).statusCode()).isIn(400, 404);

    assertThat(calendario.pedidos).isEmpty();
  }

  static Stream<String> idsEstranhos() {
    return Stream.of("a.b", "a%20b", "%2E%2E", "a~b");
  }
}
