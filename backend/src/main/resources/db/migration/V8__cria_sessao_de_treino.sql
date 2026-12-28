-- Fim nulo é treino não concluído: em andamento no dia em que começou e, depois que o dia vira,
-- encerrado sem duração. O estado sai da data, sem rotina que escreva na virada.
create table sessao_treino (
    id         bigint generated always as identity primary key,
    usuario_id bigint       not null references usuario (id),
    ficha_id   bigint       not null references ficha (id),
    -- Os nomes são os da época: a ficha pode ser renomeada ou excluída depois.
    ficha_nome varchar(200) not null,
    dia        date         not null,
    inicio     timestamptz  not null,
    fim        timestamptz
        constraint sessao_treino_fim check (fim >= inicio)
);

-- No máximo um treino em andamento por dia; os de dias anteriores já estão encerrados.
create unique index sessao_treino_em_andamento on sessao_treino (usuario_id, dia) where fim is null;

create index sessao_treino_do_dono on sessao_treino (usuario_id, inicio desc, id desc);

-- Cópia do exercício da ficha no início do treino, com o que foi feito nele.
create table sessao_exercicio (
    sessao_id         bigint       not null references sessao_treino (id) on delete cascade,
    posicao           integer      not null,
    usuario_id        bigint       not null references usuario (id),
    exercicio_id      bigint       not null references exercicio (id),
    nome              varchar(200) not null,
    series            integer      not null,
    repeticoes        integer      not null,
    descanso_segundos integer      not null,
    peso_do_corpo     boolean      not null,
    feito             boolean      not null default false,
    carga             numeric(6, 2)
        constraint sessao_exercicio_carga check (carga >= 0),
    constraint sessao_exercicio_peso_do_corpo check (not peso_do_corpo or carga is null),
    primary key (sessao_id, posicao)
);

create index sessao_exercicio_com_carga on sessao_exercicio (usuario_id, exercicio_id)
    where feito and carga is not null;
