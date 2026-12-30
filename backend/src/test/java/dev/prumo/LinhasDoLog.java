package dev.prumo;

import java.util.List;
import java.util.regex.Pattern;
import org.springframework.boot.test.system.CapturedOutput;

/** Lê da saída capturada só as linhas da aplicação. */
public final class LinhasDoLog {

  private static final Pattern LINHA =
      Pattern.compile(
          "^\\S+\\s+(\\w+) \\[([^\\]]*)\\] .* (?:dev|d)\\.(?:prumo|p)\\.\\S+\\s+: (.*)$");

  public record Linha(String nivel, String codigo, String mensagem) {

    /** "NÍVEL mensagem", com o tempo trocado por N. */
    public String texto() {
      return nivel + " " + mensagem.replaceAll("\\d+ ms", "N ms");
    }

    public boolean chegada() {
      return mensagem.startsWith("Recebido pedido");
    }
  }

  private LinhasDoLog() {}

  public static List<Linha> desde(CapturedOutput saida, int inicio) {
    return saida
        .getAll()
        .substring(inicio)
        .lines()
        .map(LINHA::matcher)
        .filter(matcher -> matcher.matches())
        .map(matcher -> new Linha(matcher.group(1), matcher.group(2), matcher.group(3)))
        .toList();
  }

  /** O que a aplicação disse além das chegadas e da conferência da sessão. */
  public static List<String> resultados(CapturedOutput saida, int inicio) {
    return desde(saida, inicio).stream()
        .filter(linha -> !linha.chegada() && !linha.mensagem().startsWith("Usuário da sessão"))
        .map(Linha::texto)
        .toList();
  }
}
