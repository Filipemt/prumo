import { FUSO_PADRAO, fusoDoAparelho } from './fuso';

describe('fusoDoAparelho', () => {
  afterEach(() => vi.restoreAllMocks());

  const aparelhoEm = (timeZone: string | undefined) =>
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      timeZone,
    } as Intl.ResolvedDateTimeFormatOptions);

  it('é o id IANA que o aparelho informa', () => {
    aparelhoEm('America/New_York');

    expect(fusoDoAparelho()).toBe('America/New_York');
  });

  it('é relido a cada uso, porque quem viaja muda de fuso com o app aberto', () => {
    const aparelho = aparelhoEm('America/New_York');
    expect(fusoDoAparelho()).toBe('America/New_York');

    aparelho.mockReturnValue({ timeZone: 'Asia/Tokyo' } as Intl.ResolvedDateTimeFormatOptions);

    expect(fusoDoAparelho()).toBe('Asia/Tokyo');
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
