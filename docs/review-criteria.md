# Critérios de revisão

Régua do reviewer, junto com o §8 do `workflow.md` da esteira. Revise o diff contra a história, e não contra preferências pessoais.

## 1. Escopo
- O PR faz exatamente o que a história pede? Mudanças não relacionadas devem sair.
- Todos os critérios de aceite da história têm teste correspondente?

## 2. Corretude
- Casos de borda tratados: vazio, nulo, limites, duplicados, concorrência quando relevante.
- Erros tratados de forma explícita. Nada de `catch` vazio ou erro engolido.
- Sem suposições escondidas sobre ordem, fuso horário, encoding ou tamanho dos dados.

## 3. Testes
- Os testes verificam comportamento observável, e não detalhes de implementação.
- Falhariam se o código estivesse errado? Teste que nunca falha não vale.
- Nenhum teste foi removido, enfraquecido ou marcado como ignorado sem justificativa na história.
- Sem dependência de rede, relógio ou ordem de execução.

## 4. Legibilidade e manutenção
- Nomes dizem o que a coisa faz. Funções com uma responsabilidade.
- Sem código morto, comentário obsoleto, TODO sem tarefa associada ou `console.log`/`print` de depuração.
- Segue `docs/conventions.md` e os padrões já existentes no código.
- Sem duplicação que justifique extrair, mas também sem abstração prematura.

## 5. Arquitetura
- Respeita `docs/architecture.md`. Se o PR contraria algo ali, atualiza o documento no mesmo PR.
- Dependências novas são justificadas e não duplicam o que já existe.

## 6. Segurança
Aplicar `docs/security.md`. Achados de segurança críticos ou altos bloqueiam sempre.

## 7. Específico do Prumo
- Valor em dinheiro usa `BigDecimal` no Java e `numeric` no banco. Nunca `double` ou `float`.
- Regra de negócio fica no backend. O frontend formata e apresenta.
- Mudança de banco só por migração Flyway nova; migração já aplicada não é editada.
- Tela funciona em celular (390 px) e computador, e tem estados de carregando, erro e vazio.
- Tela segue o design aprovado no Penpot. Diferença precisa de justificativa no PR.

## Como reportar
Cada achado: `arquivo:linha`, severidade, problema, impacto e sugestão objetiva.

| Severidade | Exemplos | Efeito |
|---|---|---|
| `BLOCKER` | falha explorável, perda de dados | reprova |
| `HIGH` | bug, critério de aceite sem teste, quebra de arquitetura | reprova |
| `MEDIUM` | duplicação, risco de manutenção | reprova quando afeta escopo, manutenção ou risco relevante |
| `LOW` | melhoria que pode ficar para depois | não reprova |

Estilo coberto pelo linter não vira achado. O veredito é publicado no PR, no formato do §14 do `workflow.md`.
