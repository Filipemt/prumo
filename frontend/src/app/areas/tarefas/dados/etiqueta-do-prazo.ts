import type { EtiquetaDaTarefa } from '@componentes/linha-de-tarefa/linha-de-tarefa';
import { diaEMes } from '@nucleo/formato/datas';

/** O prazo de uma avulsa, como a linha o mostra. Sem prazo, nada. */
export function etiquetaDoPrazo(prazo: string | null, hoje: string): EtiquetaDaTarefa | null {
  if (!prazo) {
    return null;
  }
  return prazo === hoje
    ? { tipo: 'vence-hoje', rotulo: 'Vence hoje' }
    : { tipo: 'ajuste', rotulo: `até ${diaEMes(prazo)}` };
}
