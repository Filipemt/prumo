package dev.prumo.comum;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import org.springframework.http.server.PathContainer;
import org.springframework.web.util.pattern.PathPattern;
import org.springframework.web.util.pattern.PathPatternParser;

final class CatalogoDeRotas {

  record Rota(String metodo, PathPattern padrao, String acao, String sucesso) {}

  private static final String LANCAMENTOS = "/api/financas/lancamentos";
  private static final String TAREFAS = "/api/tarefas";
  private static final String EVENTOS = "/api/agenda/eventos";
  private static final String FICHAS = "/api/treino/fichas";
  private static final String SEMANA = "/api/treino/semana";
  private static final String SESSOES = "/api/treino/sessoes";
  private static final String EXERCICIOS = "/api/treino/exercicios";

  private static final List<Rota> ROTAS =
      List.of(
          rota(
              "GET",
              "/api/auth/me",
              "consultar o usuário da sessão",
              "Usuário da sessão consultado"),
          rota(
              "GET",
              "/api/auth/login/google",
              "iniciar o login com Google",
              "Login com Google iniciado"),
          rota(
              "GET",
              "/api/auth/callback/{provedor}",
              "concluir o login com Google",
              "Login com Google concluído"),
          rota(
              "POST",
              "/api/auth/test-login",
              "entrar com o usuário de teste",
              "Entrada com o usuário de teste concluída"),
          rota("POST", "/api/auth/logout", "sair", "Saída concluída"),
          rota(
              "GET",
              "/api/conta/agenda",
              "consultar a conexão da agenda",
              "Conexão da agenda consultada"),
          rota(
              "GET",
              "/api/conta/agenda/conectar",
              "conectar a agenda",
              "Pedido de conexão da agenda enviado ao Google"),
          rota(
              "GET",
              "/api/conta/agenda/retorno",
              "concluir a conexão da agenda",
              "Agenda conectada"),
          rota("PUT", "/api/conta/areas", "escolher as áreas do menu", "Áreas do menu escolhidas"),
          rota(
              "GET",
              "/api/financas/resumo",
              "consultar o resumo financeiro",
              "Resumo financeiro consultado"),
          rota(
              "GET",
              "/api/financas/categorias",
              "consultar as categorias",
              "Categorias consultadas"),
          rota("POST", "/api/financas/ajustes", "ajustar o saldo", "Ajuste de saldo concluído"),
          rota("GET", LANCAMENTOS, "consultar os lançamentos", "Lançamentos consultados"),
          rota("POST", LANCAMENTOS, "criar um lançamento", "Lançamento criado"),
          rota("GET", LANCAMENTOS + "/{id}", "consultar o lançamento", "Lançamento consultado"),
          rota("PUT", LANCAMENTOS + "/{id}", "editar o lançamento", "Lançamento editado"),
          rota("DELETE", LANCAMENTOS + "/{id}", "excluir o lançamento", "Lançamento excluído"),
          rota("GET", TAREFAS, "consultar as tarefas do dia", "Tarefas do dia consultadas"),
          rota("POST", TAREFAS, "criar uma tarefa", "Tarefa criada"),
          rota("PUT", TAREFAS + "/ordem", "reordenar as tarefas", "Tarefas reordenadas"),
          rota("PUT", TAREFAS + "/{id}", "editar a tarefa", "Tarefa editada"),
          rota("DELETE", TAREFAS + "/{id}", "remover a tarefa", "Tarefa removida"),
          rota("PUT", TAREFAS + "/{id}/conclusoes/{dia}", "concluir a tarefa", "Tarefa concluída"),
          rota(
              "DELETE",
              TAREFAS + "/{id}/conclusoes/{dia}",
              "desfazer a conclusão da tarefa",
              "Conclusão da tarefa desfeita"),
          rota(
              "GET",
              TAREFAS + "/historico",
              "consultar o histórico de tarefas",
              "Histórico de tarefas consultado"),
          rota("GET", EVENTOS, "consultar os eventos", "Eventos consultados"),
          rota("POST", EVENTOS, "criar um evento", "Evento criado"),
          rota("PUT", EVENTOS + "/{id}", "editar o evento", "Evento editado"),
          rota("DELETE", EVENTOS + "/{id}", "excluir o evento", "Evento excluído"),
          rota(
              "GET", "/api/treino/hoje", "consultar o treino de hoje", "Treino de hoje consultado"),
          rota(
              "GET",
              "/api/treino/historico",
              "consultar o histórico de treinos",
              "Histórico de treinos consultado"),
          rota(
              "GET",
              EXERCICIOS,
              "consultar as sugestões de exercícios",
              "Sugestões de exercícios consultadas"),
          rota(
              "GET",
              EXERCICIOS + "/{id}/cargas",
              "consultar a evolução de carga",
              "Evolução de carga consultada"),
          rota(
              "GET",
              EXERCICIOS + "/{id}/ultima-carga",
              "consultar a última carga",
              "Última carga consultada"),
          rota("GET", FICHAS, "consultar as fichas", "Fichas consultadas"),
          rota("POST", FICHAS, "criar uma ficha", "Ficha criada"),
          rota("GET", FICHAS + "/{id}", "consultar a ficha", "Ficha consultada"),
          rota("PUT", FICHAS + "/{id}", "editar a ficha", "Ficha editada"),
          rota("DELETE", FICHAS + "/{id}", "excluir a ficha", "Ficha excluída"),
          rota("GET", SEMANA, "consultar a semana", "Semana consultada"),
          rota("PUT", SEMANA + "/{dia}", "escolher a ficha do dia", "Ficha do dia escolhida"),
          rota(
              "DELETE",
              SEMANA + "/{dia}",
              "marcar o dia como descanso",
              "Dia marcado como descanso"),
          rota("POST", SESSOES, "iniciar um treino", "Treino iniciado"),
          rota(
              "PUT",
              SESSOES + "/{id}/exercicios/{posicao}",
              "marcar o exercício do treino",
              "Exercício do treino marcado"),
          rota("POST", SESSOES + "/{id}/conclusao", "concluir o treino", "Treino concluído"),
          rota("DELETE", SESSOES + "/{id}", "descartar o treino", "Treino descartado"));

  private CatalogoDeRotas() {}

  static Optional<Rota> de(String metodo, String caminho) {
    String verbo = "HEAD".equals(metodo) ? "GET" : metodo;
    PathContainer pedido = PathContainer.parsePath(caminho);
    return ROTAS.stream()
        .filter(rota -> rota.metodo().equals(verbo) && rota.padrao().matches(pedido))
        .min(Comparator.comparing(Rota::padrao, PathPattern.SPECIFICITY_COMPARATOR));
  }

  private static Rota rota(String metodo, String padrao, String acao, String sucesso) {
    return new Rota(metodo, PathPatternParser.defaultInstance.parse(padrao), acao, sucesso);
  }
}
