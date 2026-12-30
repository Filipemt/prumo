import { hojeNoFuso } from '@nucleo/formato/datas';
import { Dia, Ficha, Semana } from './ficha';

/** Na ordem da semana da API: segunda primeiro. */
const DIAS: Record<Dia, { nome: string; curto: string }> = {
  SEGUNDA: { nome: 'segunda', curto: 'SEG' },
  TERCA: { nome: 'terça', curto: 'TER' },
  QUARTA: { nome: 'quarta', curto: 'QUA' },
  QUINTA: { nome: 'quinta', curto: 'QUI' },
  SEXTA: { nome: 'sexta', curto: 'SEX' },
  SABADO: { nome: 'sábado', curto: 'SÁB' },
  DOMINGO: { nome: 'domingo', curto: 'DOM' },
};

const LISTA = new Intl.ListFormat('pt-BR', { type: 'conjunction' });

export const siglaDoDia = (dia: Dia) => DIAS[dia].curto;

/** "Terça", para o título e para o leitor de tela. */
export function nomeDoDia(dia: Dia): string {
  const { nome } = DIAS[dia];
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)}`;
}

/** O dia da semana de hoje no `fuso`. */
export function diaDeHoje(instante: Date, fuso: string): Dia {
  const domingoPrimeiro = new Date(`${hojeNoFuso(instante, fuso)}T00:00:00Z`).getUTCDay();
  return (Object.keys(DIAS) as Dia[])[(domingoPrimeiro + 6) % 7];
}

/** Os dias em que a ficha se repete, por extenso. */
export function diasDaFicha(semana: Semana, fichaId: number): string[] {
  return semana.dias.filter((d) => d.ficha?.id === fichaId).map((d) => DIAS[d.dia].nome);
}

/** "quinta e domingo"; sem nenhum, "Sem dia". */
export function emLista(dias: string[]): string {
  return dias.length ? LISTA.format(dias) : 'Sem dia';
}

/** Uma ficha na lista de escolha. */
export interface Opcao {
  id: number;
  nome: string;
  texto: string;
  /** Os dias em que se repete; vazio quando em nenhum. */
  dias: string;
}

export function opcoesDeFicha(fichas: Ficha[], semana: Semana): Opcao[] {
  return fichas.map((ficha) => {
    const dias = diasDaFicha(semana, ficha.id);
    const quantidade = quantidadeDeExercicios(ficha.exercicios.length);
    return {
      id: ficha.id,
      nome: ficha.nome,
      texto: [ficha.descricao, quantidade].filter(Boolean).join(' · '),
      dias: dias.length ? emLista(dias) : '',
    };
  });
}

export function quantidadeDeExercicios(total: number): string {
  return total === 0 ? 'Nenhum exercício' : `${total} ${total === 1 ? 'exercício' : 'exercícios'}`;
}

/** O que a confirmação de exclusão diz que acontece. */
export function efeitoDaExclusao(nome: string, dias: string[]): string {
  const descanso = dias.length
    ? `, e ${LISTA.format(dias)} ${dias.length === 1 ? 'fica' : 'ficam'} como descanso`
    : '';
  return `${nome} é apagado${descanso}. O histórico de treinos não muda.`;
}
