package dev.prumo.comum;

import java.time.ZoneId;
import java.util.Set;

/**
 * O fuso de quem faz o pedido, onde o dia dela vira. O aparelho o diz no cabeçalho {@value
 * #CABECALHO}, com o id IANA (por exemplo {@code America/New_York}).
 *
 * <p>O cabeçalho vem de fora: só vale um id de região conhecido, de tamanho limitado. Ausente,
 * vazio ou inválido, vale São Paulo, sem recusar o pedido.
 */
public record FusoDoPedido(ZoneId zona) {

  public static final String CABECALHO = "X-Fuso";

  /** O conjunto de regiões já recusaria texto maior; o limite poupa calcular o hash dele. */
  private static final int TAMANHO_MAXIMO = 64;

  private static final Set<String> REGIOES = Set.copyOf(ZoneId.getAvailableZoneIds());

  public static FusoDoPedido ler(String cabecalho) {
    boolean valido =
        cabecalho != null && cabecalho.length() <= TAMANHO_MAXIMO && REGIOES.contains(cabecalho);
    return new FusoDoPedido(valido ? ZoneId.of(cabecalho) : Calendario.FUSO);
  }
}
