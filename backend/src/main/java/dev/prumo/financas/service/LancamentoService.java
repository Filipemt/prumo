package dev.prumo.financas.service;

import dev.prumo.comum.CamposInvalidosException;
import dev.prumo.comum.Requisicao;
import dev.prumo.financas.model.Categoria;
import dev.prumo.financas.model.Criacao;
import dev.prumo.financas.model.DadosDoLancamento;
import dev.prumo.financas.model.Lancamento;
import dev.prumo.financas.model.LancamentoComTotais;
import dev.prumo.financas.model.Pagina;
import dev.prumo.financas.model.SaldoInvestido;
import dev.prumo.financas.model.TipoLancamento;
import dev.prumo.financas.model.Totais;
import dev.prumo.financas.repository.CategoriaRepository;
import dev.prumo.financas.repository.LancamentoRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Regras dos lançamentos. O dono é sempre o da sessão, informado por quem chama. */
@Service
public class LancamentoService {

  private static final Logger LOG = LoggerFactory.getLogger(LancamentoService.class);

  private static final int ULTIMO_ANO = 9999;
  private static final LocalDate SEM_FIM = LocalDate.of(ULTIMO_ANO, 12, 31);

  private static final BigDecimal VALOR_MAXIMO = new BigDecimal(Lancamento.VALOR_MAXIMO);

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

  /**
   * Grava um lançamento. Com {@code chave}, repetir o pedido devolve o que já foi gravado, desde
   * que o conteúdo seja o que está gravado agora; excluído o lançamento, a chave sai com ele. A
   * trava vem antes da procura: dois pedidos simultâneos não passam juntos por ela.
   *
   * @param chave {@code null} quando o pedido não se identifica
   */
  @Transactional
  public Criacao criar(long dono, ZoneId fuso, DadosDoLancamento informado, UUID chave) {
    LocalDate hoje = Calendario.hoje(clock, fuso);
    DadosDoLancamento dados = validar(informado, hoje, hoje);
    lancamentos.travarDono(dono);
    Optional<Lancamento> gravado =
        chave == null ? Optional.empty() : lancamentos.buscarPelaChave(dono, chave);
    if (gravado.isPresent()) {
      return repetida(dono, gravado.get(), dados);
    }
    long id = lancamentos.inserir(dono, dados, chave);
    Requisicao.registro(id);
    return new Criacao(
        new LancamentoComTotais(buscar(dono, id), conferirETotalizar(dono, dados.data())), true);
  }

  private Criacao repetida(long dono, Lancamento gravado, DadosDoLancamento dados) {
    if (!gravado.temOConteudoDe(dados)) {
      throw new LancamentoJaGravadoException();
    }
    var repetido = new LancamentoComTotais(gravado, conferirETotalizar(dono, gravado.data()));
    LOG.info("Lançamento já gravado, pedido repetido");
    Requisicao.registro(gravado.id());
    return new Criacao(repetido, false);
  }

  @Transactional
  public LancamentoComTotais editar(long dono, ZoneId fuso, long id, DadosDoLancamento informado) {
    // Sem data na edição não há padrão: hoje apagaria a data que já existe.
    DadosDoLancamento dados = validar(informado, Calendario.hoje(clock, fuso), null);
    lancamentos.travarDono(dono);
    if (buscar(dono, id).tipo().ehAjuste()) {
      throw new AjusteNaoEditavelException();
    }
    lancamentos.atualizar(dono, id, dados);
    Requisicao.registro(id);
    return new LancamentoComTotais(buscar(dono, id), conferirETotalizar(dono, dados.data()));
  }

  /**
   * Grava, com a data de hoje, a diferença entre o valor real e o calculado. A trava vem antes da
   * leitura: nenhuma outra escrita do dono entra entre a conta e a gravação.
   *
   * @param tipo qual saldo está sendo informado
   */
  @Transactional
  public LancamentoComTotais ajustar(
      long dono, ZoneId fuso, TipoLancamento tipo, BigDecimal valorReal) {
    validarAjuste(tipo, valorReal);
    LocalDate hoje = Calendario.hoje(clock, fuso);
    lancamentos.travarDono(dono);
    YearMonth mes = YearMonth.from(hoje);
    Totais antes = Totais.de(mes, lancamentos.somar(dono, mes, SEM_FIM));
    BigDecimal atual = tipo == TipoLancamento.AJUSTE_SALDO ? antes.saldo() : antes.saldoInvestido();
    // A escala só é fixada aqui: o limite da API já recusou casas demais.
    BigDecimal diferenca = valorReal.setScale(2).subtract(atual);
    if (diferenca.signum() == 0) {
      LOG.info("Ajuste sem diferença, nada gravado");
      return new LancamentoComTotais(null, antes);
    }
    if (diferenca.abs().compareTo(VALOR_MAXIMO) > 0) {
      throw new CamposInvalidosException(
          Map.of("valorReal", "A diferença para o valor atual passa do limite de um lançamento."));
    }
    long id =
        lancamentos.inserir(dono, new DadosDoLancamento(tipo, diferenca, null, "", hoje), null);
    Requisicao.registro(id);
    return new LancamentoComTotais(buscar(dono, id), conferirETotalizar(dono, hoje));
  }

  @Transactional
  public Totais excluir(long dono, long id) {
    lancamentos.travarDono(dono);
    Lancamento excluido = buscar(dono, id);
    lancamentos.excluir(dono, id);
    Requisicao.registro(id);
    return conferirETotalizar(dono, excluido.data());
  }

  public Lancamento buscar(long dono, long id) {
    return lancamentos.buscar(dono, id).orElseThrow(LancamentoNaoEncontradoException::new);
  }

  public Pagina<Lancamento> listar(long dono, YearMonth mes, int pagina, int tamanho) {
    Calendario.conferirMinimo(mes);
    if (mes.getYear() > ULTIMO_ANO) {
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
    return Totais.de(mes, lancamentos.somar(dono, mes, SEM_FIM));
  }

  private void validarAjuste(TipoLancamento tipo, BigDecimal valorReal) {
    if (!tipo.ehAjuste()) {
      throw new CamposInvalidosException(Map.of("tipo", "Valor inválido."));
    }
    if (tipo == TipoLancamento.AJUSTE_INVESTIDO && valorReal.signum() < 0) {
      throw new CamposInvalidosException(
          Map.of("valorReal", "O saldo investido não pode ser negativo."));
    }
  }

  /**
   * Devolve os dados prontos para gravar: data preenchida e descrição sem espaços nas pontas.
   *
   * @param hoje o dia de quem pede: a data não passa dele
   * @param dataSeAusente o que vale quando o pedido não traz data; {@code null} a torna obrigatória
   */
  private DadosDoLancamento validar(
      DadosDoLancamento dados, LocalDate hoje, LocalDate dataSeAusente) {
    LocalDate data = dados.data() == null ? dataSeAusente : dados.data();
    Map<String, String> erros = new LinkedHashMap<>();
    // Ajuste só nasce de um valor real informado.
    if (dados.tipo().ehAjuste()) {
      erros.put("tipo", "Valor inválido.");
    }
    if (data == null) {
      erros.put("data", "Informe a data.");
    } else if (data.isAfter(hoje)) {
      erros.put("data", "A data não pode ser futura.");
    } else if (data.isBefore(Calendario.DATA_MINIMA)) {
      erros.put("data", "Informe uma data a partir de " + Calendario.DATA_MINIMA + ".");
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
