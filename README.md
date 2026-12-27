# Coffee Break ☕

[Visite o Coffee Break](https://coffee-break-ebon-nu.vercel.app/) · [Rodar localmente](#como-rodar) · [Configurar serviços](#configuração-dos-serviços) · [Personalizar o currículo](#como-personalizar-o-currículo)

Meu portfólio fica em uma cafeteria 3D. Modelei no Blender o lugar onde eu gostaria de fazer uma pausa para o café. O jornal na mesa conta minha trajetória profissional, os diplomas mostram minha formação e o computador reúne minhas habilidades.

Explore os objetos que brilham ou abra o **Menu** para ir direto ao que procura. Cada seção visitada ganha uma marca de giz na lousa. Você pode voltar a qualquer uma delas, mesmo depois que o brilho desaparecer.

O currículo está disponível em **português, espanhol latino-americano, inglês e japonês**. Use o seletor no Menu ou no topo de uma seção para trocar de idioma sem sair da leitura. O site começa em português e guarda sua escolha no navegador quando o armazenamento está disponível.

## Um café a qualquer hora

A cafeteria acompanha o horário local do seu aparelho. De manhã, a luz entra inclinada. Ao longo do dia, o feixe atravessa as mesas, muda de direção e perde força quando passam nuvens. À noite, a luz azulada da lua contrasta com o interior iluminado pelas lanternas. As folhas se movem com a brisa e pétalas da cerejeira pousam no balcão e no piso.

Quer ver como esse mesmo cantinho fica doze horas depois? Toque no **sol ou na lua** no canto inferior direito. Se forem 18h47, você verá a cafeteria às 06h47. Toque de novo para voltar ao horário automático. O relógio continua andando nos dois modos.

## Coffee Break Radio

Procure o **rádio na mesa redonda perto da estante**, ao lado da xícara e do vaso de flores. Toque nele para aproximar a câmera e abrir a estação, ou use **Classic Radio** no alto da tela. Enquanto a música toca, pequenas notas douradas e brancas saem do rádio.

- Veja a capa e o artista, pause, avance, volte ou arraste a barra de progresso.
- Abra a fila para escolher entre 118 faixas. A ordem começa aleatória e pode ser alterada pelo botão de embaralhar.
- Feche o painel e continue explorando ou lendo o currículo com a música de fundo.
- Use o **alto-falante** para silenciar tudo sem perder o andamento da faixa. Para parar no ponto atual, use a pausa da rádio.

Com a mídia configurada, a música tenta começar quando a cafeteria fica pronta. Se o navegador pedir uma interação, toque na cena ou use o botão de reprodução. Você também pode consultar a [playlist original](https://music.youtube.com/playlist?list=PLYcMfEx1O5bCqQrbSKg396YgjFjIVRl0D).

## Onde encontrar cada seção

| Seção | Objeto na cafeteria |
| --- | --- |
| Sobre mim | Cavalete na entrada |
| Experiência | Jornal na mesa |
| Formação | Diplomas na parede |
| Habilidades | Monitor na escrivaninha |
| Idiomas | Livros na estante |
| Contato | Terminal e caixa registradora |
| Projetos | Mural de fotos com descrições, tecnologias e links para os projetos |
| Guestbook | Caixa de cartões na mesa pequena próxima à entrada |

Em **Formação**, você também pode praticar japonês com o Yo!, consultar o código do CeuEscuro.UI e assistir ao meu curta em 3D.

## Guestbook

Abra a caixa de cartões na entrada da cafeteria ou escolha Guestbook no Menu. Você pode escrever mensagens de até 450 caracteres e responder a mensagens publicadas. Mensagens e respostas passam por moderação manual; a confirmação de envio não significa publicação imediata.

O mural é carregado sob demanda, tem paginação de 20 mensagens ou respostas e permite atualização manual. A API e a administração são mantidas no pacote [worker](worker/README.md); o frontend usa `VITE_GUESTBOOK_API_URL` e a site key pública configurada em `VITE_TURNSTILE_SITE_KEY`.

## Como explorar

### Celular e tablet

| Gesto | Ação |
| --- | --- |
| Toque em um objeto | Abre a seção, aproxima o mural ou abre o rádio |
| Arraste com um dedo | Desloca a câmera sem girar a cena |
| Aproxime ou afaste dois dedos | Diminui ou aumenta o zoom no ponto entre os dedos |
| Gire dois dedos como se girasse um botão | Gira a câmera ao redor da cena |
| Deslize dois dedos juntos para cima ou para baixo | Inclina a câmera |

Dentro de uma seção, deslize o texto para continuar lendo. Os gestos da câmera funcionam sobre a cafeteria.

### Mouse e teclado

| Controle | Ação |
| --- | --- |
| Clique em um objeto | Seleciona o objeto |
| Arraste com o botão esquerdo | Gira a câmera |
| Arraste com o botão direito ou Shift + botão esquerdo | Desloca a câmera |
| Use a roda do mouse | Aproxima ou afasta o detalhe sob o cursor |
| Tab e Shift + Tab | Percorrem os controles |
| Enter ou Espaço | Ativa o botão em foco |
| Esc | Fecha a janela aberta ou volta da aproximação do mural |

O zoom vai de 0,88× a 80×. Para voltar ao enquadramento inicial, escolha **Menu → Vista geral**. Fechar o Menu sem escolher uma seção recupera a vista anterior.

Se a navegação estiver pesada, ative **Econômico** no Menu. Ele reduz a resolução interna e suspende os efeitos ambientais em repouso. A câmera também respeita a preferência de movimento reduzido do sistema.

## Como rodar

Para explorar a cafeteria, abrir o currículo e trocar de idioma, basta instalar o frontend. Os [modelos 3D](public/models) e os mapas de iluminação já estão no repositório. Você pode começar sem Blender, conta na Cloudflare ou arquivo de ambiente.

Use Git, [Node.js](https://nodejs.org/) e [Bun](https://bun.sh/). O projeto foi testado com Node.js 24.18.0 e Bun 1.4.3. O Bun instala as dependências e executa os scripts. O Node.js executa as ferramentas de desenvolvimento.

```sh
git clone https://github.com/Beyaexe/Coffee-Break.git
cd Coffee-Break
bun install --frozen-lockfile
bun run dev
```

Abra a URL que o Vite mostrar no terminal, normalmente [http://localhost:5173](http://localhost:5173). Espere a cena aparecer e abra **Menu → Projetos**. Você deve ver Yo!, Campo Minado e Connect Student. Use **Esc** para fechar e **Menu → Vista geral** para voltar ao enquadramento inicial. Encerre o servidor com **Ctrl+C**.

O 3D requer um navegador com WebGL 2 e aceleração gráfica. Se a inicialização gráfica falhar, abra o currículo pelo **Menu**. Sem os serviços opcionais, a rádio fica sem áudio, o Guestbook indica indisponibilidade e o resgate online fica inativo.

### Conferir o build

Na raiz do repositório, execute os comandos abaixo em ordem. O build verifica os tipos do frontend e gera os arquivos estáticos em `dist/`. O preview serve o último build em um endereço local, geralmente [http://localhost:4173](http://localhost:4173).

```sh
bun run lint
bun run build
bun run preview
```

### Testar no celular

Para uma primeira conferência, abra o modo de dispositivo nas ferramentas de desenvolvedor do navegador. Em um celular físico, use a [versão publicada](https://coffee-break-ebon-nu.vercel.app/) ou uma instalação própria com HTTPS confiável. O aplicativo chama `crypto.randomUUID()` ao iniciar. Um endereço HTTP com o IP do computador na rede local pode deixar essa função indisponível e impedir a abertura da página. No celular, `localhost` aponta para o próprio aparelho.

## Configuração dos serviços

Para ativar uma integração, copie [.env.example](.env.example) para `.env.local` na raiz do projeto. Preencha apenas os campos que vai usar. O Git ignora o arquivo local. Reinicie o Vite após editar as variáveis. Para o preview ou a publicação, gere um novo build.

| Variável do frontend | Valor esperado | O que habilita |
| --- | --- | --- |
| `VITE_RADIO_BASE` | URL da pasta pública de mídia, como `https://media.example.com/` | Rádio e sons ambientes |
| `VITE_GUESTBOOK_API_URL` | URL base do Worker, sem `/messages` | Leitura do Guestbook e comunicação com a API de descobertas |
| `VITE_TURNSTILE_SITE_KEY` | Chave pública do widget Turnstile correspondente ao Worker | Verificação dos formulários de mensagem e resgate |

O frontend aceita HTTPS e, durante `bun run dev`, HTTP em `localhost`, `127.0.0.1` ou `[::1]`. Use URLs sem credenciais, parâmetros de consulta ou fragmentos. O build de produção exige HTTPS para essas duas URLs, inclusive ao usar `bun run preview`.

**Tudo que começa com `VITE_` fica visível no navegador.** Guarde a chave secreta do Turnstile e os tokens privados em `worker/.dev.vars` no desenvolvimento e nos secrets do Worker em produção.

### Rádio e ambiente

O repositório inclui o [catálogo](src/components/Scene/playlist.json). Hospede os arquivos de mídia que você tem autorização para distribuir em um servidor acessível pelo navegador. Os campos `src` e `cover` são relativos a `VITE_RADIO_BASE`. Por exemplo, a primeira entrada usa `tracks/001.m4a` e `covers/001.webp`. Para usar seu próprio acervo, ajuste os caminhos e metadados do catálogo e refaça o build.

Os sons da cena seguem os nomes de [ambience.ts](src/components/Scene/ambience.ts), como `sounds/ambience/wall-clock-soft.m4a` e `sounds/effects/` com o mesmo sufixo `-soft.m4a`. Confira se o servidor permite a leitura pela origem do site e aceita requisições de intervalo para avançar na faixa.

### Guestbook local em modo de leitura

O [Worker](worker/README.md) tem dependências e banco próprios. Para testar o mural vazio, mantenha o frontend em um terminal e abra outro na raiz do repositório. O Wrangler aplica as migrações em um D1 local e mantém os envios desativados por padrão.

```sh
cd worker
bun install --frozen-lockfile
bunx wrangler d1 migrations apply DB --local
bun run dev
```

Abra [http://localhost:8787/messages](http://localhost:8787/messages) e confira se a resposta contém `messages` e `nextCursor`. Se o Wrangler indicar outra porta, ajuste a URL. No `.env.local` da raiz, defina a base da API e reinicie apenas o frontend.

```dotenv
VITE_GUESTBOOK_API_URL=http://localhost:8787
```

Abra **Menu → Guestbook**. Em um banco recém-criado, a lista estará vazia. Se a API responder no navegador e o mural exibir erro 403, confira se `ALLOWED_ORIGINS` no Worker contém a origem exata do frontend, incluindo protocolo e porta. O padrão é `http://localhost:5173`. Se precisar ajustar a origem localmente, copie [worker/.dev.vars.example](worker/.dev.vars.example) para `worker/.dev.vars`, edite o valor e reinicie o Worker.

Para verificar os tipos e executar os testes locais da API, use um terminal em `worker/` com as dependências instaladas.

```sh
bun run typecheck
bun test
```

### Envios, moderação e recompensa

Para receber mensagens, configure o Turnstile no frontend e no Worker e ative `GUESTBOOK_WRITES=enabled` no Worker. As mensagens aguardam aprovação no painel protegido pelo Cloudflare Access. A recompensa também precisa de `REWARD_NOTIFICATION_TOKEN` privado para registrar o progresso remoto e aceitar pedidos.

Siga o [guia do Worker](worker/README.md) para configurar o D1, as origens permitidas, o Turnstile e o painel. A [integração com Google Apps Script](worker/integrations/google-apps-script/README.md) envia os avisos de moderação e entrega os pedidos privados por e-mail.

### Publicar o frontend

Na Vercel, selecione a raiz do repositório, use `bun install --frozen-lockfile` para instalar, `bun run build` para compilar e `dist` como diretório de saída. Configure as variáveis públicas antes do build. Se usar a API, inclua a origem publicada em `ALLOWED_ORIGINS` e cadastre o hostname do site no Turnstile. A publicação do Worker é independente.

Para mídia pública em produção, prefira um domínio próprio com cache e proteção contra abuso. Disponibilize apenas os objetos destinados à leitura pública.

## Como personalizar o currículo

Comece por **Sobre mim** e **Contato**. Com `bun run dev` em execução, salve as alterações e abra as duas seções pelo Menu. Confira também os botões no fim de **Sobre mim**, que usam os mesmos contatos.

| O que você quer mudar | Arquivo | O que procurar |
| --- | --- | --- |
| Apresentação e contatos | [profile.ts](src/components/Scene/profile.ts) | Edite `contacts` para trocar LinkedIn, GitHub e e-mail. Em `copy`, atualize `About` e `contactIntro` nos quatro idiomas. |
| Nome, cidade e habilidades | [Resume.tsx](src/components/Scene/Resume.tsx) | Procure pelo nome e pela cidade exibidos em **Contato**. Revise também as tecnologias e descrições de **Habilidades**. |
| Experiência e formação | [timeline.ts](src/components/Scene/timeline.ts) | Atualize `Experience` e `Education`, incluindo datas, instituições e links. A função `tr` recebe os textos em português, espanhol latino-americano, inglês e japonês, nessa ordem. |
| Projetos | [Projects.tsx](src/components/Scene/Projects.tsx) | Troque os títulos, anos, imagens, descrições, ferramentas, contribuições e links para os sites e repositórios. |
| Histórias e recompensa | [littleThingsContent.ts](src/components/Scene/littleThingsContent.ts) e [Reward.tsx](src/components/Scene/Reward.tsx) | Personalize as três histórias e o convite que aparece ao concluir as descobertas. Revise o que você deseja oferecer antes de ativar o resgate. |
| Título e ícone da aba | [index.html](index.html) e [favicon.svg](public/favicon.svg) | Edite `<title>` e substitua o ícone pelo seu. |
| Cenário e rádio 3D | [public/models](public/models) | Para mudar apenas o currículo, mantenha os modelos. Se editar a cena, preserve os nomes dos objetos interativos e confira os perfis desktop, celular e recuperação. |

### Antes de publicar sua versão

- Confira os textos em português (`pt-BR`), espanhol latino-americano (`es-419`), inglês (`en`) e japonês (`ja`). Abra **Formação**, **Projetos** e **Contato** e teste cada link.
- Revise as imagens, os arquivos para download e os links do README, inclusive o endereço da demonstração no topo.
- Configure seus próprios serviços seguindo o [guia de configuração](#configuração-dos-serviços). O [arquivo de exemplo](.env.example) vem com os campos vazios. Se for usar apenas a cafeteria e o currículo, pode pular essa configuração.
- Execute `bun run lint`, `bun run build` e `bun run preview`. Confira a versão final em uma janela estreita e outra larga.

## Permissão de reutilização

Autorizo você a copiar, modificar, redistribuir e publicar o código, os modelos 3D, as imagens e os textos de minha autoria deste repositório, inclusive para criar e publicar seu próprio currículo ou portfólio 3D.

Substitua meus dados pessoais, experiências e contatos pelos seus ao apresentar seu currículo. Os materiais de terceiros, como bibliotecas, marcas, músicas e capas de álbuns, seguem as permissões dos respectivos titulares.

## Como foi feito

O projeto usa React, TypeScript, Three.js e Vite. O React cuida do currículo e dos diálogos. O Three.js controla a câmera ortográfica, os materiais, a iluminação e a seleção dos objetos. Com a câmera parada, a cena reutiliza imagens do fundo para animar a luz, as folhas e as pétalas.

A cena foi modelada no Blender. O aplicativo escolhe um dos três modelos otimizados da v029 em [public/models](public/models) para desktop, celular ou recuperação gráfica. O rádio da v028 é compartilhado entre os perfis. A iluminação, os feixes e as animações ganham vida no navegador.

A rádio usa o player de áudio do navegador. As músicas e capas vêm do Cloudflare R2 conforme você explora a fila. O [catálogo](src/components/Scene/playlist.json) acompanha o aplicativo e a reprodução continua independente da câmera.

### Descobertas e recompensa

*Little Things About Me* reúne três histórias escondidas, cada uma com seu próprio diálogo em português, espanhol latino-americano, inglês e japonês. Objetos do mesmo tema compartilham uma categoria. O contador aparece após a primeira descoberta, pode ser recolhido e salva o estado no navegador. A recompensa abre ao fechar a última história e pode ser reaberta pelo contador.

O Guestbook e a recompensa usam o mesmo Cloudflare Worker, D1 e widget Turnstile, com ações de verificação separadas. O Worker registra as descobertas por identificador anônimo do navegador, valida o formato dos campos e o Turnstile e aceita um resgate por identificador. Há limites por rota e um teto diário para a recompensa. A API pública retorna apenas o estado do resgate. O e-mail e o pedido ficam em uma fila acessível por uma rota privada e autenticada.

O mesmo acionador horário do Apps Script consulta as pendências de moderação e os pedidos. O Guestbook recebe um resumo, enquanto cada resgate gera um e-mail privado. Após a confirmação de entrega, o Worker remove o contato e o texto da tabela ativa do D1 e conserva o registro do resgate para evitar repetição. Veja [as rotas e a configuração do Worker](worker/README.md) e [a integração com o Apps Script](worker/integrations/google-apps-script/README.md).

### Animações e chuva

`animation.ts` mantém o tempo ativo da cena, separado das transições de câmera e da cadência de apresentação. `motion.ts` coordena os quadros e limita a frequência no mobile. O renderizador usa a cena completa durante interação e reaproveita o fundo e sua profundidade em repouso. Medir esses dois caminhos separadamente ajuda a distinguir custo de renderização de irregularidade na entrega dos quadros.

A chuva tem duas camadas em `rain.mjs`. O vidro usa uma máscara procedural, e o chuvisco exterior usa quadriláteros instanciados que caem pelo shader a partir do tempo ativo. A profundidade da cena ou do cache mantém o chuvisco atrás dos objetos opacos. A largura das gotas é calibrada por perfil, com maior reforço no mobile.

<details>
<summary>Onde encontrar cada parte do projeto</summary>

Os arquivos ficam em [src/components/Scene](src/components/Scene).

| Arquivo | Responsabilidade |
| --- | --- |
| Experience.tsx | Carregamento, idioma e recuperação do contexto gráfico |
| CoffeeBreak.tsx, Panel.tsx e panel.css | Menu, diálogos e controles |
| Resume.tsx, profile.ts e timeline.ts | Currículo, traduções e contatos |
| navigation.mjs e touch.mjs | Câmera, enquadramentos, gestos e seleção |
| discovery.mjs | Destaques e marcas de visita |
| renderer.mjs, rig.json e coffee.mjs | Renderização, luzes, materiais e organização das malhas |
| Period.tsx, usePeriod.ts e windowLight.mjs | Horário local, sol, lua, nuvens e sombras por direção |
| animation.ts, motion.ts e backdrop.mjs | Tempo ativo, cadência de apresentação e reaproveitamento do fundo |
| rain.mjs, foliage.mjs, sakura.mjs e petals.mjs | Chuva, brisa e pétalas |
| LittleThings.tsx, littleThingsContent.ts e storyDiscovery.ts | Histórias pessoais, traduções e progresso local |
| DiscoveryCounter.tsx, Reward.tsx e rewardApi.ts | Contador, resgate e integração com o Worker |
| AudioManager.tsx, channels.ts, sound.ts e Mute.tsx | Áudio persistente e silêncio geral |
| NativeRadio.tsx, radioQueue.ts e radio3d.mjs | Player, fila, visor e notas musicais |

Em [touch.mjs](src/components/Scene/touch.mjs), `touchProfile = 'map'` ativa os gestos descritos acima. Para restaurar a órbita com um dedo e o deslocamento com dois, use `'orbit'` e recompile. O perfil de toque não altera o mouse ou o teclado.

Ao trocar o modelo, preserve os nomes dos objetos interativos. Ao atualizar o Three.js, confira os materiais na mesma vista, pois parte do acabamento depende dos shaders da biblioteca.

</details>
