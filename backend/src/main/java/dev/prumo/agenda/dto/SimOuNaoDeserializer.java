package dev.prumo.agenda.dto;

import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.deser.std.StdDeserializer;

/**
 * Só {@code true} ou {@code false}. A recusa padrão do Jackson repete o texto recebido, e em DEBUG
 * o Spring o escreveria no log.
 */
class SimOuNaoDeserializer extends StdDeserializer<Boolean> {

  SimOuNaoDeserializer() {
    super(Boolean.class);
  }

  @Override
  public Boolean deserialize(JsonParser parser, DeserializationContext context) {
    if (parser.hasToken(JsonToken.VALUE_TRUE) || parser.hasToken(JsonToken.VALUE_FALSE)) {
      return parser.getBooleanValue();
    }
    return context.reportInputMismatch(Boolean.class, "Esperava true ou false");
  }
}
