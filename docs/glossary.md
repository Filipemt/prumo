# Glossário

Use estes nomes nas histórias, no código e nas telas.

| Termo | Significado | Observação |
|---|---|---|
| Lançamento | Registro financeiro com valor e data | Tipos: gasto, receita, investimento, resgate e ajuste |
| Gasto | Lançamento de saída | O valor é sempre positivo; o tipo indica a saída |
| Receita | Lançamento de entrada | O valor é sempre positivo |
| Investimento | Lançamento de dinheiro aplicado | Sai do saldo e entra no saldo investido |
| Resgate | Lançamento de dinheiro retirado do investimento | Sai do saldo investido e volta ao saldo |
| Ajuste | Diferença gravada quando se informa o valor real do saldo ou do saldo investido | Pode ser negativo |
| Categoria | Grupo de um gasto, como Mercado ou Transporte | Só gasto tem; lista em `docs/product.md` |
| Saldo | Quanto há agora, calculado a partir dos lançamentos | |
| Saldo investido | Total aplicado em investimentos, calculado pelos lançamentos | Mostrado à parte do saldo |
| Gasto do mês | Soma dos gastos do mês do calendário, em `America/Sao_Paulo` | |
| Ficha | Conjunto de exercícios de um treino, como Treino A | |
| Treino do dia | Ficha prevista para hoje, ou a escolhida no lugar dela | |
| Sessão de treino | Um treino feito, do início à conclusão | No código, `Sessao`; não é a sessão de login |
| Descanso | Dia da semana sem ficha; também o intervalo entre séries | |
| Carga | Peso usado em um exercício, em kg | Uma por exercício |
| Tarefa | Algo a fazer | Não tem horário |
| Tarefa diária | Tarefa que se repete todo dia | A conclusão é registrada por dia |
| Tarefa avulsa | Tarefa que não se repete, com ou sem prazo | |
| Histórico de tarefas | O que foi concluído em cada dia | Só consulta |
| Evento | Compromisso com horário ou de dia inteiro, vindo do Google Agenda ou criado nele | |
| Área | Parte do Prumo que a pessoa pode ligar ou desligar: Finanças, Treino, Tarefas e Agenda | Hoje não é opcional. Desligar só esconde; os dados ficam |
| Preferências | Tela onde a pessoa liga e desliga as áreas, aberta pelo menu da conta | Rota `/preferencias`; a escolha vale em todos os aparelhos |
