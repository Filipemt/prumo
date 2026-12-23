-- Chave que a tela gera para um lançamento novo e repete nas novas tentativas: repetir o pedido não
-- grava de novo. Vale por dono; sem chave (linhas antigas e ajustes) nada muda.
alter table lancamento
    add column chave uuid,
    add constraint lancamento_chave_do_dono unique (usuario_id, chave);
