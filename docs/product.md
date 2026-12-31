# PRD: Prumo

Status: atualizado em 31/12/2026

Itens com **[decidir]** ainda não foram confirmados pelo dono. Agentes não implementam nada que dependa deles.

## 1. Problema

Finanças, treino, tarefas e compromissos ficavam em lugares separados. As finanças, por exemplo, estavam em uma planilha do Excel. Não existia um lugar único para ver o dia e registrar o que aconteceu.

## 2. Objetivo

Reunir em uma aplicação o que fazer hoje, o treino do dia, o que já foi gasto e o saldo da conta, permitindo consultar e inserir dados.

Objetivo secundário: ser o projeto real em que um workflow de desenvolvimento com agentes de IA é testado.

## 3. Usuário

Uso pessoal, aberto a poucas pessoas convidadas: o dono e quem ele autoriza pela lista de e-mails. Não há cadastro aberto. Cada pessoa usa só as áreas que fazem sentido para o dia a dia dela.

## 4. Princípios

- Funciona no celular e no computador, com os mesmos dados.
- Toda área permite ler e inserir.
- Registrar algo no celular é rápido.
- Nenhum dado é acessível sem login.

## 5. Escopo

### Hoje (tela inicial)
- Primeira tela depois do login, com saudação pelo primeiro nome.
- Mostra agenda, treino, tarefas e dinheiro do dia.
- Permite adicionar gasto, tarefa e evento sem sair da tela. Evento só com o Google Agenda conectado.
- "Feito hoje" conta só tarefas.
- Mostra só os blocos das áreas ligadas. Sem nenhuma área ligada, mostra um aviso com link para as preferências.

### Áreas do menu
- As áreas opcionais são Finanças, Treino, Tarefas e Agenda. Hoje é fixa.
- No primeiro login, uma tela mostra as quatro áreas marcadas e a pessoa desmarca as que não quer. Quem já tinha conta vê essa tela uma vez, no próximo login.
- Depois, a pessoa liga e desliga as áreas a qualquer hora nas preferências, no menu da conta.
- A escolha vale em todos os aparelhos.
- Área desligada some do menu, da tela Hoje e dos atalhos de adicionar. Abrir o endereço dela leva a Hoje.
- Desligar só esconde: os dados ficam guardados e voltam quando a área é religada. Desligar a Agenda não desconecta o Google.

### Finanças
O resumo financeiro pessoal. Tudo vem dos lançamentos feitos no Prumo; não há conexão com banco.
- Lançar gastos, receitas, investimentos e resgates, com valor, data e descrição opcional. A data é hoje se nada for informado e não pode ser futura.
- Só o gasto tem categoria. As categorias são fixas: Mercado, Transporte, Moradia, Contas, Saúde, Lazer, Restaurante e Outros.
- Editar e excluir lançamentos; excluir pede confirmação.
- O investimento sai do saldo e passa a compor o saldo investido, mostrado à parte. O resgate faz o caminho inverso.
- O saldo pode ficar negativo. O saldo investido não: a operação que o deixaria negativo em qualquer data é recusada.
- Ajustar o saldo e o saldo investido: informa-se o valor real e o sistema grava a diferença. O ajuste não se edita, só se exclui.
- Ver o saldo, o total gasto no mês, o gasto por categoria, o valor investido no mês e os últimos lançamentos, com acesso a todos os do mês, agrupados por dia.
- Consultar meses anteriores, com o saldo e o saldo investido do fim daquele mês.
- Começa do zero: o histórico da planilha não é importado.

### Treino
- Cadastrar fichas, cada exercício com séries, repetições, descanso e ordem, ou marcado como peso do corpo.
- Definir a ficha de cada dia da semana (por exemplo, toda segunda é o Treino A). Cada dia tem no máximo uma; sem ficha é descanso. A mesma ficha pode valer em vários dias.
- Ver o treino do dia e trocar de ficha em qualquer dia, inclusive no de descanso.
- Iniciar, concluir ou descartar o treino; o concluído no dia pode ser corrigido.
- Marcar cada exercício como feito e registrar uma carga por exercício. Peso do corpo não tem carga. A carga do dia não altera a ficha.
- Ver a carga da última vez em cada exercício.
- Consultar o histórico: os dias treinados e a carga de cada exercício ao longo do tempo.

### Tarefas
- Criar, editar, reordenar e remover tarefas; remover pede confirmação.
- Tarefas diárias repetem todo dia, com a conclusão registrada por dia.
- Tarefas avulsas podem ter prazo. Com prazo, aparecem todo dia até ele; sem prazo, só no dia em que foram criadas ou editadas. Não concluídas, depois disso deixam de aparecer.
- Remover uma tarefa não apaga o que já foi feito.
- Consultar o histórico: o que foi feito em cada dia.
- No celular, a tela é aberta por Hoje.

### Agenda
- Conectar a conta do Google e ver os eventos do calendário principal por dia, semana ou mês.
- Criar, editar e excluir eventos pelo Prumo, com a mudança refletida no Google Agenda.
- O evento tem título, data, horário ou dia inteiro, cor (as do Google Agenda), local, descrição e repetição (não repete, diária, semanal, mensal ou anual).
- Editar ou excluir um evento repetido pergunta o alcance: somente este, este e os seguintes, ou todos.

## 6. Fora da primeira versão

- Conexão automática com bancos.
- Cadastro aberto: só entra quem está na lista de e-mails autorizados.
- Publicação em lojas de aplicativos. O Prumo é instalado pelo navegador.
- Limite mensal de gastos.
- Parcelas, despesas fixas e controle de fatura de cartão: o gasto conta na data da compra.
- Categorias de receita e de investimento.
- Lançar sem conexão.
- Cronômetro de descanso e carga por série.
- Tarefas com outras repetições além de diária, e lembretes.

## 7. Ordem de entrega

Entregues: login, Hoje, Finanças, Tarefas, Treino, Google Agenda e a publicação (`docs/architecture.md`).

## 8. Como saber se deu certo (proposta)

- A planilha do Excel deixou de ser usada por um mês inteiro, com receitas, gastos e investimentos lançados no Prumo.
- Registrar um gasto no celular leva até 5 segundos.
- A tela Hoje é aberta na maioria dos dias.

## 9. Referências

- Design no Penpot: [Prumo Design](https://design.penpot.app/#/workspace?team-id=e63fa8e9-7c86-81cf-8009-07ea7c6293db&file-id=f432ccc7-88a4-805f-8009-22d48aed0ade)
- Telas e design: `docs/design/README.md`
