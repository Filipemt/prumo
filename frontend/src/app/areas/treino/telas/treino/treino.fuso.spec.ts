import { FUSO } from '@nucleo/formato/fuso';
import { exercicioDoTreino, treino } from '../../dados/testes/sessao';
import { CONCLUIDO, URL_DAS_SESSOES, abrirTreinoDoDia, hoje } from '../../testes/treino-do-dia';

/** O treino começou às 23h00 em São Paulo, que são 11h00 do dia seguinte em Tóquio. */
const EM_TOQUIO = [{ provide: FUSO, useValue: () => 'Asia/Tokyo' }];

async function emAndamento() {
  const t = await abrirTreinoDoDia(EM_TOQUIO);
  await t.carregar(hoje({ treinos: [treino()] }));
  return t;
}

describe('Treino: as horas no fuso do aparelho', () => {
  it('a sessão em andamento mostra a hora de início do aparelho', async () => {
    const t = await emAndamento();

    expect(t.texto()).toContain('Iniciado às 11:00');
    expect(t.texto()).not.toContain('23:00');
  });

  it('o treino concluído mostra o intervalo no fuso do aparelho', async () => {
    const t = await emAndamento();
    await t.acionar(t.botao('Concluir treino'));
    await t.responder(`${URL_DAS_SESSOES}/5/conclusao`, {
      ...CONCLUIDO,
      exercicios: [exercicioDoTreino(1, { feito: true, carga: 82.5 }), exercicioDoTreino(2)],
    });

    expect(t.texto()).toContain('11:00 – 11:20');
    expect(t.texto()).not.toContain('23:00');
  });

  it('a confirmação de descartar cita a hora de início do aparelho', async () => {
    const t = await emAndamento();
    await t.acionar(t.botao('Descartar treino'));

    expect(t.folha()!.textContent).toContain('O treino iniciado às 11:00 é apagado');
  });
});
