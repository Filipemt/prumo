import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { FUSO } from '@nucleo/formato/fuso';

export const CABECALHO_DO_FUSO = 'X-Fuso';

/** Todo pedido diz o fuso do aparelho: é nele que o backend vira o dia de quem usa. */
export const enviarFuso: HttpInterceptorFn = (requisicao, proximo) =>
  proximo(requisicao.clone({ setHeaders: { [CABECALHO_DO_FUSO]: inject(FUSO)() } }));
