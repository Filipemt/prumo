create table tarefa (
    id                bigint generated always as identity primary key,
    usuario_id        bigint       not null references usuario (id),
    tipo              varchar(10)  not null
        constraint tarefa_tipo check (tipo in ('DIARIA', 'AVULSA')),
    titulo            varchar(200) not null
        constraint tarefa_titulo_preenchido check (titulo <> ''),
    prazo             date
        constraint tarefa_prazo_so_em_avulsa check (prazo is null or tipo = 'AVULSA'),
    -- O dia em que a avulsa sem prazo aparece: o da criação ou o da última edição.
    dia_de_referencia date         not null,
    posicao           integer      not null,
    -- Tarefa removida não é apagada: as conclusões continuam apontando para ela.
    removida_em       timestamptz
);

create index tarefa_dono_secao on tarefa (usuario_id, tipo, posicao) where removida_em is null;

-- O título é o do dia da conclusão; editar a tarefa depois não muda os dias anteriores.
create table conclusao (
    id         bigint generated always as identity primary key,
    usuario_id bigint       not null references usuario (id),
    tarefa_id  bigint       not null references tarefa (id),
    dia        date         not null,
    titulo     varchar(200) not null,
    constraint conclusao_uma_por_dia unique (tarefa_id, dia)
);

create index conclusao_dono_dia on conclusao (usuario_id, dia desc);
