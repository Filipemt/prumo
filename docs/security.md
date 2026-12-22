# Segurança

Régua do reviewer e regras para quem implementa. Cada item deve ser verificável. Item novo entra aqui quando um problema real aparecer.

## Entradas e saídas
- Toda entrada externa (HTTP, CLI, arquivos, filas, variáveis de ambiente) é validada no limite do sistema: tipo, tamanho, formato e faixa.
- Consultas ao banco são sempre parametrizadas. Nunca concatene entrada em SQL, comandos de shell, caminhos de arquivo ou templates.
- Saídas para HTML/JSON são escapadas ou serializadas por biblioteca. Nada de montar à mão.
- Upload de arquivo: limite de tamanho, tipo verificado pelo conteúdo e nome gerado pelo servidor.

## Autenticação e autorização
- Todo endpoint ou ação nova declara explicitamente quem pode usá-la. O padrão é negar.
- A autorização é verificada no servidor, em cada requisição, no nível do recurso (o usuário é dono deste registro?). Esconder botão na interface não conta.
- Senhas: apenas hash com algoritmo próprio para isso (argon2, bcrypt ou scrypt). Nunca armazene nem logue senha em texto.
- Tokens e sessões têm expiração e podem ser revogados.

## Segredos e dados sensíveis
- Nenhum segredo no código, em testes, em exemplos ou em commits. Use variáveis de ambiente e mantenha `.env.example` sem valores reais.
- Logs não contêm senhas, tokens, documentos pessoais, dados de pagamento nem corpo completo de requisições.
- Mensagens de erro para o cliente não vazam stack trace, SQL, caminhos ou versões.

## Dependências
- Adicione dependências apenas quando necessário, prefira bibliotecas mantidas e populares e registre o motivo no PR.
- Versões fixadas por lockfile. Nada de `latest`.
- Dependência nova ou atualizada passa por auditoria (`npm audit`, `pip-audit` ou equivalente) antes da entrega.

## Infraestrutura e configuração
- HTTPS em tudo que sai de localhost. CORS restrito às origens necessárias.
- Rate limiting em login, cadastro, recuperação de senha e endpoints caros.
- Cabeçalhos de segurança habilitados em aplicações web.
- Princípio do menor privilégio para chaves de API, usuários de banco e permissões de CI.

## Específico deste projeto
- **Dados sensíveis**: gastos, saldo, agenda, tarefas e treinos. Nenhum aparece em log, issue, PR ou captura de tela; evidências usam dados fictícios.
- **Login**: conta Google, via Spring Security. Só entram as contas de uma lista de e-mails autorizados, configurada por variável de ambiente.
- **Sessão**: cookie `HttpOnly`, `Secure` e `SameSite`, com proteção CSRF. Nenhum token fica em `localStorage`.
- **Tokens do Google**: ficam só no backend, criptografados em repouso. O frontend nunca os recebe.
- **Escopos do Google**: pedir o mínimo, e só quando a função for usada. Ler e criar eventos são permissões diferentes do login.
- **Usuário de teste**: só o perfil `local` tem um login de teste, que substitui o Google, e um usuário fictício criado por seed. Fora desse perfil, nenhum dos dois existe. A senha desse usuário não é segredo e pode ficar no seed e nos testes.
- **Dono do registro**: toda tabela com dados do usuário tem o dono, e toda consulta filtra por ele, mesmo com um único usuário hoje.
- **PWA**: o service worker não guarda respostas da API com dados financeiros.
- **Dados reais**: nunca usar a planilha ou a conta real do dono em testes.

## Classificação de achados (para revisores)
- **Crítico** (`BLOCKER`): explorável agora, expõe dados ou permite acesso indevido. Bloqueia o merge.
- **Alto** (`HIGH`): falha séria com condição plausível de exploração. Bloqueia o merge.
- **Médio** (`MEDIUM`): enfraquece a defesa. Corrigir no mesmo PR ou abrir tarefa.
- **Baixo** (`LOW`): boa prática ausente. Registrar.
