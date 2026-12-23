package dev.prumo.financas.service;

import dev.prumo.financas.model.Categoria;
import dev.prumo.financas.model.DadosDoLancamento;
import dev.prumo.financas.model.Lancamento;
import dev.prumo.financas.model.LancamentoComTotais;
import dev.prumo.financas.model.Pagina;
import dev.prumo.financas.model.SaldoInvestido;
import dev.prumo.financas.model.TipoLancamento;
import dev.prumo.financas.model.Totais;
import dev.prumo.financas.repository.CategoriaRepository;
import dev.prumo.financas.repository.LancamentoRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Regras dos lançamentos. O dono é sempre o da sessão, informado por quem chama. */
@Service
public class LancamentoService {

  private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
  private static final LocalDate DATA_MINIMA = LocalDate.of(1900, 1, 1);
  private static final int ULTIMO_ANO = 9999;

  private final LancamentoRepository lancamentos;
  private final CategoriaRepository categorias;
  private final Clock clock;

  LancamentoService(LancamentoRepository lancamentos, CategoriaRepository categorias, Clock clock) {
    this.lancamentos = lancamentos;
    this.categorias = categorias;
    this.clock = clock;
  }

  public List<Categoria> categorias() {
    return categorias.listar();
  }

  @Transactional
  public LancamentoComTotais criar(long dono, DadosDoLancamento informado) {
    DadosDoLancamento dados = validar(informado, hoje());
    lancamentos.travarDono(dono);
    long id = lancamentos.inserir(dono, dados);
    return new LancamentoComTotais(buscar(dono, id), conferirETotalizar(dono, dados.data()));
  }

  @Transactional
  public LancamentoComTotais editar(long dono, long id, DadosDoLancamento informado) {
    // Sem data na edição não há padrão: hoje apagaria a data que já existe.
    DadosDoLancamento dados = validar(informado, null);
    lancamentos.travarDono(dono);
    buscar(dono, id);
    lancamentos.atualizar(dono, id, dados);
    return new LancamentoComTotais(buscar(dono, id), conferirETotalizar(dono, dados.data()));
  }

  @Transactional
  public Totais excluir(long dono, long id) {
    lancamentos.travarDono(dono);
    Lancamento excluido = buscar(dono, id);
    lancamentos.excluir(dono, id);
    return conferirETotalizar(dono, excluido.data());
  }

  public Lancamento buscar(long dono, long id) {
    return lancamentos.buscar(dono, id).orElseThrow(LancamentoNaoEncontradoException::new);
  }

  public Pagina<Lancamento> listar(long dono, YearMonth mes, int pagina, int tamanho) {
    if (mes.getYear() < DATA_MINIMA.getYear() || mes.getYear() > ULTIMO_ANO) {
      throw new CamposInvalidosException(Map.of("mes", "Valor inválido."));
    }
    return new Pagina<>(
        lancamentos.listar(dono, mes, tamanho, (long) pagina * tamanho),
        pagina,
        tamanho,
        lancamentos.contar(dono, mes));
  }

  /**
   * Fecha toda escrita, ainda dentro da transação. É o único ponto que recusa o saldo investido
   * negativo, em qualquer data: a exceção desfaz a operação.
   */
  private Totais conferirETotalizar(long dono, LocalDate dataDoLancamento) {
    SaldoInvestido.primeiroDiaNegativo(lancamentos.somarInvestidoPorDia(dono))
        .ifPresent(dia -> {
          throw new SaldoInvestidoNegativoException(dia);
        });
    YearMonth mes = YearMonth.from(dataDoLancamento);
    return Totais.de(mes, lancamentos.somar(dono, mes));
  }

  private LocalDate hoje() {
    return LocalDate.now(clock.withZone(FUSO));
  }

  /**
   * Devolve os dados prontos para gravar: data preenchida e descrição sem espaços nas pontas.
   *
   * @param dataSeAusente o que vale quando o pedido não traz data; {@code null} a torna obrigatória
   */
  private DadosDoLancamento validar(DadosDoLancamento dados, LocalDate dataSeAusente) {
    LocalDate data = dados.data() == null ? dataSeAusente : dados.data();
    Map<String, String> erros = new LinkedHashMap<>();
    if (data == null) {
      erros.put("data", "Informe a data.");
    } else if (data.isAfter(hoje())) {
      erros.put("data", "A data não pode ser futura.");
    } else if (data.isBefore(DATA_MINIMA)) {
      erros.put("data", "Informe uma data a partir de " + DATA_MINIMA + ".");
    }
    String erroDeCategoria = erroDeCategoria(dados.tipo(), dados.categoriaId());
    if (erroDeCategoria != null) {
      erros.put("categoriaId", erroDeCategoria);
    }
    if (!erros.isEmpty()) {
      throw new CamposInvalidosException(erros);
    }
    String descricao = dados.descricao() == null ? "" : dados.descricao().strip();
    return new DadosDoLancamento(dados.tipo(), dados.valor(), dados.categoriaId(), descricao, data);
  }

  private String erroDeCategoria(TipoLancamento tipo, Long categoriaId) {
    if (tipo != TipoLancamento.GASTO) {
      return categoriaId == null ? null : "Só gasto tem categoria.";
    }
    if (categoriaId == null) {
      return "Escolha a categoria do gasto.";
    }
    return categorias.existe(categoriaId) ? null : "Categoria não encontrada.";
  }
}
