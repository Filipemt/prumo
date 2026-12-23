-- O ajuste grava a diferença para o valor real, que pode ser negativa, mas nunca zero.
-- Os outros tipos continuam só positivos, e nenhuma linha existente muda.
alter table lancamento
    drop constraint lancamento_tipo,
    add constraint lancamento_tipo check (tipo in
        ('GASTO', 'RECEITA', 'INVESTIMENTO', 'RESGATE', 'AJUSTE_SALDO', 'AJUSTE_INVESTIDO')),
    drop constraint lancamento_valor_positivo,
    add constraint lancamento_valor_positivo check
        (case when tipo in ('AJUSTE_SALDO', 'AJUSTE_INVESTIDO') then valor <> 0 else valor > 0 end);
