package dev.prumo.financas.dto;

import dev.prumo.financas.model.TipoLancamento;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import tools.jackson.databind.annotation.JsonDeserialize;

/** Quanto há de verdade agora; a diferença e a data são do sistema. */
public record AjusteRequest(
    @NotNull(message = "Informe o tipo.") TipoLancamento tipo,
    @ValorDeLancamento @JsonDeserialize(using = NumeroDeserializer.class) BigDecimal valorReal) {}
