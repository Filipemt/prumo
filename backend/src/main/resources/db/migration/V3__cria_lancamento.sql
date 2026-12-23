create table categoria (
    id   bigint generated always as identity primary key,
    nome varchar(60) not null unique
);

insert into categoria (nome)
values ('Mercado'), ('Transporte'), ('Moradia'), ('Contas'),
       ('Saúde'), ('Lazer'), ('Restaurante'), ('Outros');

create table lancamento (
    id           bigint generated always as identity primary key,
    usuario_id   bigint        not null references usuario (id),
    tipo         varchar(20)   not null
        constraint lancamento_tipo check (tipo in ('GASTO', 'RECEITA', 'INVESTIMENTO', 'RESGATE')),
    valor        numeric(14, 2) not null
        constraint lancamento_valor_positivo check (valor > 0),
    data         date          not null,
    categoria_id bigint references categoria (id),
    descricao    varchar(200)  not null default '',
    criado_em    timestamptz   not null default now(),
    constraint lancamento_categoria_so_em_gasto check ((tipo = 'GASTO') = (categoria_id is not null))
);

-- A lista filtra dono e mês e ordena por data e criação; os saldos usam o prefixo do dono.
create index lancamento_dono_data on lancamento (usuario_id, data desc, id desc);
