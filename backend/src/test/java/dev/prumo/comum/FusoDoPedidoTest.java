package dev.prumo.comum;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.ZoneId;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

class FusoDoPedidoTest {

  private static final ZoneId SAO_PAULO = ZoneId.of("America/Sao_Paulo");

  @ParameterizedTest
  @ValueSource(strings = {"America/New_York", "Asia/Tokyo", "Pacific/Auckland", "UTC"})
  @DisplayName("o id de região do aparelho vale como está")
  void idDeRegiao(String id) {
    assertThat(FusoDoPedido.ler(id).zona()).isEqualTo(ZoneId.of(id));
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(strings = {"   ", "\t"})
  @DisplayName("sem cabeçalho, ou em branco, vale São Paulo")
  void ausente(String cabecalho) {
    assertThat(FusoDoPedido.ler(cabecalho).zona()).isEqualTo(SAO_PAULO);
  }

  /** Cada valor é uma forma diferente de o ZoneId aceitar o que não é um id de região. */
  @ParameterizedTest
  @ValueSource(
      strings = {
        "Marte/Olimpo",
        "america/new_york",
        " America/New_York",
        "America/New_York\n",
        "+03:00",
        "-03:00",
        "Z",
        "UTC+3",
        "GMT-03:00",
        "UT+01:30",
        "America/",
        "../etc/passwd",
        "<script>alert(1)</script>"
      })
  @DisplayName("valor que não é id de região conhecido cai em São Paulo, sem erro")
  void invalido(String cabecalho) {
    assertThat(FusoDoPedido.ler(cabecalho).zona()).isEqualTo(SAO_PAULO);
  }

  @Test
  @DisplayName("valor maior que o limite cai em São Paulo")
  void grande() {
    assertThat(FusoDoPedido.ler("America/" + "a".repeat(10_000)).zona()).isEqualTo(SAO_PAULO);
    assertThat(FusoDoPedido.ler("America/New_York" + " ".repeat(64)).zona()).isEqualTo(SAO_PAULO);
  }
}
