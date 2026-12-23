package dev.prumo.financas.dto;

import java.math.BigDecimal;
import tools.jackson.core.JsonParser;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.deser.std.StdDeserializer;

/** Só número JSON. O padrão do Jackson também aceitaria o número escrito como texto. */
class NumeroDeserializer extends StdDeserializer<BigDecimal> {

  NumeroDeserializer() {
    super(BigDecimal.class);
  }

  @Override
  public BigDecimal deserialize(JsonParser parser, DeserializationContext context) {
    if (parser.currentToken().isNumeric()) {
      return parser.getDecimalValue();
    }
    return context.reportInputMismatch(BigDecimal.class, "Valor que não é número");
  }
}
