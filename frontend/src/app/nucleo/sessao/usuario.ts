/** As áreas que a pessoa liga e desliga. Hoje é fixa e não entra aqui. */
export const CHAVES_DE_AREA = ['financas', 'treino', 'tarefas', 'agenda'] as const;

export type ChaveDeArea = (typeof CHAVES_DE_AREA)[number];

export type AreasLigadas = Record<ChaveDeArea, boolean>;

/** Resposta de `PUT /api/conta/areas`. */
export interface EscolhaDeAreas {
  areas: AreasLigadas;
  areasEscolhidas: boolean;
}

/** Resposta de `GET /api/auth/me` (contrato da PRUMO-8, mais as áreas). */
export interface Usuario extends EscolhaDeAreas {
  nome: string;
  email: string;
}
