create table usuario (
    id        bigint generated always as identity primary key,
    email     varchar(254) not null unique,
    nome      varchar(200) not null,
    criado_em timestamptz  not null default now()
);
