package dev.prumo.treino;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import tools.jackson.databind.JsonNode;

abstract class TesteDeHistorico extends TesteDeSessao {

  static final String HISTORICO = "/api/treino/historico";

  static String cargas(long exercicio) {
    return EXERCICIOS + "/" + exercicio + "/cargas";
  }

  /** Cada treino como "dia ficha duração [exercício carga]", com "-" no que não há. */
  static List<String> treinos(JsonNode pagina) {
    List<String> treinos = new ArrayList<>();
    pagina
        .get("treinos")
        .forEach(t -> {
          JsonNode duracao = t.get("duracaoSegundos");
          treinos.add(
              "%s %s %s [%s]"
                  .formatted(
                      t.get("dia").asString(),
                      t.get("fichaNome").asString(),
                      duracao.isNull() ? "-" : duracao.asLong() + "s",
                      t.get("exercicios")
                          .valueStream()
                          .map(e -> e.get("nome").asString() + " " + simples(e.get("carga")))
                          .collect(Collectors.joining(", "))));
        });
    return treinos;
  }

  /** O campo de cada item, em todas as páginas, na ordem em que chegam. */
  List<Long> percorrer(String caminho, String lista, String campo, int tamanho) {
    List<Long> vistos = new ArrayList<>();
    String cursor = "";
    for (int paginas = 0; paginas < 50; paginas++) {
      JsonNode pagina = ler(dona, caminho + "?tamanho=" + tamanho + cursor);
      pagina.get(lista).forEach(item -> vistos.add(item.get(campo).asLong()));
      if (pagina.get("proximo").isNull()) {
        return vistos;
      }
      cursor = "&antes=" + pagina.get("proximo").asLong();
    }
    throw new AssertionError("A paginação não termina: " + vistos);
  }
}
