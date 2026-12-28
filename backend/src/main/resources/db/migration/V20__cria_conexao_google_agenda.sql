-- Uma conexão por usuário. Os tokens são gravados cifrados; sem eles, a linha indica que o acesso
-- foi perdido e que é preciso conectar de novo.
create table conexao_google_agenda (
    usuario_id             bigint      primary key references usuario (id),
    refresh_token          bytea,
    access_token           bytea,
    access_token_expira_em timestamptz,
    conectada_em           timestamptz not null default now(),
    constraint conexao_google_agenda_tokens_juntos check (
        (refresh_token is null) = (access_token is null)
        and (access_token is null) = (access_token_expira_em is null))
);
