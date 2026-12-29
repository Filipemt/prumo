package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.stream.Collectors;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class LogsDeOperacoesTests extends TesteDeSessao {

  private long usuario() {
    return jdbc.sql("select id from usuario").query(Long.class).single();
  }

  @Test
  @DisplayName("Cada consulta e escrita das fichas e da semana é registrada uma vez, sem os textos")
  void fichasESemana(CapturedOutput saida) {
    long u = usuario();
    long id = criar("Ficha sigilosa", exercicio("Exercicio sigiloso"));
    ler(dona, FICHAS);
    ler(dona, FICHAS + "/" + id);
    editar(dona, id, ficha("Outra sigilosa", "Nota sigilosa", exercicio("Exercicio sigiloso")));
    ler(dona, EXERCICIOS + "?trecho=sigiloso");
    escolher(dona, "TERCA", id);
    ler(dona, SEMANA);
    descansar(dona, "TERCA");
    excluir(dona, id);

    String registro = "(usuário " + u + ", id " + id + ")";
    assertThat(saida)
        .containsOnlyOnce("Ficha criada " + registro)
        .containsOnlyOnce("Consulta de fichas (usuário " + u + ", itens 1)")
        .containsOnlyOnce("Consulta de ficha " + registro)
        .containsOnlyOnce("Ficha editada " + registro)
        .containsOnlyOnce("Consulta de sugestões de exercícios (usuário " + u + ", itens 1)")
        .containsOnlyOnce("Ficha escolhida para o dia (usuário " + u + ", id " + id + ")")
        .containsOnlyOnce("Consulta da semana (usuário " + u + ", itens 1)")
        .containsOnlyOnce("Dia marcado como descanso (usuário " + u + ")")
        .containsOnlyOnce("Ficha excluída " + registro)
        .doesNotContain("igilos");
  }

  @Test
  @DisplayName("Cada consulta e escrita do treino é registrada uma vez, sem carga nem nome")
  void treino(CapturedOutput saida) {
    long u = usuario();
    long ficha = criar("Ficha sigilosa", exercicio("Exercicio sigiloso"));
    long exercicio = exercicioId(ficha, 1);
    long sessao = iniciado(ficha);
    marcado(sessao, 1, true, "73.25");
    concluido(sessao);
    ler(dona, HOJE);
    ultimaCarga(exercicio);
    ler(dona, "/api/treino/historico");
    ler(dona, EXERCICIOS + "/" + exercicio + "/cargas");
    long outra = iniciado(ficha);
    descartar(dona, outra);

    String registro = "(usuário " + u + ", id " + sessao + ")";
    String doExercicio = "(usuário " + u + ", id " + exercicio;
    assertThat(saida)
        .containsOnlyOnce("Treino iniciado " + registro)
        .containsOnlyOnce("Exercício do treino marcado " + registro)
        .containsOnlyOnce("Treino concluído " + registro)
        .containsOnlyOnce("Consulta do treino de hoje (usuário " + u + ", treinos 1)")
        .containsOnlyOnce("Consulta de última carga " + doExercicio + ")")
        .containsOnlyOnce("Consulta do histórico de treinos (usuário " + u + ", itens 1)")
        .containsOnlyOnce("Consulta de evolução de carga " + doExercicio + ", itens 1)")
        .containsOnlyOnce("Treino descartado (usuário " + u + ", id " + outra + ")")
        .doesNotContain("igilos");
    // Só o texto das linhas da aplicação: o tempo de subida do contêiner pode ter o mesmo número.
    String mensagens =
        saida
            .getAll()
            .lines()
            .filter(linha -> linha.matches(".* (dev|d)\\.(prumo|p)\\..* : .*"))
            .map(linha -> linha.substring(linha.indexOf(" : ") + 3))
            .collect(Collectors.joining("\n"));
    assertThat(mensagens)
        .contains("Treino concluído " + registro, "Consulta de evolução de carga ")
        .doesNotContain("73.25");
  }
}
