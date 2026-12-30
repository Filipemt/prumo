package dev.prumo.comum;

import org.springframework.core.MethodParameter;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

/** Entrega aos controllers o fuso do cabeçalho, no único lugar que o lê. */
class FusoDoPedidoResolver implements HandlerMethodArgumentResolver {

  @Override
  public boolean supportsParameter(MethodParameter parametro) {
    return FusoDoPedido.class.equals(parametro.getParameterType());
  }

  @Override
  public Object resolveArgument(
      MethodParameter parametro,
      ModelAndViewContainer container,
      NativeWebRequest pedido,
      WebDataBinderFactory fabrica) {
    return FusoDoPedido.ler(pedido.getHeader(FusoDoPedido.CABECALHO));
  }
}
