package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.LinhasDoLog;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class LogsDeOperacoesTests extends TesteDeSessao {

  @Test
  @DisplayName("Cada pedido das fichas e da semana tem um resultado, sem os textos")
  void fichasESemana(CapturedOutput saida) {
    int inicio = saida.getAll().length();
    long id = criar("Ficha sigilosa", exercicio("Exercicio sigiloso"));
    ler(dona, FICHAS);
    ler(dona, FICHAS + "/" + id);
    editar(dona, id, ficha("Outra sigilosa", "Nota sigilosa", exercicio("Exercicio sigiloso")));
    ler(dona, EXERCICIOS + "?trecho=sigiloso");
    escolher(dona, "TERCA", id);
    ler(dona, SEMANA);
    descansar(dona, "TERCA");
    excluir(dona, id);

    String comId = " ms, id " + id + ")";
    assertThat(LinhasDoLog.resultados(saida, inicio))
        .containsExactly(
            "INFO Ficha criada com sucesso (201, N" + comId,
            "INFO Fichas consultadas com sucesso (200, N ms)",
            "INFO Ficha consultada com sucesso (200, N ms)",
            "INFO Ficha editada com sucesso (200, N" + comId,
            "INFO Sugestões de exercícios consultadas com sucesso (200, N ms)",
            "INFO Ficha do dia escolhida com sucesso (200, N ms)",
            "INFO Semana consultada com sucesso (200, N ms)",
            "INFO Dia marcado como descanso com sucesso (200, N ms)",
            "INFO Ficha excluída com sucesso (204, N" + comId);
  }

  @Test
  @DisplayName("Cada pedido do treino tem um resultado, sem carga nem nome")
  void treino(CapturedOutput saida) {
    long ficha = criar("Ficha sigilosa", exercicio("Exercicio sigiloso"));
    long exercicio = exercicioId(ficha, 1);
    int inicio = saida.getAll().length();
    long sessao = iniciado(ficha);
    marcado(sessao, 1, true, "73.25");
    concluido(sessao);
    ler(dona, HOJE);
    ultimaCarga(exercicio);
    ler(dona, "/api/treino/historico");
    ler(dona, EXERCICIOS + "/" + exercicio + "/cargas");
    long outra = iniciado(ficha);
    descartar(dona, outra);

    String comId = " ms, id " + sessao + ")";
    assertThat(LinhasDoLog.resultados(saida, inicio))
        .containsExactly(
            "INFO Treino iniciado com sucesso (201, N" + comId,
            "INFO Exercício do treino marcado com sucesso (200, N" + comId,
            "INFO Treino concluído com sucesso (200, N" + comId,
            "INFO Treino de hoje consultado com sucesso (200, N ms)",
            "INFO Última carga consultada com sucesso (200, N ms)",
            "INFO Histórico de treinos consultado com sucesso (200, N ms)",
            "INFO Evolução de carga consultada com sucesso (200, N ms)",
            "INFO Treino iniciado com sucesso (201, N ms, id " + outra + ")",
            "INFO Treino descartado com sucesso (204, N ms, id " + outra + ")");
  }
}
