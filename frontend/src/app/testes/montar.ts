import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Provider, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { App } from '../app';
import { appConfig } from '../app.config';
import { FUSO } from '@nucleo/formato/fuso';
import { AreasLigadas, Usuario } from '@nucleo/sessao/usuario';

export const USUARIO: Usuario = {
  nome: 'Usuário de Teste',
  email: 'usuario.teste@example.com',
  areas: { financas: true, treino: true, tarefas: true, agenda: true },
  areasEscolhidas: true,
};

/** O mesmo usuário, com as áreas que o teste quer desligadas e se já passou pela escolha. */
export function usuarioSem(
  desligadas: Partial<AreasLigadas> | readonly (keyof AreasLigadas)[] = [],
  areasEscolhidas = true,
): Usuario {
  const lista = Array.isArray(desligadas) ? desligadas : Object.keys(desligadas);
  const areas = { ...USUARIO.areas };
  for (const chave of lista as (keyof AreasLigadas)[]) {
    areas[chave] = false;
  }
  return { ...USUARIO, areas, areasEscolhidas };
}

/** O jsdom não tem `showModal`; o modal de verdade é conferido no Playwright. */
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};

/** A aplicação inteira, com as rotas reais; só o backend HTTP é simulado. */
export class Aplicacao {
  readonly http: HttpTestingController;
  readonly router: Router;
  private readonly fixture: ComponentFixture<App>;

  constructor(dubles: Provider[] = []) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        // O aparelho de teste não tem fuso fixo; os testes que variam o fuso trocam este.
        { provide: FUSO, useValue: () => 'America/Sao_Paulo' },
        ...dubles,
      ],
    });
    this.http = TestBed.inject(HttpTestingController);
    this.router = TestBed.inject(Router);
    this.fixture = TestBed.createComponent(App);
    this.fixture.autoDetectChanges();
  }

  get tela(): HTMLElement {
    return this.fixture.nativeElement as HTMLElement;
  }

  get texto(): string {
    return (this.tela.textContent ?? '').replace(/\s+/g, ' ');
  }

  elemento<T extends HTMLElement = HTMLElement>(seletor: string): T | null {
    return this.tela.querySelector<T>(seletor);
  }

  componente<T>(tipo: Type<T>): T {
    return this.fixture.debugElement.query(By.directive(tipo)).componentInstance as T;
  }

  abrir(url: string): void {
    void this.router.navigateByUrl(url);
  }

  /** Espera a chamada sair e a devolve, para o teste responder. */
  async chamada(url: Parameters<HttpTestingController['match']>[0]) {
    for (let tentativa = 0; tentativa < 100; tentativa++) {
      const [pedido] = this.http.match(url);
      if (pedido) {
        return pedido;
      }
      await new Promise((resolver) => setTimeout(resolver, 5));
    }
    throw new Error(`Nenhuma chamada a ${String(url)}`);
  }

  async comSessao(usuario: Usuario = USUARIO): Promise<void> {
    (await this.chamada('/api/auth/me')).flush(usuario);
    await this.assentar();
  }

  async semSessao(): Promise<void> {
    (await this.chamada('/api/auth/me')).flush(null, { status: 401, statusText: 'Unauthorized' });
    await this.assentar();
  }

  async assentar(): Promise<void> {
    await new Promise((resolver) => setTimeout(resolver, 20));
    await this.fixture.whenStable();
  }
}
