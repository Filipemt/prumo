package dev.prumo.treino.service;

import dev.prumo.comum.CamposInvalidosException;
import dev.prumo.treino.model.ExercicioInformado;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Textos conferidos e prontos para gravar; os números são conferidos no limite da API. */
record DadosDeFicha(String nome, String descricao, List<ExercicioInformado> exercicios) {

  static DadosDeFicha conferir(String nome, String descricao, List<ExercicioInformado> exercicios) {
    Map<String, String> erros = new LinkedHashMap<>();
    String nomeLimpo = TextoDeTreino.obrigatorio(nome, "nome", erros);
    String descricaoLimpa = TextoDeTreino.opcional(descricao, "descricao", erros);
    List<ExercicioInformado> limpos = new ArrayList<>();
    for (ExercicioInformado e : exercicios) {
      String campo = "exercicios[" + limpos.size() + "].nome";
      limpos.add(
          new ExercicioInformado(
              TextoDeTreino.obrigatorio(e.nome(), campo, erros),
              e.series(),
              e.repeticoes(),
              e.descansoSegundos(),
              e.pesoDoCorpo()));
    }
    if (!erros.isEmpty()) {
      throw new CamposInvalidosException(erros);
    }
    return new DadosDeFicha(nomeLimpo, descricaoLimpa, limpos);
  }
}
