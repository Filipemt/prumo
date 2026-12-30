import { TestBed } from '@angular/core/testing';
import { FUSO, FUSO_PADRAO, fusoDoAparelho } from './fuso';

describe('fusoDoAparelho', () => {
  afterEach(() => vi.restoreAllMocks());

  const reais = Intl.DateTimeFormat().resolvedOptions();
  const opcoes = (timeZone: string | undefined): Intl.ResolvedDateTimeFormatOptions => ({
    ...reais,
    timeZone: timeZone as string,
  });
  const aparelhoEm = (timeZone: string | undefined) =>
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue(opcoes(timeZone));

  it('é o id IANA que o aparelho informa', () => {
    aparelhoEm('America/New_York');

    expect(fusoDoAparelho()).toBe('America/New_York');
  });

  it('é relido a cada uso, porque quem viaja muda de fuso com o app aberto', () => {
    const aparelho = aparelhoEm('America/New_York');
    expect(fusoDoAparelho()).toBe('America/New_York');

    aparelho.mockReturnValue(opcoes('Asia/Tokyo'));

    expect(fusoDoAparelho()).toBe('Asia/Tokyo');
  });

  it('o FUSO da aplicação acompanha o aparelho a cada leitura, sem guardar a primeira', () => {
    const aparelho = aparelhoEm('America/New_York');
    const fuso = TestBed.inject(FUSO);
    expect(fuso()).toBe('America/New_York');

    aparelho.mockReturnValue(opcoes('Asia/Tokyo'));

    expect(fuso()).toBe('Asia/Tokyo');
  });

  it('sem fuso no aparelho, vale o de São Paulo, o mesmo que o backend assume', () => {
    aparelhoEm(undefined);

    expect(fusoDoAparelho()).toBe(FUSO_PADRAO);
    expect(FUSO_PADRAO).toBe('America/Sao_Paulo');
  });

  it('o aparelho de verdade informa um id que o Intl aceita', () => {
    expect(() => new Intl.DateTimeFormat('pt-BR', { timeZone: fusoDoAparelho() })).not.toThrow();
  });
});
