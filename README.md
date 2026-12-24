# Coffee Break ☕

[Visite o Coffee Break](https://coffee-break-ebon-nu.vercel.app/)

Meu portfólio fica em uma cafeteria 3D. Modelei no Blender o lugar onde eu gostaria de fazer uma pausa para o café. O jornal na mesa conta minha trajetória profissional, os diplomas mostram minha formação e o computador reúne minhas habilidades.

Explore os objetos que brilham ou abra o **Menu** para ir direto ao que procura. Cada seção visitada ganha uma marca de giz na lousa. Você pode voltar a qualquer uma delas, mesmo depois que o brilho desaparecer.

O currículo está disponível em **português, inglês e japonês**. Use o seletor no Menu ou no topo de uma seção para trocar de idioma sem sair da leitura. O site começa em português e guarda sua escolha no navegador quando o armazenamento está disponível.

## Um café a qualquer hora

A cafeteria acompanha o horário local do seu aparelho. De manhã, a luz entra inclinada. Ao longo do dia, o feixe atravessa as mesas, muda de direção e perde força quando passam nuvens. À noite, a luz azulada da lua contrasta com o interior iluminado pelas lanternas. As folhas se movem com a brisa e pétalas da cerejeira pousam no balcão e no piso.

Quer ver como esse mesmo cantinho fica doze horas depois? Toque no **sol ou na lua** no canto inferior direito. Se forem 18h47, você verá a cafeteria às 06h47. Toque de novo para voltar ao horário automático. O relógio continua andando nos dois modos.

## Coffee Break Radio

Procure o **rádio na mesa redonda perto da estante**, ao lado da xícara e do vaso de flores. Toque nele para aproximar a câmera e abrir a estação, ou use **Classic Radio** no alto da tela. Enquanto a música toca, pequenas notas douradas e brancas saem do rádio.

- Veja a capa e o artista, pause, avance, volte ou arraste a barra de progresso.
- Abra a fila para escolher entre 118 faixas. A ordem começa aleatória e pode ser alterada pelo botão de embaralhar.
- Feche o painel e continue explorando ou lendo o currículo com a música de fundo.
- Use o **alto-falante** para silenciar tudo sem perder o andamento da faixa. Para parar no ponto atual, use a pausa da rádio.

A música tenta começar quando a cafeteria fica pronta. Se o navegador pedir uma interação, toque na cena ou use o botão de reprodução. Você também pode consultar a [playlist original](https://music.youtube.com/playlist?list=PLYcMfEx1O5bCqQrbSKg396YgjFjIVRl0D).

## Onde encontrar cada seção

| Seção | Objeto na cafeteria |
| --- | --- |
| Sobre mim | Cavalete na entrada |
| Experiência | Jornal na mesa |
| Formação | Diplomas na parede |
| Habilidades | Monitor na escrivaninha |
| Idiomas | Livros na estante |
| Contato | Terminal e caixa registradora |
| Projetos | Mural com sete fotos. Por enquanto, a câmera aproxima o mural sem abrir uma seção de texto. |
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

Uso o Bun. Na pasta do projeto, execute

```sh
bun install
bun run dev
```

Abra o endereço indicado pelo Vite, geralmente [localhost:5173](http://localhost:5173). A cafeteria precisa de WebGL 2 e aceleração gráfica. Se o 3D falhar ao iniciar, o currículo continua acessível pelo Menu.

Para conferir a versão de produção localmente, execute

```sh
bun run lint
bun run build
bun run preview
```

Para testar pelo celular, conecte o computador e o aparelho à mesma rede privada. Depois do build, rode `bun run preview --host 0.0.0.0` e abra no celular o endereço de rede indicado pelo Vite. Use apenas uma rede de confiança e encerre o servidor com Ctrl+C ao terminar. O endereço localhost no celular aponta para o próprio aparelho.

## Configuração dos serviços

Copie o arquivo `.env.example` para `.env.local` e preencha os valores da sua instalação. O arquivo local é ignorado pelo Git.

- `VITE_RADIO_BASE` — URL HTTPS pública do seu bucket de mídia (ou servidor HTTP local durante desenvolvimento). Mantenha o catálogo em `src/components/Scene/playlist.json` com caminhos relativos e disponibilize os respectivos arquivos em `tracks/`, `covers/`, `sounds/ambience/` e `sounds/effects/`. A cena e o currículo funcionam mesmo sem mídia configurada.
- `VITE_GUESTBOOK_API_URL` e `VITE_TURNSTILE_SITE_KEY` — URL HTTPS completa do Worker compartilhado pelo Guestbook e pela recompensa, e site key pública do Turnstile. Consulte [a instalação do Worker](worker/README.md).

Ao publicar na Vercel, configure os valores equivalentes nas variáveis de ambiente do projeto e execute um novo build. Todas as variáveis `VITE_` são públicas no código entregue ao navegador. Nunca coloque tokens de acesso, chaves R2 privadas ou o segredo Turnstile nesses campos. As credenciais privadas ficam nos secrets do Worker.

Para uso público em produção, prefira um domínio de mídia próprio no Cloudflare, com cache e proteção contra abuso; mantenha apenas objetos destinados à leitura pública no bucket. O endereço público de mídia é acessível ao navegador e não deve servir como credencial.

## Como foi feito

O projeto usa React, TypeScript, Three.js e Vite. O React cuida do currículo e dos diálogos. O Three.js controla a câmera ortográfica, os materiais, a iluminação e a seleção dos objetos. Com a câmera parada, a cena reutiliza imagens do fundo para animar a luz, as folhas e as pétalas.

A cena foi modelada no Blender. O aplicativo escolhe um dos três modelos otimizados da v029 em [public/models](public/models) para desktop, celular ou recuperação gráfica. O rádio da v028 é compartilhado entre os perfis. A iluminação, os feixes e as animações ganham vida no navegador.

A rádio usa o player de áudio do navegador. As músicas e capas vêm do Cloudflare R2 conforme você explora a fila. O [catálogo](src/components/Scene/playlist.json) acompanha o aplicativo e a reprodução continua independente da câmera.

### Descobertas e recompensa

*Little Things About Me* reúne três histórias escondidas, cada uma com seu próprio diálogo em português, inglês e japonês. Objetos do mesmo tema compartilham uma categoria. O contador aparece após a primeira descoberta, pode ser recolhido e salva o estado no navegador. A recompensa abre ao fechar a última história e pode ser reaberta pelo contador.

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
