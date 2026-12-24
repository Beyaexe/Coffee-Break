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
  note: string
}

// Editorial drafts for layout review. Replace with Jonatas’s approved personal copy.
const stories: Record<Locale, Record<Category, Omit<Story, 'category'>>> = {
  'pt-BR': {
    Anime: {
      title: 'Além do horizonte',
      subtitle: 'Animes & Mangás',
      paragraphs: [
        'Sempre gostei de histórias que me fazem sentir que existe um mundo inteiro à espera de ser descoberto. One Piece tem um lugar especial nesse universo, com suas aventuras, amizades e sonhos.',
        'Meu interesse por animes e mangás também se estende à cultura japonesa, às suas histórias e às diferentes formas de expressar emoção e imaginação.',
      ],
      favorites: ['One Piece'],
      note: 'A bandeira e o chapéu de palha são pequenas lembranças desse universo que quis trazer para a cafeteria.',
    },
    Gaming: {
      title: 'Um mundo por descobrir',
      subtitle: 'Games',
      paragraphs: [
        'Gosto de jogos que me deixam explorar no meu próprio ritmo, descobrir histórias e me perder nos detalhes de um mundo. A sensação de chegar a um lugar desconhecido é parte da diversão.',
        'Meu interesse passa pelas narrativas, pela construção de mundos e também pelo processo de criar jogos. Existe algo fascinante em imaginar como uma experiência ganha vida.',
      ],
      favorites: ['The Elder Scrolls V: Skyrim'],
      note: 'O livro de Skyrim e o controle na estante representam duas formas de olhar para os games: jogar e criar.',
    },
    Cinema: {
      title: 'Entre luzes e histórias',
      subtitle: 'Cinema',
      paragraphs: [
        'Ir ao cinema faz parte da minha rotina. Gosto de reservar um tempo para mergulhar em uma história e descobrir como ela pode transformar a maneira de olhar para as coisas.',
        'Filmes, animações e diferentes direções artísticas sempre despertam minha curiosidade. Cada obra tem seu próprio jeito de combinar imagens, silêncio, música e emoção.',
      ],
      favorites: ['Meu Amigo Totoro'],
      note: 'O Totoro na estante é uma pequena homenagem à animação e ao encanto que o cinema pode guardar nos detalhes.',
    },
  },
  en: {
    Anime: {
      title: 'Beyond the horizon', subtitle: 'Anime & Manga',
      paragraphs: ['I have always enjoyed stories that make me feel an entire world is waiting to be discovered. One Piece has a special place in that world, with its adventures, friendships and dreams.', 'My interest in anime and manga extends to Japanese culture, its stories and different ways of expressing emotion and imagination.'],
      favorites: ['One Piece'], note: 'The flag and straw hat are little reminders of that world I wanted to bring into the café.',
    },
    Gaming: {
      title: 'A world to discover', subtitle: 'Games',
      paragraphs: ['I enjoy games that let me explore at my own pace, discover stories and get lost in the details of a world. Arriving somewhere unfamiliar is part of the fun.', 'My interests include storytelling, worldbuilding and the process of making games. There is something fascinating about imagining how an experience comes to life.'],
      favorites: ['The Elder Scrolls V: Skyrim'], note: 'The Skyrim book and controller on the shelf represent two sides of games I enjoy: playing and creating.',
    },
    Cinema: {
      title: 'Between light and stories', subtitle: 'Cinema',
      paragraphs: ['Going to the cinema is part of my routine. I like taking time to immerse myself in a story and discover how it might change the way I see things.', 'Films, animation and different artistic directions always spark my curiosity. Every work has its own way of bringing images, silence, music and emotion together.'],
      favorites: ['My Neighbor Totoro'], note: 'The Totoro on the shelf is a little tribute to animation and the charm cinema can hold in its details.',
    },
  },
  ja: {
    Anime: {
      title: '水平線の向こうへ', subtitle: 'アニメ＆マンガ',
      paragraphs: ['まだ見ぬ世界が待っていると感じさせてくれる物語が好きです。冒険や友情、夢が描かれる『ONE PIECE』は、その中でも特別な存在です。', 'アニメやマンガを通して、日本の文化や物語、感情や想像力のさまざまな表現にも興味を持っています。'],
      favorites: ['ONE PIECE'], note: '旗と麦わら帽子は、その世界をカフェにも持ち込みたいと思って置いた小さな記念です。',
    },
    Gaming: {
      title: 'まだ見ぬ世界へ', subtitle: 'ゲーム',
      paragraphs: ['自分のペースで探索し、物語を見つけ、世界の細部に没頭できるゲームが好きです。未知の場所にたどり着くことも楽しみの一つです。', '物語や世界観の構築、そしてゲームを作る過程にも興味があります。想像した体験が形になっていくことに魅力を感じます。'],
      favorites: ['The Elder Scrolls V: Skyrim'], note: '棚のスカイリムの本とコントローラーは、遊ぶことと作ることというゲームの二つの魅力を表しています。',
    },
    Cinema: {
      title: '光と物語のあいだ', subtitle: '映画',
      paragraphs: ['映画館に行くことは日常の一部です。物語に没頭し、ものの見方が変わる瞬間を楽しんでいます。', '映画やアニメーション、さまざまな芸術表現に興味があります。映像、静けさ、音楽、感情を結びつける方法は作品ごとに異なります。'],
      favorites: ['となりのトトロ'], note: '棚のトトロは、アニメーションと、映画の細部に宿る魅力への小さなオマージュです。',
    },
  },
}

export function getStory(page: string | null, locale: Locale): Story | undefined {
  if (!isStory(page)) return
  return { category: page, ...stories[locale][page] }
}

