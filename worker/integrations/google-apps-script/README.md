# Notificações por Gmail

Esta integração opcional consulta o resumo protegido do Guestbook uma vez por hora e envia um e-mail exclusivamente quando existem novas mensagens ou respostas pendentes. O script usa MailApp da própria conta Google. Não é necessário publicar um aplicativo Web, contratar um plano ou possuir domínio próprio.

## Configuração

1. Aplique a migração 0004 no D1 e publique o Worker atualizado.
2. Gere um token aleatório de 32 bytes em hexadecimal, por exemplo, com `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Cadastre o mesmo valor como secret privado `GUESTBOOK_NOTIFICATION_TOKEN` do Worker (`bunx wrangler secret put GUESTBOOK_NOTIFICATION_TOKEN --config wrangler.local.jsonc`). Se já recebeu um arquivo local ignorado com o token, utilize aquele valor.
3. Acesse [Google Apps Script](https://script.google.com/), crie um projeto independente privado e copie o conteúdo de [Code.gs](Code.gs) para o editor. Salve o projeto.
4. Em Configurações do projeto (engrenagem), adicione três **Propriedades do script**:

   | Nome | Valor |
   |---|---|
   | GUESTBOOK_API_URL | URL HTTPS base do seu Worker, sem /admin |
   | GUESTBOOK_NOTIFICATION_TOKEN | Mesmo token privado do Worker |
   | GUESTBOOK_NOTIFICATION_EMAIL | Seu endereço Gmail |

5. No editor, selecione `checkGuestbookNotifications` e execute uma vez. Autorize as permissões solicitadas pelo Google. A primeira execução inclui pendências já existentes. Sem pendências, ela termina sem enviar e-mail.
6. Selecione `installHourlyNotifications` e execute uma vez para criar o acionador de uma hora. Confira a página Acionadores (ícone de relógio). O intervalo é aproximado, gerenciado pelo Google.
7. Para desativar, remova o acionador na página Acionadores ou retire o secret do Worker. Para rotacionar a chave, atualize os dois serviços.

O cursor fica salvo automaticamente em GUESTBOOK_NOTIFICATION_CURSOR; não configure esse campo manualmente. O e-mail contém apenas a contagem de novas pendências e o link para o painel Access. O token tem acesso somente ao resumo agregado. Mantenha o projeto Apps Script privado.

## Operação

- Uma consulta por hora, aproximadamente 24 requisições ao Worker por dia. Com uma conta Gmail pessoal, o limite atual de envio pelo MailApp é 100 destinatários/dia ([quotas do Google](https://developers.google.com/apps-script/guides/services/quotas)).
- Uma única notificação por verificação, quando há novidades. Mensagens aprovadas ou rejeitadas antes da consulta são ignoradas.
- O cursor é salvo somente após envio bem-sucedido ou quando não há mensagem a notificar. Falhas no envio mantêm as pendências para a próxima verificação.
- A sequência do D1 impede perda de envios concorrentes e o bloqueio do Apps Script evita concorrência entre acionador e execução manual. Uma interrupção rara entre enviar o e-mail e salvar o cursor pode gerar uma repetição.
- A API pública e o painel Access continuam funcionando independentemente da integração. A requisição não inclui o conteúdo das mensagens nem pode aprovar, rejeitar ou editar nada.


## Little Things About Me — Um brinde da casa

A versão atual do mesmo arquivo `Code.gs` inclui o envio de pedidos de recompensa. O acionador existente `checkGuestbookNotifications` também executa `checkRewardNotifications` a cada hora. As três propriedades do Guestbook e o cursor de moderação permanecem válidos.

1. Aplique a migração 0005 e publique a atualização no Worker existente, se ainda não estiverem publicadas.
2. Em PowerShell, dentro de `worker/`, gere uma chave de 32 bytes aleatórios e registre-a no Worker. O seguinte comando copia o valor para a área de transferência sem imprimi-lo:

   ```powershell
   $rewardToken = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
   $rewardToken | bunx wrangler secret put REWARD_NOTIFICATION_TOKEN --config wrangler.local.jsonc
   if ($LASTEXITCODE -eq 0) { Set-Clipboard -Value $rewardToken }
   ```

3. Abra o projeto privado do Apps Script do Coffee Break e substitua o conteúdo de `Code.gs` pela versão atual deste repositório. Salve. No menu **Configurações do projeto → Propriedades do script**, acrescente `REWARD_NOTIFICATION_TOKEN`, colando o valor copiado. Preserve as propriedades existentes. Nunca coloque a chave no código, na Vercel ou em mensagens de chat.
4. Execute manualmente `checkRewardNotifications` e confirme que a execução é concluída. Se não houver pedidos, nenhum e-mail será enviado. O acionador de uma hora, já instalado, continua funcionando. Após um resgate de teste, execute essa função novamente para entrega imediata.

O Worker registra as categorias individualmente por identificador aleatório do navegador e exige as três antes de aceitar um pedido. O Turnstile existente precisa validar a action `reward_submit`. A API pública é limitada por IP, rejeita conteúdo inválido e há um teto global de 25 resgates por dia UTC. Apenas a chave da recompensa pode consultar a fila privada. Não há envio automático ao e-mail informado pelo visitante.

O MailApp envia ao mesmo Gmail configurado no Guestbook, com o e-mail de contato, texto, horário e referência. Depois da confirmação de entrega, o Worker remove o e-mail e o pedido da tabela ativa, preservando o identificador do resgate para impedir duplicidades. Se a confirmação falhar, `REWARD_DELIVERED_ID` permite retomar a confirmação sem reenviar o e-mail. Uma interrupção no intervalo entre MailApp e a gravação dessa propriedade pode ocasionar uma repetição rara.

O progresso persiste no navegador, incluindo resgates já feitos. Um visitante que limpe os dados do navegador ou use outro perfil pode gerar um novo identificador. É possível simular cliques programaticamente. O Turnstile, a validação no servidor e os limites de envio reduzem o abuso, mas não comprovam propriedade do e-mail ou que os cliques foram humanos. O pedido é texto livre, sem compromisso de atendimento.
