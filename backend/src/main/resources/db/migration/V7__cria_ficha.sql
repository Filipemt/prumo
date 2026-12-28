-- O exercício é um só por nome em todas as fichas: a chave é o nome sem maiúsculas. Ele não é
-- apagado, para sugestões e histórico.
create table exercicio (
    id         bigint generated always as identity primary key,
    usuario_id bigint       not null references usuario (id),
    nome       varchar(200) not null
        constraint exercicio_nome_preenchido check (nome <> ''),
    chave      text         not null,
    constraint exercicio_um_por_nome unique (usuario_id, chave)
);

create table ficha (
    id          bigint generated always as identity primary key,
    usuario_id  bigint       not null references usuario (id),
    nome        varchar(200) not null
        constraint ficha_nome_preenchido check (nome <> ''),
    descricao   varchar(200),
    -- Ficha excluída não é apagada: o que a treinou continua apontando para ela.
    removida_em timestamptz
);

create index ficha_do_dono on ficha (usuario_id, id) where removida_em is null;

create table ficha_exercicio (
    ficha_id          bigint  not null references ficha (id),
    posicao           integer not null,
    usuario_id        bigint  not null references usuario (id),
    exercicio_id      bigint  not null references exercicio (id),
    series            integer not null
        constraint ficha_exercicio_series check (series >= 1),
    repeticoes        integer not null
        constraint ficha_exercicio_repeticoes check (repeticoes >= 1),
    descanso_segundos integer not null
        constraint ficha_exercicio_descanso check (descanso_segundos >= 0),
    peso_do_corpo     boolean not null,
    primary key (ficha_id, posicao)
);

-- Dia sem linha é descanso. 1 é segunda-feira e 7 é domingo, como na ISO 8601.
create table plano_semana (
    usuario_id bigint   not null references usuario (id),
    dia_semana smallint not null
        constraint plano_semana_dia check (dia_semana between 1 and 7),
    ficha_id   bigint   not null references ficha (id),
    primary key (usuario_id, dia_semana)
);
