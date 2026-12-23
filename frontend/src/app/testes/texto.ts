/** O texto de cada nó, separado por um espaço: entre componentes vizinhos não há espaço no DOM. */
export function textoDe(no: Node | null | undefined): string {
  if (!no) {
    return '';
  }
  return no.nodeType === Node.TEXT_NODE
    ? (no.textContent ?? '').trim()
    : [...no.childNodes].map(textoDe).filter(Boolean).join(' ');
}
