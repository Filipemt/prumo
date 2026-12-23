package dev.prumo;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.PrintWriter;
import java.io.StringWriter;
import java.net.URISyntaxException;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;
import java.util.spi.ToolProvider;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** Lê as dependências do bytecode com o jdeps, que vem no JDK. */
class CiclosDePacotesTests {

  private static final Pattern DEPENDENCIA =
      Pattern.compile("^\\s+(dev\\.prumo\\S*)\\s+->\\s+(dev\\.prumo\\S*)", Pattern.MULTILINE);

  @Test
  @DisplayName("CA5: nenhum pacote depende de outro que dependa dele, direta ou indiretamente")
  void semCiclosEntrePacotes() throws URISyntaxException {
    Map<String, Set<String>> dependencias = dependencias();

    // Sem isto, uma saída vazia ou em outro formato passaria como "sem ciclos".
    assertThat(dependencias.get("dev.prumo.conta.service")).contains("dev.prumo.conta.repository");
    assertThat(dependencias.keySet().stream().filter(p -> alcancaveis(dependencias, p).contains(p)))
        .as("pacotes em ciclo")
        .isEmpty();
  }

  private static Map<String, Set<String>> dependencias() throws URISyntaxException {
    Path classes =
        Path.of(PrumoApplication.class.getProtectionDomain().getCodeSource().getLocation().toURI());
    var saida = new StringWriter();
    var escritor = new PrintWriter(saida);
    int codigo =
        ToolProvider.findFirst("jdeps")
            .orElseThrow()
            .run(
                escritor,
                escritor,
                "-verbose:package",
                "-filter:package",
                "-e",
                "dev\\.prumo\\..*",
                classes.toString());
    assertThat(codigo).as(saida.toString()).isZero();

    Map<String, Set<String>> dependencias = new HashMap<>();
    DEPENDENCIA
        .matcher(saida.toString())
        .results()
        .forEach(
            r -> dependencias.computeIfAbsent(r.group(1), p -> new TreeSet<>()).add(r.group(2)));
    return dependencias;
  }

  private static Set<String> alcancaveis(Map<String, Set<String>> dependencias, String origem) {
    Set<String> vistos = new HashSet<>();
    var fila = new ArrayDeque<>(dependencias.getOrDefault(origem, Set.of()));
    while (!fila.isEmpty()) {
      String pacote = fila.pop();
      if (vistos.add(pacote)) {
        fila.addAll(dependencias.getOrDefault(pacote, Set.of()));
      }
    }
    return vistos;
  }
}
