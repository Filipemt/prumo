package dev.prumo.tarefas.dto;

import dev.prumo.tarefas.model.DiaDoHistorico;
import dev.prumo.tarefas.model.PaginaDoHistorico;
import dev.prumo.tarefas.model.TarefaConcluida;
import dev.prumo.tarefas.model.TipoTarefa;
import java.time.LocalDate;
import java.util.List;

public record HistoricoResponse(List<Dia> dias, LocalDate proximo) {

  public record Dia(LocalDate dia, List<Concluida> tarefas) {

    static Dia de(DiaDoHistorico dia) {
      return new Dia(dia.dia(), dia.tarefas().stream().map(Concluida::de).toList());
    }
  }

  public record Concluida(long id, TipoTarefa tipo, String titulo) {

    static Concluida de(TarefaConcluida tarefa) {
      return new Concluida(tarefa.id(), tarefa.tipo(), tarefa.titulo());
    }
  }

  public static HistoricoResponse de(PaginaDoHistorico pagina) {
    return new HistoricoResponse(pagina.dias().stream().map(Dia::de).toList(), pagina.proximo());
  }
}
