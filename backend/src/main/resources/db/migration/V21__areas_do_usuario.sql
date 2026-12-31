-- Áreas opcionais que a pessoa usa. Contas que já existem ficam com tudo ligado e sem escolha
-- registrada: veem a tela de escolha uma vez. Desligar só esconde; os dados das áreas não mudam.
alter table usuario
    add column usa_financas        boolean     not null default true,
    add column usa_treino          boolean     not null default true,
    add column usa_tarefas         boolean     not null default true,
    add column usa_agenda          boolean     not null default true,
    add column areas_escolhidas_em timestamptz;
