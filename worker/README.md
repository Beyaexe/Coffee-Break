# Guestbook API

Backend independente do frontend Vite. Worker TypeScript, banco D1 e Cloudflare Turnstile. O código não contém credenciais, IDs reais de banco ou endereços pessoais de implantação.

## Organização

- `index.ts` recebe a requisição pelo fetch nativo, aplica CORS e rate limiting e entrega a rota ao controller.
- `controllers/messages.ts` valida os parâmetros e o corpo das rotas públicas. `controllers/admin.ts` exige identidade Access e valida autorização e parâmetros das rotas administrativas.
- `services/messages.ts` contém regras de negócio, consultas parametrizadas e transações do D1. `services/security.ts` centraliza a autenticação Access e o Siteverify.
- `http.ts` define validação HTTP e respostas. `types.ts` define o ambiente e dados de submissão. A paleta compartilhada fica em `../shared/guestbookPalette.ts`.
- `admin.ts` renderiza o painel. `migrations/` define o banco e `test/` contém testes locais.
- `controllers/notifications.ts` e `services/notifications.ts` fornecem a leitura privada do resumo de moderação para o Apps Script.

O Bun é usado para dependências e testes. O runtime em produção é o Cloudflare Workers.

## Desenvolvimento local

Dentro de `worker/`:

```sh
bun install
bun run typecheck
bun test
bunx wrangler d1 migrations apply DB --local
bun run dev
```

