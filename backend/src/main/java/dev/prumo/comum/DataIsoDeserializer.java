package dev.prumo.comum;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.regex.Pattern;
import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.deser.std.StdDeserializer;

/**
 * Só o texto AAAA-MM-DD. O padrão do Jackson também aceitaria número de dias, lista e data com
 * hora, que caem em outro dia conforme o fuso, e leria "" como data ausente.
 */
public class DataIsoDeserializer extends StdDeserializer<LocalDate> {

  private static final Pattern FORMATO = Pattern.compile("\\d{4}-\\d{2}-\\d{2}");

  public DataIsoDeserializer() {
    super(LocalDate.class);
  }

  @Override
  public LocalDate deserialize(JsonParser parser, DeserializationContext context) {
    if (parser.hasToken(JsonToken.VALUE_STRING) && FORMATO.matcher(parser.getString()).matches()) {
      try {
        return LocalDate.parse(parser.getString());
      } catch (DateTimeParseException diaQueNaoExiste) {
        // Cai na mesma recusa do formato errado.
      }
    }
    return context.reportInputMismatch(LocalDate.class, "Data fora do formato AAAA-MM-DD");
  }
}
