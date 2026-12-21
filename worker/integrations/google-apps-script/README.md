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
