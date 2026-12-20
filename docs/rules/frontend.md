# Regras do frontend

Versão inicial. Cores, espaçamentos e componentes entram aqui depois do design.

- Componentes standalone e carregamento sob demanda por área.
- Estado local e derivado com signals. RxJS só para fluxos assíncronos que precisem dele.
- Usar `@if`, `@for` e `@switch` nos templates.
- Formulários tipados, com mensagem de erro em português junto do campo.
- Chamada à API fica em serviço, nunca direto no componente.
- Toda tela com dados trata carregando, erro e vazio. "R$ 0,00" ou "nenhum" só aparece depois de uma consulta com sucesso.
- Não calcular saldo nem totais no frontend. O valor vem da API.
- Formatar dinheiro e data em `pt-BR`.
- Desenhar primeiro para celular (390 px). Área de toque de no mínimo 44 px.
- Usar elementos HTML corretos (`button`, `label`, `input`). Tudo funciona pelo teclado.
- Proibido `any` sem justificativa no código.
