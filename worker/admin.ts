export function adminPage() {
  const nonce = crypto.randomUUID()

  return new Response(
    `
<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Guestbook · Moderação</title>
    <style nonce="${nonce}">
      :root {
        color-scheme: light;
        font:
          16px/1.5 system-ui,
          sans-serif;
        background: #f5efe5;
        color: #342a23;
      }
      body {
        max-width: 780px;
        margin: auto;
        padding: 24px 16px 48px;
      }
      h1 {
        font:
          700 2rem Georgia,
          serif;
        margin: 0 0 20px;
      }
      h2 {
        font-size: 1rem;
        margin: 0;
      }
      .filters,
      .actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        align-items: center;
      }
      button,
      select,
      textarea {
        font: inherit;
        border: 1px solid #ac9280;
        border-radius: 8px;
        padding: 10px;
        background: #fffaf3;
        color: inherit;
      }
      button {
        cursor: pointer;
        min-height: 44px;
      }
      button:disabled {
        opacity: 0.5;
        cursor: default;
      }
      button:focus-visible,
      select:focus-visible,
      textarea:focus-visible {
        outline: 3px solid #8b5b3f;
        outline-offset: 2px;
      }
      .primary {
        background: #744b35;
        color: #fff;
        border-color: #744b35;
      }
      article {
        background: #fffbf5;
        border: 1px solid #d8c9b8;
        border-radius: 12px;
        padding: 16px;
        margin: 12px 0;
      }
      article h2,
      article summary {
        overflow-wrap: anywhere;
      }
      .meta {
        font-size: 0.85rem;
        color: #69594d;
        overflow-wrap: anywhere;
      }
      .body {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        margin: 12px 0;
      }
      textarea {
        display: block;
        width: 100%;
        box-sizing: border-box;
        min-height: 100px;
        margin: 8px 0;
      }
      #more {
        margin-top: 8px;
      }
      #status {
        min-height: 1.5em;
        margin: 12px 0;
      }
      [hidden] {
        display: none !important;
      }
    </style>
  </head>
  <body>
    <h1>Guestbook · Moderação</h1>
    <div class="filters">
      <label for="filter">Mensagens</label
      ><select id="filter">
        <option value="pending">Em análise</option>
        <option value="approved">Publicadas</option>
        <option value="rejected">Rejeitadas</option></select
      ><button id="reload">Atualizar</button>
    </div>
    <p id="status" role="status" aria-live="polite"></p>
    <main id="list"></main>
    <button id="more" hidden>Carregar mais</button>
    <script nonce="${nonce}">
      const filter = document.querySelector('#filter'),
        list = document.querySelector('#list'),
        status = document.querySelector('#status'),
        more = document.querySelector('#more'),
        reload = document.querySelector('#reload')
      let cursor = null,
        busy = false

      function element(tag, value, cls) {
        const el = document.createElement(tag)

        el.textContent = value

        if (cls) el.className = cls

        return el
      }

      async function api(path, method = 'GET', data) {
        const response = await fetch(path, {
          method,
          headers: data ? { 'Content-Type': 'application/json' } : undefined,
          body: data ? JSON.stringify(data) : undefined,
          credentials: 'same-origin',
          cache: 'no-store',
        })

        if (!response.ok)
          throw new Error(
            response.status === 409
              ? 'A mensagem foi alterada ou a mensagem anterior precisa ser aprovada. Atualize a fila.'
              : 'Não foi possível completar a operação.',
          )

        return response.json()
      }

      function bindValidation(textarea) {
        textarea.addEventListener('input', () => {
          if (textarea.hasAttribute('aria-invalid') && textarea.value.trim()) {
            textarea.removeAttribute('aria-invalid')
            textarea.removeAttribute('aria-describedby')
            status.textContent = ''
          }
        })
      }

      function card(message) {
        const article = document.createElement('article')

        article.dataset.messageId = message.id

        async function refreshAfterAction(button, trigger = button) {
          const index = Array.from(list.children).indexOf(article)
          if (index < 0) return
          const label = trigger.textContent

          await load(false)
          if (document.activeElement !== document.body && document.activeElement !== button) return

          const cards = Array.from(list.children)
          const current = cards.find((item) => item.dataset.messageId === String(message.id))
          const next = current || cards[Math.min(index, cards.length - 1)]
          const same = current && Array.from(current.querySelectorAll('button')).find(
            (item) => item.textContent === label,
          )

          const destination = same || next?.querySelector('button:enabled') || reload

          destination.focus()
        }

        article.append(
          element('h2', message.name + (message.is_owner ? ' · Autor' : '')),
          element(
            'div',
            new Date(message.created_at).toLocaleString('pt-BR') +
              (message.parent_id ? ' · Resposta a ' + message.parent_id : ' · Mensagem') +
              ' · ' +
              message.id,
            'meta',
          ),
          element('p', message.body, 'body'),
        )

        if (message.parent_id) {
          const context = document.createElement('details')

          context.append(
            element('summary', 'Mensagem respondida · ' + (message.parent_name || 'indisponível')),
            element('p', message.parent_body || '', 'body'),
            element('div', message.parent_status || '', 'meta'),
          )
          article.append(context)
        }

        const actions = element('div', '', 'actions')

        article.append(actions)

        function action(label, task, primary = false) {
          const button = element('button', label, primary ? 'primary' : '')

          button.type = 'button'
          button.addEventListener('click', async () => {
            const buttons = article.querySelectorAll('button')

            buttons.forEach((item) => (item.disabled = true))
            status.textContent = 'Salvando…'

            try {
              await task()
              await refreshAfterAction(button)
            } catch (err) {
              status.textContent = err.message
              buttons.forEach((item) => (item.disabled = false))
            }
          })
          actions.append(button)
        }

        if (message.status !== 'approved')
          action(
            'Aprovar',
            () =>
              api('/admin/messages/' + message.id, 'PATCH', {
                status: 'approved',
                expectedStatus: message.status,
              }),
            true,
          )
        if (message.status !== 'rejected')
          action(message.status === 'approved' ? 'Retirar do mural' : 'Rejeitar', () =>
            api('/admin/messages/' + message.id, 'PATCH', {
              status: 'rejected',
              expectedStatus: message.status,
            }),
          )
        if (message.status === 'approved' && message.is_owner) {
          const edit = element('button', 'Editar resposta')

          actions.append(edit)
          edit.addEventListener('click', () => {
            edit.remove()
            const label = element('label', 'Editar resposta')
            const textarea = document.createElement('textarea')

            textarea.value = message.body
            bindValidation(textarea)
            label.append(textarea)
            article.append(label)
            textarea.focus()
            const save = element('button', 'Salvar edição', 'primary')

            article.append(save)
            save.addEventListener('click', async () => {
              if (!textarea.value.trim()) {
                textarea.setAttribute('aria-invalid', 'true')
                textarea.setAttribute('aria-describedby', 'status')
                status.textContent = 'Escreva uma resposta.'
                textarea.focus()

                return
              }

              save.disabled = true

              try {
                await api('/admin/messages/' + message.id + '/body', 'PATCH', {
                  body: textarea.value,
                  expectedBody: message.body,
                })
                await refreshAfterAction(save, edit)
              } catch (err) {
                status.textContent = err.message
                save.disabled = false
              }
            })
          })
        }
        if (message.status === 'approved') {
          const reply = element('button', 'Responder')

          actions.append(reply)
          reply.addEventListener('click', () => {
            reply.remove()
            const label = element('label', 'Sua resposta')
            const textarea = document.createElement('textarea')

            bindValidation(textarea)
            label.append(textarea)
            article.append(label)
            textarea.focus()
            const send = element('button', 'Publicar resposta', 'primary')

            article.append(send)
            send.addEventListener('click', async () => {
              if (!textarea.value.trim()) {
                textarea.setAttribute('aria-invalid', 'true')
                textarea.setAttribute('aria-describedby', 'status')
                status.textContent = 'Escreva uma resposta.'
                textarea.focus()

                return
              }

              send.disabled = true

              try {
                await api('/admin/messages/' + message.id + '/replies', 'POST', {
                  body: textarea.value,
                })
                await refreshAfterAction(send, reply)
              } catch (err) {
                status.textContent = err.message
                send.disabled = false
              }
            })
          })
        }

        return article
      }

      async function load(append) {
        if (busy) return

        busy = true
        filter.disabled = true
        reload.disabled = true
        more.disabled = true
        status.textContent = 'Carregando…'

        if (!append) {
          cursor = null
          list.replaceChildren()
        }

        try {
          const params = new URLSearchParams({ status: filter.value })

          if (cursor) params.set('cursor', cursor)

          const result = await api('/admin/messages?' + params)

          result.messages.forEach((message) => list.append(card(message)))
          cursor = result.nextCursor
          more.hidden = !cursor
          status.textContent = list.children.length ? '' : 'Nenhuma mensagem nesta fila.'
        } catch (err) {
          status.textContent = err.message
          more.hidden = true
        } finally {
          busy = false
          filter.disabled = false
          reload.disabled = false
          more.disabled = false
        }
      }

      filter.addEventListener('change', () => load(false))
      reload.addEventListener('click', () => load(false))
      more.addEventListener('click', () => load(true))
      load(false)
    </script>
  </body>
</html>
`,
    {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`,
        'Referrer-Policy': 'no-referrer',
        'X-Frame-Options': 'DENY',
      },
    },
  )
}
