package dev.prumo.financas.controller;

import dev.prumo.comum.FusoDoPedido;
import dev.prumo.financas.dto.AjusteRequest;
import dev.prumo.financas.dto.CategoriaResponse;
import dev.prumo.financas.dto.LancamentoComTotaisResponse;
import dev.prumo.financas.dto.LancamentoRequest;
import dev.prumo.financas.dto.LancamentoResponse;
import dev.prumo.financas.dto.ListagemRequest;
import dev.prumo.financas.dto.PaginaResponse;
import dev.prumo.financas.dto.ResumoRequest;
import dev.prumo.financas.dto.ResumoResponse;
import dev.prumo.financas.dto.TotaisResponse;
import dev.prumo.financas.model.Criacao;
import dev.prumo.financas.model.LancamentoComTotais;
import dev.prumo.financas.service.LancamentoService;
import dev.prumo.financas.service.ResumoService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** O dono vem sempre da sessão: o nome do usuário autenticado é o identificador dele. */
@RestController
@RequestMapping("/api/financas")
class LancamentoController {

  private final LancamentoService service;
  private final ResumoService resumos;

  LancamentoController(LancamentoService service, ResumoService resumos) {
    this.service = service;
    this.resumos = resumos;
  }

  @GetMapping("/resumo")
  ResumoResponse resumo(Principal usuario, FusoDoPedido fuso, @Valid ResumoRequest pedido) {
    return ResumoResponse.de(resumos.resumo(dono(usuario), fuso.zona(), pedido.mesPedido()));
  }

  @GetMapping("/categorias")
  List<CategoriaResponse> categorias() {
    return service.categorias().stream().map(CategoriaResponse::de).toList();
  }

  /** A chave é opcional; repetida, a resposta é 200 com o que já estava gravado. */
  @PostMapping("/lancamentos")
  ResponseEntity<LancamentoComTotaisResponse> criar(
      Principal usuario,
      FusoDoPedido fuso,
      @RequestHeader(name = ChaveDoPedido.CABECALHO, required = false) String chave,
      @Valid @RequestBody LancamentoRequest pedido) {
    Criacao criacao =
        service.criar(dono(usuario), fuso.zona(), pedido.dados(), ChaveDoPedido.ler(chave));
    HttpStatus status = criacao.novo() ? HttpStatus.CREATED : HttpStatus.OK;
    return ResponseEntity.status(status).body(LancamentoComTotaisResponse.de(criacao.resultado()));
  }

  @PostMapping("/ajustes")
  ResponseEntity<LancamentoComTotaisResponse> ajustar(
      Principal usuario, FusoDoPedido fuso, @Valid @RequestBody AjusteRequest pedido) {
    LancamentoComTotais resultado =
        service.ajustar(dono(usuario), fuso.zona(), pedido.tipo(), pedido.valorReal());
    // Sem diferença nada é criado, e a resposta não diz que foi.
    HttpStatus status = resultado.lancamento() == null ? HttpStatus.OK : HttpStatus.CREATED;
    return ResponseEntity.status(status).body(LancamentoComTotaisResponse.de(resultado));
  }

  @GetMapping("/lancamentos")
  PaginaResponse listar(Principal usuario, @Valid ListagemRequest pedido) {
    return PaginaResponse.de(
        service.listar(dono(usuario), pedido.mes(), pedido.pagina(), pedido.tamanho()));
  }

  @GetMapping("/lancamentos/{id}")
  LancamentoResponse ler(Principal usuario, @PathVariable long id) {
    return LancamentoResponse.de(service.buscar(dono(usuario), id));
  }

  @PutMapping("/lancamentos/{id}")
  LancamentoComTotaisResponse editar(
      Principal usuario,
      FusoDoPedido fuso,
      @PathVariable long id,
      @Valid @RequestBody LancamentoRequest pedido) {
    return LancamentoComTotaisResponse.de(
        service.editar(dono(usuario), fuso.zona(), id, pedido.dados()));
  }

  @DeleteMapping("/lancamentos/{id}")
  TotaisResponse excluir(Principal usuario, @PathVariable long id) {
    return TotaisResponse.de(service.excluir(dono(usuario), id));
  }

  private static long dono(Principal usuario) {
    return Long.parseLong(usuario.getName());
  }
}
