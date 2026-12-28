package dev.prumo.agenda.dto;

import dev.prumo.agenda.model.DadosDoEvento;
import dev.prumo.agenda.model.Horario;
import dev.prumo.agenda.model.Repeticao;
import dev.prumo.comum.Calendario;
import dev.prumo.comum.CamposInvalidosException;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.Map;
import java.util.function.Function;
import tools.jackson.databind.annotation.JsonDeserialize;

/**
 * No dia inteiro, {@code inicio} e {@code fim} são datas e {@code fim} é o último dia; com horário,
 * são data e hora de São Paulo, sem fuso.
 */
public record EventoRequest(
    @NotBlank(message = "Informe o título.")
        @Size(max = 1024, message = "Use no máximo {max} caracteres.")
        String titulo,
    @NotNull(message = "Informe se é o dia inteiro.")
        @JsonDeserialize(using = SimOuNaoDeserializer.class)
        Boolean diaInteiro,
    @NotNull(message = "Informe o início.") String inicio,
    @NotNull(message = "Informe o fim.") String fim,
    @Pattern(regexp = "[1-9]|1[01]", message = INVALIDO) String cor,
    @Size(max = 1024, message = "Use no máximo {max} caracteres.") String local,
    @Size(max = 8192, message = "Use no máximo {max} caracteres.") String descricao,
    @Pattern(regexp = "NAO_REPETE|DIARIA|SEMANAL|MENSAL|ANUAL", message = INVALIDO)
        String repeticao) {

  private static final String INVALIDO = "Valor inválido.";
  private static final String DATA = "\\d{4}-\\d{2}-\\d{2}";
  private static final String DATA_E_HORA = DATA + "T\\d{2}:\\d{2}(:\\d{2})?";

  public DadosDoEvento dados() {
    return new DadosDoEvento(
        titulo,
        horario(),
        cor,
        local,
        descricao,
        repeticao == null ? null : Repeticao.valueOf(repeticao));
  }

  private Horario horario() {
    if (diaInteiro) {
      LocalDate primeiro = ler("inicio", inicio, DATA, LocalDate::parse);
      LocalDate ultimo = ler("fim", fim, DATA, LocalDate::parse);
      exigirOrdem(ultimo.isBefore(primeiro));
      return new Horario.DiaInteiro(primeiro, ultimo, primeiro.atStartOfDay(Calendario.FUSO));
    }
    LocalDateTime comeco = ler("inicio", inicio, DATA_E_HORA, LocalDateTime::parse);
    LocalDateTime termino = ler("fim", fim, DATA_E_HORA, LocalDateTime::parse);
    exigirOrdem(termino.isBefore(comeco));
    return new Horario.ComHora(comeco.atZone(Calendario.FUSO), termino.atZone(Calendario.FUSO));
  }

  private static <T> T ler(String campo, String valor, String formato, Function<String, T> leitor) {
    if (valor.matches(formato)) {
      try {
        return leitor.apply(valor);
      } catch (DateTimeParseException diaQueNaoExiste) {
        // Cai na mesma recusa do formato errado.
      }
    }
    throw new CamposInvalidosException(Map.of(campo, INVALIDO));
  }

  private static void exigirOrdem(boolean invertido) {
    if (invertido) {
      throw new CamposInvalidosException(Map.of("fim", "O fim não pode ser antes do início."));
    }
  }

  /** Em DEBUG o Spring escreve no log o corpo do pedido, e a agenda não vai para o log. */
  @Override
  public String toString() {
    return "EventoRequest[omitido]";
  }
}
