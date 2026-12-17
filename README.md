# Coffee Break ☕

[Visite o Coffee Break](https://coffee-break-ebon-nu.vercel.app/)

Meu portfólio fica em uma cafeteria 3D. Modelei no Blender o lugar onde eu gostaria de fazer uma pausa para o café. O jornal na mesa conta minha trajetória profissional, os diplomas mostram minha formação e o computador reúne minhas habilidades.

Explore os objetos que brilham ou abra o **Menu** para ir direto ao que procura. Cada seção visitada ganha uma marca de giz na lousa. Você pode voltar a qualquer uma delas, mesmo depois que o brilho desaparecer.

O currículo está disponível em **português, inglês e japonês**. Use o seletor no Menu ou no topo de uma seção para trocar de idioma sem sair da leitura. O site começa em português e guarda sua escolha no navegador quando o armazenamento está disponível.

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

Em **Formação**, você também pode praticar japonês com o Yo!, consultar o código do CeuEscuro.UI e assistir ao meu curta em 3D.

## Como explorar

### Celular e tablet

| Gesto | Ação |
| --- | --- |
| Toque em um objeto | Abre a seção correspondente ou aproxima o mural |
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

## Como foi feito

O projeto usa React, TypeScript, Three.js e Vite. O React cuida do currículo e dos diálogos. O Three.js controla a câmera ortográfica, os materiais, a iluminação e a seleção dos objetos. Com a câmera parada, a cena reutiliza imagens do fundo para animar a luz, as folhas e as pétalas.

O arquivo [coffee-break.glb](public/models/coffee-break.glb) reúne as malhas e texturas, com Meshopt e WebP. Para ver a iluminação e os materiais como foram pensados, rode o projeto completo.

### Onde mexer

Os arquivos ficam em [src/components/Scene](src/components/Scene).

| Arquivo | Responsabilidade |
| --- | --- |
| Experience.tsx | Carregamento, idioma e recuperação do contexto gráfico |
| CoffeeBreak.tsx, Panel.tsx e panel.css | Menu, diálogos e controles |
| Resume.tsx, profile.ts e timeline.ts | Currículo, traduções e contatos |
| navigation.mjs e touch.mjs | Câmera, enquadramentos, gestos e seleção |
| discovery.mjs | Destaques e marcas de visita |
| renderer.mjs, rig.json e coffee.mjs | Renderização, luzes, materiais e organização das malhas |
| motion.ts, backdrop.mjs e windowLight.mjs | Animação, reaproveitamento do fundo e variação da luz externa |

Em [touch.mjs](src/components/Scene/touch.mjs), `touchProfile = 'map'` ativa os gestos descritos acima. Para restaurar a órbita com um dedo e o deslocamento com dois, use `'orbit'` e recompile. O perfil de toque não altera o mouse ou o teclado.

Ao trocar o modelo, preserve os nomes dos objetos interativos. Ao atualizar o Three.js, confira os materiais na mesma vista, pois parte do acabamento depende dos shaders da biblioteca.
