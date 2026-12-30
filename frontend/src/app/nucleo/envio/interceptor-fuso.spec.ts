import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FUSO } from '@nucleo/formato/fuso';
import { CABECALHO_DO_FUSO, enviarFuso } from './interceptor-fuso';

describe('enviarFuso', () => {
  let fuso: string;
  let http: HttpClient;
  let controle: HttpTestingController;

  beforeEach(() => {
    fuso = 'America/New_York';
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([enviarFuso])),
        provideHttpClientTesting(),
        { provide: FUSO, useValue: () => fuso },
      ],
    });
    http = TestBed.inject(HttpClient);
    controle = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controle.verify());

  it('o cabeçalho é X-Fuso', () => {
    expect(CABECALHO_DO_FUSO).toBe('X-Fuso');
  });

  it('toda requisição leva o fuso do aparelho, seja qual for o método', () => {
    http.get('/api/tarefas').subscribe();
    http.post('/api/tarefas', { titulo: 'x' }).subscribe();
    http.put('/api/tarefas/1/conclusoes/2026-12-29', null).subscribe();
    http.delete('/api/tarefas/1').subscribe();

    for (const pedido of controle.match(() => true)) {
      expect(pedido.request.headers.get(CABECALHO_DO_FUSO), pedido.request.method).toBe(
        'America/New_York',
      );
      pedido.flush(null);
    }
  });

  it('o fuso é lido a cada requisição, e não só na primeira', () => {
    http.get('/api/tarefas').subscribe();
    fuso = 'Asia/Tokyo';
    http.get('/api/tarefas').subscribe();

    const pedidos = controle.match('/api/tarefas');

    expect(pedidos.map((pedido) => pedido.request.headers.get(CABECALHO_DO_FUSO))).toEqual([
      'America/New_York',
      'Asia/Tokyo',
    ]);
    pedidos.forEach((pedido) => pedido.flush(null));
  });

  it('mantém os outros cabeçalhos e o corpo da requisição', () => {
    http.post('/api/tarefas', { titulo: 'x' }, { headers: { 'X-XSRF-TOKEN': 'abc' } }).subscribe();

    const pedido = controle.expectOne('/api/tarefas');

    expect(pedido.request.headers.get('X-XSRF-TOKEN')).toBe('abc');
    expect(pedido.request.body).toEqual({ titulo: 'x' });
    pedido.flush(null);
  });
});
