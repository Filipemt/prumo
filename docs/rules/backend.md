# Regras do backend

Versão inicial. Revisar depois do design e da primeira história.

- Organizar por área do produto (`financas`, `treino`, `tarefas`, `agenda`, `conta`) e, dentro de cada área, por camada: `controller`, `dto`, `service`, `repository` e `model`; `security` e `config` só onde houver. Criar apenas as camadas que a área usa. Uma área não acessa as tabelas da outra; usa o serviço dela.
- A dependência segue um sentido: controller → service → repository. O serviço não conhece HTTP, e o repositório devolve o `model`, nunca um DTO.
- Controller recebe, valida e responde. Regra de negócio fica no serviço.
- Entidade do banco não sai na API. Usar `record` para entrada e saída.
- Validar entrada com Bean Validation, no limite da API.
- Erros seguem o formato Problem Details do Spring, com mensagem em português e sem detalhe interno.
- Dinheiro: `BigDecimal` com 2 casas, `numeric(14,2)` no banco. Comparar com `compareTo`, nunca com `equals`.
- Instantes em UTC (`Instant`, `timestamptz`). Datas sem hora, como a do gasto, em `LocalDate`. "Hoje" é calculado em `America/Sao_Paulo`, com `Clock` injetado para permitir teste.
- Injeção por construtor. Sem `@Autowired` em campo.
- Chamada HTTP externa com `RestClient`, sempre com timeout. `RestTemplate` está obsoleto.
- Mudança de banco só por migração Flyway nova (`V<n>__descricao.sql`).
- Lista sempre com limite e ordenação definidos.
