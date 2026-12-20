# Definição de pronto

## Por história (condição para `PR_READY`)
- [ ] Todos os critérios de aceite têm teste, e os testes passam
- [ ] Os testes foram escritos antes da implementação e não foram enfraquecidos para passar
- [ ] Lint, tipos, build e testes passam no commit entregue
- [ ] Sem alterações fora do escopo da história
- [ ] QA e review aprovados no mesmo commit, com registro no PR
- [ ] Documentação atualizada, se a história mudou comportamento, comandos ou arquitetura
- [ ] Nenhum segredo, dado real, log de depuração ou TODO sem história no diff
- [ ] Migrações de banco, se houver, testadas em banco vazio e em banco com dados

## Antes do merge (feito pelo dono)
- [ ] Li o PR e entendi o que mudou
- [ ] Abri a tela no celular e no computador, quando houver interface
- [ ] Não há pendência escondida em "não cobre" nos registros de QA e review
