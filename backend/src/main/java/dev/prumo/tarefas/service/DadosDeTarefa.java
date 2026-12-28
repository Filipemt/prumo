package dev.prumo.tarefas.service;

import dev.prumo.comum.CamposInvalidosException;
import dev.prumo.tarefas.model.TipoTarefa;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

/** Título e prazo conferidos e prontos para gravar. */
record DadosDeTarefa(String titulo, LocalDate prazo) {

  private static final int TITULO_MAXIMO = 200;

  static DadosDeTarefa conferir(TipoTarefa tipo, String titulo, LocalDate prazo, LocalDate hoje) {
    Map<String, String> erros = new LinkedHashMap<>();
    String limpo = titulo == null ? "" : titulo.strip();
    // `strip` mantém o espaço inquebrável, que também não é um título.
    if (limpo.codePoints().allMatch(Character::isSpaceChar)) {
      erros.put("titulo", "Informe o título.");
    } else if (limpo.codePointCount(0, limpo.length()) > TITULO_MAXIMO) {
      erros.put("titulo", "Use até " + TITULO_MAXIMO + " caracteres.");
    } else if (limpo.indexOf('\0') >= 0) {
      // O PostgreSQL não guarda o caractere nulo em texto.
      erros.put("titulo", "O título tem caracteres inválidos.");
    }
    if (prazo != null && tipo == TipoTarefa.DIARIA) {
      erros.put("prazo", "Tarefa diária não tem prazo.");
    } else if (prazo != null && prazo.isBefore(hoje)) {
      erros.put("prazo", "O prazo não pode ser anterior a hoje.");
    }
    if (!erros.isEmpty()) {
      throw new CamposInvalidosException(erros);
    }
    return new DadosDeTarefa(limpo, prazo);
  }
}
