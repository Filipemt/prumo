package dev.prumo.comum;

import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.deser.std.StdDeserializer;

/**
 * Só {@code true} ou {@code false} do JSON. O padrão do Jackson também aceitaria o texto "true" e
 * números como booleano.
 */
public class BooleanoEstritoDeserializer extends StdDeserializer<Boolean> {

  public BooleanoEstritoDeserializer() {
    super(Boolean.class);
  }

  @Override
  public Boolean deserialize(JsonParser parser, DeserializationContext context) {
    if (parser.hasToken(JsonToken.VALUE_TRUE)) {
      return Boolean.TRUE;
    }
    if (parser.hasToken(JsonToken.VALUE_FALSE)) {
      return Boolean.FALSE;
    }
    return context.reportInputMismatch(Boolean.class, "Esperado true ou false");
  }
}
