export const contacts = {
  LinkedIn: 'https://linkedin.com/in/jonatas-bahia/',
  GitHub: 'https://github.com/Beyaexe',
  Email: 'mailto:jonatas109620@gmail.com',
}
export const ids = [
  'About',
  'Experience',
  'Education',
  'Skills',
  'Languages',
  'Projects',
  'Contact',
  'Guestbook',
] as const
export const locales = ['pt-BR', 'en', 'ja'] as const

export type Locale = (typeof locales)[number]

export const copy = {
  'pt-BR': {
    labels: [
      'Sobre mim',
      'Experiência',
      'Formação',
      'Habilidades',
      'Idiomas',
      'Projetos',
      'Contato',
      'Guestbook',
    ],
    guestbookLoading: 'Abrindo o mural…',
    menu: 'Menu',
    close: 'Fechar',
    back: 'Voltar à vista anterior',
    overview: 'Vista geral',
    eco: 'Econômico',
    language: 'Idioma da interface',
    contactIntro: 'Sinta-se à vontade para entrar em contato comigo por um destes canais:',
    email: 'E-mail',
    canvas: 'Cafeteria 3D. Arraste para explorar ou use o Menu.',
    retry: 'Tentar de novo',
    status: {
      starting: 'Preparando a cafeteria…',
      downloading: 'Baixando a cena 3D…',
      loading: 'Preparando o ambiente…',
      lighting: 'Ajustando as luzes…',
      recovering: 'Recuperando a cena 3D… O currículo continua disponível no Menu.',
      network: 'Não foi possível baixar os arquivos da cena. Verifique sua conexão.',
      init: 'Não foi possível iniciar o 3D. Verifique o suporte a WebGL 2.',
      load: 'Não foi possível ler ou preparar o modelo 3D.',
      gpu: 'Falha gráfica. Tente novamente ou consulte o currículo pelo Menu.',
    },
    About: `👋 Olá!

Sou analista de sistemas e desenvolvedor de software, graduado em Análise e Desenvolvimento de Sistemas pela Universidade Cruzeiro do Sul.

Minha experiência abrange engenharia de software, desenvolvimento back-end e fullstack, arquitetura e integração de sistemas, segurança de aplicações, modelagem de dados, automação de processos e inteligência artificial aplicada.
Atuei no desenvolvimento de soluções para o mercado financeiro e de criptoativos, plataformas SaaS e sistemas baseados em agentes de inteligência artificial, da análise de requisitos à implementação e evolução das soluções.

Se você chegou até aqui, fique à vontade para entrar em contato! Será um prazer trocar ideias, conversar sobre tecnologia ou simplesmente conhecer novas pessoas.`,
  },
  en: {
    labels: [
      'About me',
      'Experience',
      'Education',
      'Skills',
      'Languages',
      'Projects',
      'Contact',
      'Guestbook',
    ],
    guestbookLoading: 'Opening guestbook…',
    menu: 'Menu',
    close: 'Close',
    back: 'Return to previous view',
    overview: 'Overview',
    eco: 'Power saver',
    language: 'Interface language',
    contactIntro: 'Feel free to reach out through any of these channels:',
    email: 'Email',
    canvas: '3D coffee shop. Drag to explore or use the menu.',
    retry: 'Try again',
    status: {
      starting: 'Preparing the café…',
      downloading: 'Downloading the 3D scene…',
      loading: 'Setting up the scene…',
      lighting: 'Adjusting the lights…',
      recovering: 'Restoring the 3D scene… You can still read my résumé from the menu.',
      network: 'Could not download the scene files. Check your connection.',
      init: 'Could not start 3D. Check WebGL 2 support.',
      load: 'Could not read or prepare the 3D model.',
      gpu: 'Graphics error. Try again or open my résumé from the menu.',
    },
    About: `👋 Hello!

I’m a systems analyst and software developer with a degree in Systems Analysis and Development from Universidade Cruzeiro do Sul.

My experience spans software engineering, back-end and full-stack development, systems architecture and integration, application security, data modeling, process automation, and applied artificial intelligence.
I’ve developed software for the financial and crypto asset markets, SaaS platforms, and AI agent-based systems, from gathering and analyzing requirements to implementation and ongoing improvements.

If you’ve made it this far, feel free to get in touch! I’d love to exchange ideas, talk about technology, or simply meet new people.`,
  },
  ja: {
    labels: [
      '自己紹介',
      '職歴',
      '学歴',
      'スキル',
      '語学力',
      'プロジェクト',
      'お問い合わせ',
      'ゲストブック',
    ],
    guestbookLoading: 'ゲストブックを開いています…',
    menu: 'メニュー',
    close: '閉じる',
    back: '前の視点に戻る',
    overview: '全体を見る',
    eco: '省電力',
    language: '表示言語',
    contactIntro: '以下のいずれかの方法で、お気軽にご連絡ください。',
    email: 'メール',
    canvas: '3Dのカフェです。ドラッグして見回すか、メニューをお使いください。',
    retry: '再試行',
    status: {
      starting: 'カフェを準備中…',
      downloading: '3Dシーンをダウンロード中…',
      loading: 'シーンを準備中…',
      lighting: '照明を調整中…',
      recovering: '3Dシーンを復旧中です。メニューから経歴をご覧いただけます。',
      network: 'シーンのファイルを取得できません。通信環境をご確認ください。',
      init: '3Dを起動できません。WebGL 2への対応をご確認ください。',
      load: '3Dモデルの読み込みまたは準備に失敗しました。',
      gpu: '描画に失敗しました。再試行するか、メニューから経歴をご覧ください。',
    },
    About: `👋 こんにちは！

システムアナリスト兼ソフトウェア開発者です。クルゼイロ・ド・スル大学（Universidade Cruzeiro do Sul）でシステム分析・開発を専攻し、学位を取得しました。

ソフトウェア工学、バックエンドおよびフルスタック開発、システム設計・連携、アプリケーションセキュリティ、データモデリング、業務の自動化、AIの応用など、幅広い分野で経験を積んできました。
金融・暗号資産市場向けのソフトウェアや、SaaSプラットフォーム、AIエージェントを活用したシステムの開発に携わり、要件分析から実装、その後の改善まで担当してきました。

ここまで読んでくださった方は、ぜひお気軽にご連絡ください！アイデアを交換したり、技術について語り合ったり、新しい方と知り合ったりできるのを楽しみにしています。`,
  },
}
