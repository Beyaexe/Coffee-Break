import type { Locale } from './profile'

export const storyCategories = ['Anime', 'Gaming', 'Cinema'] as const
export type Category = (typeof storyCategories)[number]

export function isStory(page: string | null): page is Category {
  return page === 'Anime' || page === 'Gaming' || page === 'Cinema'
}
export type Story = {
  category: Category
  title: string
  subtitle: string
  paragraphs: string[]
  favorites: string[]
  note: string | string[]
}

const stories: Record<Locale, Record<Category, Omit<Story, 'category'>>> = {
  'pt-BR': {
    Anime: {
      title: 'Além da Grand Line',
      subtitle: 'ANIMES & MANGÁS',
      paragraphs: [
        'Assisto animes há muito, muito tempo. Lembro de acompanhar semanalmente as reviravoltas de Shingeki no Kyojin e a Guerra Ninja no mangá de Naruto, com direito a teorias e especulações no Facebook. Bons tempos.',
        'Gosto de um pouco de tudo: shōnen, sci-fi, suspense... Romance também, embora não assista tanto. Isekai eu costumo passar longe. Ler mangás é um hábito menos frequente, com exceção de One Piece, que ainda não acabou (e tenho minhas dúvidas se um dia vai acabar) e há o perigo iminente de tomar spoilers.',
        'Meus queridinhos do momento são Frieren, Jujutsu Kaisen e, em primeiro lugar, One Piece.',
      ],
      favorites: ['One Piece'],
      note: "One Piece ainda me ensina muito sobre a vida e acabou contribuindo para que eu me tornasse uma pessoa melhor em diversos aspectos. Sou muito grato por isso. Admiro a forma como 'Oda' retrata a liberdade, o respeito às diferenças/diversidades e a importância de fazer o bem, mesmo quando não há nada a ganhar com isso.\n\nDesde 2012, quando comecei a assistir, Shanks é o meu personagem favorito.",
    },
    Gaming: {
      title: 'Um mundo por descobrir',
      subtitle: 'GAMES',
      paragraphs: [
        'Sou aficionado por games, muito mesmo. Jogo há tanto tempo que a memória já embaralhou: não me lembro se meu primeiro console foi um Mega Drive ou um Nintendo 64. De todo modo, amo ambos e sinto muita saudade dessa época.',
        'Sinceramente, acho que já joguei de tudo, e não só um pouco. Ação, FPS, terror, estratégia, simulação e por aí vai. Mas, sem sombra de dúvidas, meu gênero favorito é RPG e, se tivesse mais tempo disponível, ainda investiria boa parte das minhas limitadas horas de vida nisso.',
        'Hoje, além de jogar, também gosto de idealizar jogos, programar mecânicas e explorar o processo de criação desses mundos.',
      ],
      favorites: ['The Elder Scrolls V: Skyrim'],
      note: 'Sabe aquela coisa da qual você parece nunca enjoar? Pois então, a minha é Skyrim. Nunca perde a graça entupir o jogo de mods e começar tudo de novo. Jogo desde os 12 anos e não faço ideia de quantas horas acumulei. Deve passar das 3 mil, facilmente.',
    },
    Cinema: {
      title: 'A sétima arte',
      subtitle: 'CINEMA',
      paragraphs: [
        'Contanto que haja algo decente em cartaz, acredito que eu vá ao cinema pelo menos duas vezes por mês. É o tipo de atividade que não vejo problemas em fazer sozinho e, em alguns casos, até prefiro.',
        'Assim como com animes e games, curto muita, muita coisa, mas o gênero que mais me agrada é o terror (apesar de achar que anda em decadência). Não me lembro do primeiro filme que assisti quando criança, embora tenha algumas memórias vagas. Deve ser um problema comum da minha geração. Mas me lembro muito bem do cagaço que tinha do Chucky.',
        'Adoro assistir a análises dos filmes de que gostei e, principalmente, aquela sensação de descobrir um novo filme favorito, é dopamina pura. Embora escolher um só seja uma tarefa bastante complicada.',
      ],
      favorites: ['O que eu digo às pessoas? O Poderoso Chefão.', 'A verdade? Karate Kid (2010).'],
      note: [
        'Não tenho muito o hábito de ler, apesar de gostar de escrever. Parte disso vem da dificuldade de imaginar aquilo que o autor tinha em mente ao construir uma história, não me agrada ter de imaginar.',
        'No cinema, contudo, consigo apreciar tudo isso da forma que para mim é ideal: os cenários, a caracterização dos personagens, a atmosfera, a trilha sonora, a energia de cada cena. Gosto de como todos esses elementos se unem para contar uma história do jeito exato que trabalharam para contar. É, portanto, a minha forma favorita de arte.',
        'Inclusive, fica o convite: me apresente o meu próximo filme favorito.',
      ],
    },
  },
  'es-419': {
    Anime: {
      title: 'Más allá de la Grand Line',
      subtitle: 'ANIME Y MANGA',
      paragraphs: [
        'Llevo muchísimo tiempo viendo anime. Recuerdo que cada semana seguía los giros de la trama de Shingeki no Kyojin y la Guerra Ninja en el manga de Naruto, con teorías y especulaciones en Facebook y todo. Qué buenos tiempos.',
        'Me gusta un poco de todo: shōnen, ciencia ficción, suspenso… También el romance, aunque no lo veo tan seguido. Del isekai suelo mantenerme bien lejos. Leo manga con menos frecuencia, salvo One Piece, que todavía no termina (y tengo mis dudas de que algún día termine). Además, siempre está el peligro de que me cuenten lo que pasa antes de que lo lea.',
        'Mis favoritos del momento son Frieren, Jujutsu Kaisen y, en primer lugar, One Piece.',
      ],
      favorites: ['One Piece'],
      note: `One Piece todavía me enseña mucho sobre la vida y me ha ayudado a ser mejor persona en muchos sentidos. Estoy muy agradecido por eso. Admiro cómo Oda retrata la libertad, el respeto por las diferencias y la diversidad, y la importancia de hacer el bien, incluso cuando no hay nada que ganar a cambio.

Desde que empecé a ver la serie en 2012, Shanks es mi personaje favorito.`,
    },
    Gaming: {
      title: 'Un mundo por descubrir',
      subtitle: 'VIDEOJUEGOS',
      paragraphs: [
        'Me apasionan los videojuegos. Muchísimo. Llevo tanto tiempo jugando que ya se me mezclan los recuerdos. No sé si mi primera consola fue una Mega Drive o una Nintendo 64. En cualquier caso, me encantan las dos y extraño mucho esa época.',
        'Sinceramente, creo que he jugado de todo, y bastante. Acción, disparos en primera persona, terror, estrategia, simulación y mucho más. Pero, sin lugar a dudas, mi género favorito es el RPG. Si tuviera más tiempo libre, todavía dedicaría buena parte de mis contadas horas de vida a jugar.',
        'Hoy, además de jugar, también disfruto imaginar nuevos juegos, programar sus mecánicas y explorar cómo se crean esos mundos.',
      ],
      favorites: ['The Elder Scrolls V: Skyrim'],
      note: '¿Sabes eso de lo que parece que nunca te vas a cansar? En mi caso es Skyrim. Llenar el juego de mods y empezar de cero nunca pierde la gracia. Juego desde los 12 años y no tengo idea de cuántas horas llevo. Seguro que ya pasé de las 3000, y por mucho.',
    },
    Cinema: {
      title: 'El séptimo arte',
      subtitle: 'CINE',
      paragraphs: [
        'Siempre que haya algo decente en cartelera, creo que voy al cine al menos dos veces al mes. Es una de esas cosas que no me molesta hacer solo y, a veces, hasta lo prefiero.',
        'Al igual que con el anime y los videojuegos, me gustan muchísimas cosas, pero mi género favorito es el terror (aunque creo que está en decadencia). No recuerdo cuál fue la primera película que vi de niño, aunque tengo algunos recuerdos vagos. Debe de ser algo común en mi generación. Lo que sí recuerdo muy bien es el miedo terrible que le tenía a Chucky.',
        'Me encanta ver análisis de las películas que me gustaron y, sobre todo, esa sensación de descubrir una nueva película favorita. Es dopamina pura. Aunque elegir una sola es bastante complicado.',
      ],
      favorites: ['¿Qué le digo a la gente? El padrino.', '¿La verdad? Karate Kid (2010).'],
      note: [
        'No tengo mucha costumbre de leer, aunque me gusta escribir. En parte se debe a que me cuesta imaginar lo que el autor tenía en mente al construir una historia. No me gusta tener que imaginármelo.',
        'En el cine, en cambio, puedo apreciar todo eso de la forma que para mí es ideal: los escenarios, la caracterización de los personajes, la atmósfera, la banda sonora, la energía de cada escena. Me gusta cómo todos esos elementos se unen para contar una historia exactamente como sus creadores quisieron contarla. Por eso el cine es mi forma de arte favorita.',
        'Y ya que estamos, te invito a que me presentes mi próxima película favorita.',
      ],
    },
  },
  en: {
    Anime: {
      title: 'Beyond the Grand Line',
      subtitle: 'Anime & Manga',
      paragraphs: [
        "I've been watching anime for a long, long time. I remember following every twist in Attack on Titan and the Ninja War in the Naruto manga week after week, complete with theories and speculation on Facebook. Good times.",
        "I like a bit of everything: shonen, sci-fi, suspense... Romance too, though I don't watch it as much. I tend to steer clear of isekai. I don't read manga as often, except for One Piece, which still hasn't ended (and I have my doubts it ever will). Plus, there's always the looming threat of spoilers.",
        'My current favorites are Frieren, Jujutsu Kaisen, and, in first place, One Piece.',
      ],
      favorites: ['One Piece'],
      note: "One Piece teaches me a lot about life, and it's helped me become a better person in quite a few ways. I'm really grateful for that. I admire the way Oda writes about freedom, respect for differences and diversity, and the importance of doing good even when there's nothing in it for you.\n\nSince 2012, when I started watching, Shanks has been my favorite character.",
    },
    Gaming: {
      title: 'A World to Discover',
      subtitle: 'Games',
      paragraphs: [
        "I'm a huge gamer. Seriously. I've been playing for so long that it's all a bit of a blur: I can't remember whether my first console was a Mega Drive or a Nintendo 64. Either way, I love them both and really miss those days.",
        "Honestly, I think I've played a bit of everything. Actually, more than a bit. Action, FPS, horror, strategy, simulation, you name it. But RPGs are hands down my favorite genre, and if I had more time, I'd still spend a good chunk of my limited hours on this planet playing them.",
        'These days, I also enjoy coming up with game ideas, programming mechanics, and exploring how those worlds are made.',
      ],
      favorites: ['The Elder Scrolls V: Skyrim'],
      note: "You know that one thing you never seem to get tired of? For me, it's Skyrim. Piling on mods and starting all over again never gets old. I've been playing since I was 12 and have no idea how many hours I've put in. Easily over 3,000, I'd guess.",
    },
    Cinema: {
      title: 'The Seventh Art',
      subtitle: 'Cinema',
      paragraphs: [
        "As long as there's something decent playing, I reckon I go to the movies at least twice a month. I don't mind going alone, and sometimes I actually prefer it.",
        "Just like with anime and games, I'm into a lot of stuff. A lot. But horror is my favorite genre, even though I think it's been going downhill lately. I can't remember the first movie I watched as a kid, though I have a few hazy memories. Maybe that's a common problem for my generation. But I remember clear as day how Chucky scared the crap out of me.",
        "I love watching analyses of movies I enjoyed. And that feeling of discovering a new favorite? Pure dopamine. Picking just one is pretty tricky, though.",
      ],
      favorites: ['What do I tell people? The Godfather.', 'The truth? The Karate Kid (2010).'],
      note: [
        "I don't read much, even though I like writing. Part of it is that I have a hard time picturing what the author had in mind when putting a story together. I don't enjoy having to imagine it.",
        "With movies, though, I can take it all in the way I like best: the sets, how the characters are brought to life, the atmosphere, the soundtrack, the energy of each scene. I love how all those elements come together to tell a story in exactly the way the people behind it worked to tell it. That's why it's my favorite art form.",
        "So here's an invitation: introduce me to my next favorite movie.",
      ],
    },
  },
  ja: {
    Anime: {
      title: 'グランドラインのその先へ',
      subtitle: 'アニメ＆マンガ',
      paragraphs: [
        'アニメは、もうずいぶん長いこと観ています。『進撃の巨人』の先の読めない展開や、マンガ『NARUTO』の忍界大戦を毎週追いかけて、Facebookであれこれ考察していたのを覚えています。いい時代だったなあ。',
        '少年もの、SF、サスペンス……わりと何でも好きです。恋愛ものも好きですが、そこまでたくさんは観ません。異世界ものはだいたい避けます。マンガはそこまで頻繁には読みませんが、『ONE PIECE』は別。まだ終わっていないし（そもそもいつか終わるのか疑っています）、油断するとすぐネタバレを踏むので。',
        '最近のお気に入りは『葬送のフリーレン』と『呪術廻戦』、そして堂々の一位は『ONE PIECE』です。',
      ],
      favorites: ['ONE PIECE'],
      note: '『ONE PIECE』からは人生についてたくさんのことを学びました。いろんな面で、前より少しはいい人間になれたのも、この作品のおかげです。本当に感謝しています。自由や、人それぞれの違いと多様性を尊重すること、見返りがなくても人のためにいいことをする大切さを、尾田先生がどう描くか。その描き方が大好きです。\n\n2012年に見始めて以来、シャンクスは私の一番好きなキャラクターです。',
    },
    Gaming: {
      title: 'まだ見ぬ世界へ',
      subtitle: 'ゲーム',
      paragraphs: [
        'ゲームが大好きです。本当に。長いこと遊んできたので、記憶がごちゃごちゃです。最初のゲーム機がメガドライブだったか、NINTENDO 64だったかも思い出せません。どっちにしても、両方大好きだし、あの頃がすごく懐かしいです。',
        '正直、だいたい何でも遊んできたと思います。しかもちょっとどころじゃありません。アクション、FPS、ホラー、ストラテジー、シミュレーション……挙げればきりがないです。でも一番好きなのは、文句なしにRPG。もっと時間があったら、限りある人生の時間を今でもかなりつぎ込んでいると思います。',
        '今は遊ぶだけでなく、ゲームのアイデアを考えたり、仕組みをプログラムしたり、そういう世界ができるまでの過程を探ったりするのも好きです。',
      ],
      favorites: ['The Elder Scrolls V: Skyrim'],
      note: 'いくらやっても飽きないものって、ありますよね。僕にとっては『Skyrim』です。MODを山ほど詰め込んで、また最初から始める。これがいつまでたっても楽しいんです。12歳から遊んでいますが、何時間やったかはさっぱり。軽く3,000時間は超えていると思います。',
    },
    Cinema: {
      title: '第七芸術',
      subtitle: '映画',
      paragraphs: [
        '何かよさそうな作品が上映されていれば、月に少なくとも2回は映画館に行っていると思います。一人で行くのも平気で、むしろ一人のほうがいいときもあります。',
        'アニメやゲームと同じで、映画も本当にいろんなものが好きです。でも一番好きなのはホラー。最近はちょっと下火だと思いますけど。子どもの頃に初めて観た映画は、ぼんやりした記憶こそあれ、思い出せません。同世代にはよくあることかもしれません。でもチャッキーに死ぬほどビビっていたのは、よく覚えています。',
        '気に入った映画の考察を観るのも大好きです。何より、新しいお気に入りに出会ったときのあの感覚。もうドーパミン全開です。とはいえ、一本だけ選ぶのはかなり難しいんですけどね。',
      ],
      favorites: ['人には何て言うかって？ 『ゴッドファーザー』。', '本当は？ 『ベスト・キッド』（2010年版）。'],
      note: [
        '書くのは好きですが、読む習慣はあまりありません。理由の一つは、作者が物語を組み立てるときに思い描いたものを、自分で思い浮かべるのが難しいからです。想像しなきゃいけないのが、どうも好きじゃないんです。',
        'でも映画なら、自分にとって理想的な形でそれを味わえます。舞台となる空間、登場人物の造形、空気感、音楽、一つひとつのシーンから伝わる熱量。そうした要素が一つになって、作り手が伝えようと力を注いだ、そのとおりの形で物語を届けてくれる。そこが好きです。だから映画は、僕が一番好きな芸術です。',
        'というわけで、ぜひ僕の次のお気に入りになる映画を教えてください。',
      ],
    },
  },
}

export function getStory(page: string | null, locale: Locale): Story | undefined {
  if (!isStory(page)) return
  return { category: page, ...stories[locale][page] }
}