O banco local é separado do remoto. Use `.dev.vars.example` como referência para criar `.dev.vars` (ignorado) e as [chaves oficiais de teste Turnstile](https://developers.cloudflare.com/turnstile/troubleshooting/testing/). Para integrar o formulário, configure uma widget real de teste com hostname localhost e action `guestbook_submit`, ou use a suíte com Siteverify simulado. Os testes executam as migrações e consultas em SQLite, incluindo transações, sem tocar no D1 remoto. O Worker nunca desabilita a validação real por variável de desenvolvimento.

## Instalação própria e implantação

1. Crie um banco D1 e copie `wrangler.jsonc` para `wrangler.local.jsonc` (ignorado). Nessa cópia, defina o nome do seu Worker existente, nome e ID do banco, namespaces de rate limiting exclusivos da conta e a lista `ALLOWED_ORIGINS`, separada por vírgulas. A origem deve ser o domínio completo, por exemplo `https://portfolio.example.com`; localhost apenas quando necessário.
2. Execute `bunx wrangler login` se ainda não estiver autenticado. Aplique as migrações com `bunx wrangler d1 migrations apply DB --config wrangler.local.jsonc --remote`. A primeira migração usa `IF NOT EXISTS` para adotar a tabela `messages` que já tiver sido criada com o esquema documentado; as outras criam índices e controles complementares. Nenhuma migração apaga mensagens.
3. Crie widget Turnstile com os hostnames exatos do frontend e cadastre a secret key com `bunx wrangler secret put TURNSTILE_SECRET_KEY --config wrangler.local.jsonc`. Nunca envie a secret key para a Vercel, ao frontend ou ao Git. Defina `GUESTBOOK_WRITES` como `enabled` quando a instalação estiver pronta; o exemplo mantém envios desabilitados por padrão.
4. Publique com `bunx wrangler deploy --config wrangler.local.jsonc`. O campo `name` deve corresponder ao Worker que será atualizado. Os previews ficam desabilitados. Na Vercel, use a URL completa `https://...workers.dev` e a site key pública do mesmo widget em `VITE_GUESTBOOK_API_URL` e `VITE_TURNSTILE_SITE_KEY`, respectivamente.

### Administração

Em Cloudflare Zero Trust, crie aplicação Access self-hosted para o hostname exato do Worker e o caminho `/admin` e seus subcaminhos, com política Allow para seu e-mail e MFA. Preserve a API pública em `/messages`. Copie a Application Audience (AUD) do Access e configure `ADMIN_ACCESS_AUD`, `ADMIN_EMAIL` e `ADMIN_DISPLAY_NAME` nas variáveis do Worker. Não inclua esses valores reais no template público. O Worker exige o contexto de Access autenticado, AUD correspondente e e-mail permitido; sem essas configurações o admin retorna 403. As operações de alteração verificam também a origem do navegador. Abra `https://<worker>/admin` após publicar.

O painel permite examinar a fila e o contexto da mensagem respondida, aprovar, rejeitar, retirar mensagens, responder como autor e editar as próprias respostas. Retirar uma mensagem rejeita as respostas públicas descendentes na mesma operação, para removê-las do mural. A republicação dessas respostas é uma decisão manual. Respostas de visitantes sempre entram em análise. O selo de autor é gerado somente pelo Worker autenticado.

## Contrato HTTP

| Método | Rota | Dados |
|---|---|---|
| GET | `/` | Verificação de disponibilidade |
| GET | `/messages?cursor=...` | Até 20 raízes aprovadas, `reply_count` limitado a 101 (101 significa 100+) |
| GET | `/messages/:id/replies?cursor=...` | Raiz pública e até 20 respostas aprovadas; 404 se a raiz foi retirada |
| POST | `/messages` | `{name, body, nameColor?, parentId?, submissionId, token}`; recebe HTTP 202 após salvar |
| GET | `/admin` | Painel protegido por Access |
| GET | `/admin/messages?status=pending&cursor=...` | Fila protegida |
| PATCH | `/admin/messages/:id` | `{status, expectedStatus}` |
| POST | `/admin/messages/:id/replies` | `{body}`; resposta pública do autor à mensagem aprovada |
| PATCH | `/admin/messages/:id/body` | `{body, expectedBody}`; edição autenticada de resposta do autor |

`nextCursor` nulo indica o fim da página, e deve ser enviado como query parameter codificado quando presente. Identificador de tentativa UUID deve ser reutilizado ao repetir o mesmo envio. Os tokens Turnstile devem ter action `guestbook_submit`; token válido é conferido no servidor com o hostname da origem permitida. Público recebe somente campos publicados e não recebe status de moderador ou identificadores de submissão. Strings devem ser renderizadas como texto. Nome de até 60 grafemas e corpo de até 450 grafemas; há limites independentes de bytes (1 KiB/16 KiB) e do JSON (32 KiB).

## Limites e operação

O rate limit de leitura é 60 chamadas por minuto e de escrita 6 tentativas por minuto por IP visto pela Cloudflare, aproximadamente por local da borda. Não são persistidos IPs. O banco impõe limite global de 1.000 novas submissões pendentes por dia UTC por trigger transacional, inclusive respostas. O hash de token consumido dura 10 minutos e é expurgado em envios subsequentes. `GUESTBOOK_WRITES=disabled` pausa envios preservando o mural. Consultas paginadas utilizam índices e nenhuma página retorna a conversa completa. As respostas HTTP não são armazenadas em cache neste estágio para que a retirada de conteúdo seja imediata; uma política de cache de leitura pública poderá ser medida posteriormente.

As notificações opcionais de moderação utilizam Gmail e Google Apps Script. A migração 0004 registra uma sequência estável para cada nova pendência. A rota GET /internal/notifications/pending?after=0 exige o secret GUESTBOOK_NOTIFICATION_TOKEN e retorna apenas pendingCount e nextCursor. O acionador do Google faz uma consulta por hora. Veja [configuração do Apps Script](integrations/google-apps-script/README.md). O painel funciona independentemente da integração. A interface React carrega o mural sob demanda.

A migração 0003 adiciona a cor opcional do nome. O POST aceita nameColor (inteiro de 0 a 7, padrão 0); as consultas públicas e de moderação retornam name_color. Execute as migrações antes de publicar o Worker e o frontend.

## Recompensa privada — Little Things About Me

A migração 0005 adiciona progresso anônimo e uma fila de resgates, separada das mensagens públicas. O mesmo Worker, D1, Turnstile e Apps Script são utilizados. A chave `REWARD_NOTIFICATION_TOKEN` deve ser configurada apenas no secret do Worker e nas propriedades privadas do Apps Script. Sem ela, o endpoint de resgate permanece indisponível. A chave do Guestbook continua restrita ao resumo de moderação.

| Método | Rota | Dados |
|---|---|---|
| POST | `/reward/progress` | `{browserId, category?}`; registra uma descoberta ou consulta elegibilidade/resgate sem dados pessoais |
| POST | `/reward/redeem` | `{browserId, email, body, token}`; exige três categorias, action `reward_submit` e retorna 202 |
| GET | `/internal/rewards/pending` | Até dez pedidos privados pendentes, autenticados pela chave da recompensa |
| POST | `/internal/rewards/ack` | `{id}`; confirmação idempotente, remove contato e conteúdo da tabela ativa |

A recompensa tem limite de 25 resgates por dia UTC, rate limiting específico por rota e proteção transacional contra reutilização de token e resgate repetido. Os pedidos não têm acesso público. O e-mail é validado sintaticamente e o texto tem até 1.500 grafemas e 16.000 bytes. Consulte a [atualização do Apps Script](integrations/google-apps-script/README.md#little-things-about-me--um-brinde-da-casa) para ativação e operação.
