# Coffee Break ☕

A ideia aqui é apresentar meu portfólio de uma forma um pouco diferente. Em vez de começar por uma lista de experiências e projetos, você chega a uma cafeteria. Uma visão particular minha do que seria um espaço aconchegante como cafeteria. Dá para explorar o ambiente, pegar o caminho mais curto pelo **Menu** ou simplesmente clicar no que chamar sua atenção.

O jornal na mesa leva à minha experiência profissional. O monitor, às minhas habilidades. Os cartões na parede levam aos projetos. E por aí vai.

Por enquanto, o foco é acertar a sensação de navegar pela cena, o visual e a performance em telas diferentes. O conteúdo definitivo do portfólio ainda vai entrar.

## Como rodar

Uso o Bun. Com o projeto aberto no terminal, rode

```sh
bun install
bun run dev
```

Abra o endereço indicado pelo Vite. Se estiver na porta padrão, basta acessar [localhost:5173](http://localhost:5173). O navegador precisa de WebGL 2 e aceleração gráfica disponível.

Para conferir a versão de produção localmente

```sh
bun run lint
bun run build
bun run preview
```

Para testar pelo celular, conecte o computador e o aparelho à mesma rede privada. Depois do build, rode `bun run preview --host 0.0.0.0` e abra no celular o endereço de rede que o Vite mostrar. Use apenas em uma rede de confiança e encerre o servidor com Ctrl+C quando terminar. O endereço localhost no celular aponta para o próprio aparelho.

## Como explorar

- Arraste com o botão esquerdo para girar ao redor da cena. No celular, use um dedo.
- Arraste com o botão direito ou com Shift e o botão esquerdo para deslocar a câmera. No celular, deslize dois dedos juntos.
- Aponte para o detalhe que quer explorar e use a roda do mouse. No celular, faça a pinça sobre ele. O zoom vai de 0,3× a 80×.
- Você pode interromper uma aproximação com um gesto e explorar livremente. Se perder a cena, abra **Menu → Vista geral**.
- Clique ou toque em um objeto. Se preferir, abra o **Menu** na parte inferior. A câmera vai até a lousa e você escolhe a seção.
- Fechar o Menu sem escolher outra seção mantém o enquadramento anterior. A seta de voltar recupera a vista de onde você saiu. **Vista geral** recupera o enquadramento inicial.
- Pelo teclado, use Tab, Enter e Esc. A câmera respeita a preferência de movimento reduzido do sistema.
- Se a navegação estiver pesada, ative **Econômico** no menu. Ele reduz a resolução interna sem trocar as texturas.

| Seção | Onde encontrar |
| --- | --- |
| Sobre mim | Cavalete na entrada |
| Experiência | Jornal na mesa |
| Formação | Diplomas na parede |
| Habilidades | Monitor |
| Idiomas | Livros empilhados na estante |
| Projetos | Sete cartões do mesmo mural |
| Contato | Caixa registradora |

## Como foi feito

Modelei a cafeteria no Blender. O ponto de partida foi um diorama com câmera ortográfica, iluminação quente e vários objetos que têm um motivo para estar ali. O desafio foi manter essa leitura no navegador sem precisar renderizar a cena o tempo todo.

O projeto usa React, TypeScript, Three.js e Vite. O React cuida da interface e do ciclo de vida da cena. O Three.js controla a câmera, os materiais, as luzes e a seleção dos objetos. A cena é redesenhada quando há interação, transição ou mudança de tamanho.

O arquivo [coffee-break.glb](public/models/coffee-break.glb) reúne as malhas e texturas, com Meshopt e WebP. Para ver a iluminação como foi pensada, rode o projeto completo. Abrir apenas o GLB em outro visualizador dá um resultado diferente.

### Onde mexer

Os arquivos da cena ficam em [src/components/Scene](src/components/Scene).

| Arquivo | Responsabilidade |
| --- | --- |
| Experience.tsx | Montagem do canvas, carregamento e erros |
| CoffeeBreak.tsx | Menu, seções e controles de navegação |
| navigation.mjs | Limites, enquadramentos, transições e seleção por clique ou toque |
| renderer.mjs e rig.json | Câmera inicial, luzes, sombras, materiais, reflexos e resolução |
| coffee.mjs | Agrupamentos, instâncias e nível de detalhe |

Ao trocar o modelo, preserve os nomes dos objetos interativos. Ao atualizar o Three.js, confira os materiais na mesma vista, porque parte do acabamento depende dos shaders da biblioteca.

## O que quero observar nos testes

A pessoa encontra o jornal sem ajuda? Consegue abrir os projetos e voltar sem se perder? Em uma tela menor, o menu cobre o que ela quer ver? Também quero conferir o tempo até a primeira interação, a precisão do toque e a estabilidade depois de alguns minutos em um celular real.
