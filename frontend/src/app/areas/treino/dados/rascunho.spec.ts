import { Rascunho, exercicioNovo, validar } from './rascunho';

function com(nome: string, numeros: Partial<ReturnType<typeof exercicioNovo>> = {}) {
  const exercicio = {
    ...exercicioNovo(),
    nome: 'Supino',
    series: '1',
    repeticoes: '1',
    descanso: '0',
    ...numeros,
  };
  const rascunho: Rascunho = { nome, descricao: '', exercicios: [exercicio] };
  return { erros: validar(rascunho), chave: exercicio.chave };
}

describe('validação da ficha', () => {
  it('aceita os limites da API: 200 caracteres, 1 série, 1 repetição e 0 de descanso', () => {
    expect(com('a'.repeat(200)).erros).toEqual({});
  });

  it('recusa nome em branco ou com 201 caracteres', () => {
    expect(com('   ').erros['nome']).toBe('Informe o nome.');
    expect(com('a'.repeat(201)).erros['nome']).toBe('Use até 200 caracteres.');
  });

  it('recusa número fora da faixa ou que não é inteiro', () => {
    for (const series of ['', '0', '-1', '1,5', 'três']) {
      const { erros, chave } = com('A', { series });
      expect(erros[`${chave}.series`]).toBe('Use 1 ou mais.');
    }
    const { erros, chave } = com('A', { descanso: '2147483648' });
    expect(erros[`${chave}.descanso`]).toBe('Use um número menor.');
  });
});
