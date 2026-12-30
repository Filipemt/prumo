package dev.prumo.treino.service;

import dev.prumo.comum.Requisicao;
import dev.prumo.treino.model.ExercicioDaFicha;
import dev.prumo.treino.model.ExercicioInformado;
import dev.prumo.treino.model.Ficha;
import dev.prumo.treino.repository.ExercicioRepository;
import dev.prumo.treino.repository.FichaRepository;
import dev.prumo.treino.repository.SemanaRepository;
import java.time.Clock;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

/** Regras das fichas. O dono é sempre o da sessão, informado por quem chama. */
@Service
public class FichaService {

  private final FichaRepository fichas;
  private final ExercicioRepository exercicios;
  private final SemanaRepository semana;
  private final Clock clock;

  FichaService(
      FichaRepository fichas,
      ExercicioRepository exercicios,
      SemanaRepository semana,
      Clock clock) {
    this.fichas = fichas;
    this.exercicios = exercicios;
    this.semana = semana;
    this.clock = clock;
  }

  /** Fichas e exercícios saem do mesmo retrato do banco. */
  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  public List<Ficha> listar(long dono) {
    return fichas.listar(dono);
  }

  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  public Ficha buscar(long dono, long id) {
    return fichas.buscar(dono, id).orElseThrow(FichaNaoEncontradaException::new);
  }

  @Transactional
  public Ficha criar(
      long dono, String nome, String descricao, List<ExercicioInformado> informados) {
    DadosDeFicha dados = DadosDeFicha.conferir(nome, descricao, informados);
    fichas.travarDono(dono);
    long id = fichas.inserir(dono, dados.nome(), dados.descricao());
    Requisicao.registro(id);
    gravarExercicios(dono, id, dados.exercicios());
    return buscar(dono, id);
  }

  /** Substitui a ficha inteira. */
  @Transactional
  public Ficha editar(
      long dono, long id, String nome, String descricao, List<ExercicioInformado> informados) {
    fichas.travarDono(dono);
    buscar(dono, id);
    DadosDeFicha dados = DadosDeFicha.conferir(nome, descricao, informados);
    fichas.editar(dono, id, dados.nome(), dados.descricao());
    Requisicao.registro(id);
    fichas.apagarExercicios(dono, id);
    gravarExercicios(dono, id, dados.exercicios());
    return buscar(dono, id);
  }

  /** Os dias da ficha viram descanso; ela e os exercícios continuam gravados. */
  @Transactional
  public void excluir(long dono, long id) {
    fichas.travarDono(dono);
    buscar(dono, id);
    semana.retirar(dono, id);
    fichas.remover(dono, id, clock.instant());
    Requisicao.registro(id);
  }

  private void gravarExercicios(long dono, long ficha, List<ExercicioInformado> informados) {
    int posicao = 0;
    for (ExercicioInformado e : informados) {
      long exercicio = exercicios.obterOuCriar(dono, e.nome(), TextoDeTreino.chave(e.nome()));
      fichas.inserirExercicio(
          dono,
          ficha,
          ++posicao,
          new ExercicioDaFicha(
              exercicio,
              e.nome(),
              e.series(),
              e.repeticoes(),
              e.descansoSegundos(),
              e.pesoDoCorpo()));
    }
  }
}
