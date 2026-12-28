/** As 11 cores de evento do Google, pelo `colorId`. */
const CORES: Record<string, string> = {
  '1': '#7986cb',
  '2': '#33b679',
  '3': '#8e24aa',
  '4': '#e67c73',
  '5': '#f6bf26',
  '6': '#f4511e',
  '7': '#039be5',
  '8': '#616161',
  '9': '#3f51b5',
  '10': '#0b8043',
  '11': '#d50000',
};

/** A "Padrão" do design é a cor de destaque. */
export function corDoEvento(cor: string | null): string {
  return (cor !== null && Object.hasOwn(CORES, cor) && CORES[cor]) || 'var(--cor-destaque)';
}

/** As opções de cor, na ordem do design. `''` é a "Padrão", a do calendário. */
export const OPCOES_DE_COR = [
  ['', 'Padrão'],
  ['11', 'Tomate'],
  ['4', 'Flamingo'],
  ['6', 'Tangerina'],
  ['5', 'Banana'],
  ['2', 'Sálvia'],
  ['10', 'Manjericão'],
  ['7', 'Pavão'],
  ['9', 'Mirtilo'],
  ['1', 'Lavanda'],
  ['3', 'Uva'],
  ['8', 'Grafite'],
].map(([valor, nome]) => ({ valor, nome, cor: corDoEvento(valor || null) }));
