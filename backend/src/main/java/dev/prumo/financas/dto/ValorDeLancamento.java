package dev.prumo.financas.dto;

import static java.lang.annotation.ElementType.FIELD;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import dev.prumo.financas.model.Lancamento;
import jakarta.validation.Constraint;
import jakarta.validation.Payload;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import java.lang.annotation.Retention;
import java.lang.annotation.Target;

/** Dinheiro informado em um pedido: presente, com 2 casas e dentro do que cabe no banco. */
@Target(FIELD)
@Retention(RUNTIME)
@Constraint(validatedBy = {})
@NotNull(message = "Informe o valor.")
// 12 inteiros e 2 casas: o que cabe em numeric(14,2).
@Digits(integer = 12, fraction = 2, message = ValorDeLancamento.FORA_DO_LIMITE)
// Com expoente enorme a contagem de dígitos estoura o int e passa; a comparação, não.
@DecimalMax(value = Lancamento.VALOR_MAXIMO, message = ValorDeLancamento.FORA_DO_LIMITE)
@DecimalMin(value = "-" + Lancamento.VALOR_MAXIMO, message = ValorDeLancamento.FORA_DO_LIMITE)
@interface ValorDeLancamento {

  String FORA_DO_LIMITE = "Use até 12 dígitos inteiros e 2 casas decimais.";

  String message() default FORA_DO_LIMITE;

  Class<?>[] groups() default {};

  Class<? extends Payload>[] payload() default {};
}
