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
export const locales = ['pt-BR', 'es-419', 'en', 'ja'] as const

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
    diagnostic: 'Diagnóstico',
    contextLost: 'O navegador perdeu o contexto gráfico e não informou a causa.',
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
  'es-419': {
    labels: [
      'Sobre mí',
      'Experiencia',
      'Formación',
      'Habilidades',
      'Idiomas',
      'Proyectos',
      'Contacto',
      'Libro de visitas',
    ],
    guestbookLoading: 'Abriendo el libro de visitas…',
    menu: 'Menú',
    close: 'Cerrar',
    back: 'Volver a la vista anterior',
    overview: 'Vista general',
    eco: 'Ahorro',
    language: 'Idioma de la interfaz',
    contactIntro: 'Puedes contactarme por cualquiera de estos medios:',
    email: 'Correo',
    canvas: 'Cafetería 3D. Arrastra para explorar o usa el Menú.',
    retry: 'Reintentar',
    diagnostic: 'Diagnóstico',
    contextLost: 'El navegador perdió el contexto gráfico y no indicó la causa.',
    status: {
      starting: 'Preparando la cafetería…',
      downloading: 'Descargando la escena 3D…',
      loading: 'Preparando el ambiente…',
      lighting: 'Ajustando las luces…',
      recovering: 'Recuperando la escena 3D… Puedes consultar mi currículum desde el Menú.',
      network: 'No se pudieron descargar los archivos de la escena. Revisa tu conexión.',
      init: 'No se pudo iniciar la escena 3D. Comprueba que tu navegador sea compatible con WebGL 2.',
      load: 'No se pudo leer o preparar el modelo 3D.',
      gpu: 'Error gráfico. Inténtalo de nuevo o consulta mi currículum desde el Menú.',
    },
    About: `👋 ¡Hola!

Soy analista de sistemas y desarrollador de software. Me gradué en Análisis y Desarrollo de Sistemas en la Universidade Cruzeiro do Sul.

Tengo experiencia en ingeniería de software, desarrollo back-end y full stack, arquitectura e integración de sistemas, seguridad de aplicaciones, modelado de datos, automatización de procesos e inteligencia artificial aplicada.
He desarrollado soluciones para los mercados financiero y de criptoactivos, plataformas SaaS y sistemas basados en agentes de inteligencia artificial. He participado en todas las etapas, desde el análisis de requisitos hasta la implementación y la mejora continua de estas soluciones.

Si llegaste hasta aquí, ¡no dudes en escribirme! Será un gusto intercambiar ideas, hablar de tecnología o simplemente conocer gente nueva.`,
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
    diagnostic: 'Diagnostics',
    contextLost: 'Graphics context lost. The browser did not report a cause.',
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
    diagnostic: '診断',
    contextLost: '描画コンテキストが失われました。原因は不明です。',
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
