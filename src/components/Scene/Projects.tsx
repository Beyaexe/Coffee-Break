import type { Locale } from './profile'
import connectIcon from './connect-student.png'

type Localized = Record<Locale, string>

type Project = {
  name: string
  title?: Localized
  icon: 'yo' | 'mine' | 'connect'
  year: number
  category: Localized
  description: Localized[]
  tools: string[]
  roles: Localized
  repository: string
  website?: string
}

const projects: Project[] = [
  {
    name: 'Yo!',
    icon: 'yo',
    year: 2026,
    category: {
      'pt-BR': 'Jogo educacional · Aplicação web',
      'es-419': 'Juego educativo · Aplicación web',
      en: 'Educational game · Web app',
      ja: '学習ゲーム・Webアプリ',
    },
    description: [
      {
        'pt-BR':
          'Aplicação web interativa para memorização de Hiragana e Katakana, com exercícios de associação, diferentes níveis de treinamento, desafios cronometrados e feedback audiovisual.',
        'es-419':
          'Aplicación web interactiva para memorizar hiragana y katakana mediante ejercicios de asociación, distintos niveles de práctica, desafíos contrarreloj y respuestas visuales y sonoras.',
        en: 'An interactive web application for memorizing Hiragana and Katakana, with matching exercises, different training levels, timed challenges, and audiovisual feedback.',
        ja: 'ひらがなとカタカナを覚えるためのインタラクティブなWebアプリ。文字の対応付け練習、複数の練習レベル、制限時間付きのチャレンジ、音声と視覚によるフィードバックを備えています。',
      },
    ],
    tools: ['React', 'JavaScript', 'Vite', 'HTML5', 'CSS3', 'Bootstrap'],
    roles: {
      'pt-BR':
        'Desenvolvimento front-end, interfaces interativas, lógica de jogos e gerenciamento de estado.',
      'es-419':
        'Desarrollo front-end, interfaces interactivas, lógica de juegos y gestión del estado.',
      en: 'Front-end development, interactive interfaces, game logic, and state management.',
      ja: 'フロントエンド開発、インタラクティブUI、ゲームロジック、状態管理。',
    },
    repository: 'https://github.com/Beyaexe/Yo-',
    website: 'https://yo-dun.vercel.app/',
  },
  {
    name: 'Campo Minado',
    title: { 'pt-BR': 'Campo Minado', 'es-419': 'Buscaminas', en: 'Minesweeper', ja: 'マインスイーパー' },
    icon: 'mine',
    year: 2024,
    category: {
      'pt-BR': 'Jogo mobile · Projeto pessoal',
      'es-419': 'Juego móvil · Proyecto personal',
      en: 'Mobile game · Personal project',
      ja: 'モバイルゲーム・個人プロジェクト',
    },
    description: [
      {
        'pt-BR':
          'Um jogo mobile de Campo Minado desenvolvido com React Native. O projeto nasceu como um exercício prático de desenvolvimento mobile e lógica de programação, resultando em uma versão jogável do clássico jogo de estratégia e raciocínio. Conta com dificuldades, bandeiras, geração aleatória de minas e mecânicas clássicas de estratégia.',
        'es-419':
          'Versión móvil de Buscaminas desarrollada con React Native. Lo que empezó como un ejercicio práctico de desarrollo móvil y lógica de programación terminó en una versión jugable de este clásico de estrategia y razonamiento. Incluye distintos niveles de dificultad, banderas, distribución aleatoria de minas y las mecánicas clásicas del juego.',
        en: 'A mobile Minesweeper game built with React Native. The project began as a practical exercise in mobile development and programming logic, resulting in a playable version of the classic strategy and logic game. It features difficulty levels, flags, random mine generation, and classic strategy mechanics.',
        ja: 'React Nativeで開発したモバイル版マインスイーパーです。モバイル開発とプログラミングロジックの実践を目的として、定番の戦略・論理パズルをプレイできる形にしました。難易度、旗、地雷のランダム生成など、クラシックなゲームの仕組みを備えています。',
      },
      {
        'pt-BR':
          'O objetivo é simples: revelar todos os campos seguros sem detonar nenhuma mina. Para isso, o jogador deve interpretar as pistas numéricas, identificar possíveis armadilhas e utilizar bandeiras para marcar os campos suspeitos.',
        'es-419':
          'El objetivo es sencillo. Hay que descubrir todas las casillas seguras sin detonar ninguna mina. Para lograrlo, el jugador debe interpretar las pistas numéricas, deducir dónde podría haber minas y marcar las casillas sospechosas con banderas.',
        en: 'The goal is simple: reveal every safe square without detonating a mine. Players interpret numerical clues, identify potential traps, and use flags to mark suspicious squares.',
        ja: '目標は地雷を爆発させずに安全なマスをすべて開くことです。数字のヒントから地雷の位置を推理し、疑わしいマスに旗を立てます。',
      },
    ],
    tools: ['React Native', 'JavaScript', 'React', 'Node.js', 'Android Studio'],
    roles: {
      'pt-BR':
        'Desenvolvimento mobile, lógica de jogos, desenvolvimento de interfaces e gerenciamento de estado.',
      'es-419':
        'Desarrollo móvil, lógica de juegos, desarrollo de interfaces y gestión del estado.',
      en: 'Mobile development, game logic, interface development, and state management.',
      ja: 'モバイル開発、ゲームロジック、インターフェース開発、状態管理。',
    },
    repository: 'https://github.com/Beyaexe/ChineloVirado',
  },
  {
    name: 'Connect Student',
    icon: 'connect',
    year: 2023,
    category: {
      'pt-BR': 'Aplicativo mobile · Projeto acadêmico',
      'es-419': 'Aplicación móvil · Proyecto académico',
      en: 'Mobile app · Academic project',
      ja: 'モバイルアプリ・大学プロジェクト',
    },
    description: [
      {
        'pt-BR':
          'Rede social escolar desenvolvida para ecossistema acadêmico interno, onde o foco é centralizar informações, facilitar a comunicação e promover a integração entre alunos, professores e administração de instituições de ensino.',
        'es-419':
          'Red social escolar diseñada para el entorno académico de una institución educativa. Su objetivo es centralizar la información, facilitar la comunicación y fomentar la colaboración entre estudiantes, docentes y personal administrativo.',
        en: 'A school social network designed for an internal academic ecosystem, focusing on centralizing information, facilitating communication, and connecting students, teachers, and educational administrators.',
        ja: '教育機関内の学習環境向けに開発した学校SNS。情報を一元化し、学生、教師、学校運営スタッフ間のコミュニケーションと連携を促進することを目的としています。',
      },
      {
        'pt-BR':
          'A plataforma contempla gerenciamento de usuários e perfis, informações acadêmicas, feed de publicações institucionais, recursos de comunicação, solicitações e compartilhamento de arquivos, com arquitetura multi-tenant e controle de acesso baseado em papéis (RBAC), integrando alunos, professores e equipes institucionais.',
        'es-419':
          'La plataforma permite gestionar usuarios y perfiles, consultar información académica y publicaciones institucionales, comunicarse, realizar solicitudes y compartir archivos. Conecta a estudiantes, docentes y equipos de cada institución mediante una arquitectura multi-tenant y control de acceso basado en roles (RBAC).',
        en: 'The platform includes user and profile management, academic information, institutional news feeds, communication tools, requests, and file sharing. It connects students, teachers, and institutional teams through multi-tenant architecture and role-based access control (RBAC).',
        ja: 'ユーザーとプロフィール管理、学業情報、学校からの投稿フィード、コミュニケーション機能、各種申請、ファイル共有を提供します。マルチテナント構成とロールベースアクセス制御（RBAC）により、学生、教師、学校運営チームを連携させます。',
      },
    ],
    tools: ['Kotlin', 'Jetpack Compose', 'Android Studio', 'Firebase', 'UML'],
    roles: {
      'pt-BR':
        'Concepção de produto, modelagem de sistemas, desenvolvimento mobile e integração com banco de dados.',
      'es-419':
        'Diseño del producto, modelado de sistemas, desarrollo móvil e integración con bases de datos.',
      en: 'Product conception, systems modeling, mobile development, and database integration.',
      ja: '製品企画、システムモデリング、モバイル開発、データベース連携。',
    },
    repository: 'https://github.com/Beyaexe/Connect-Student',
  },
]

const labels = {
  'pt-BR': {
    tools: 'Ferramentas',
    roles: 'Áreas de atuação',
    repository: 'Repositório do projeto',
    website: 'Acessar Yo!',
  },
  'es-419': {
    tools: 'Herramientas',
    roles: 'Áreas de trabajo',
    repository: 'Repositorio del proyecto',
    website: 'Abrir Yo!',
  },
  en: {
    tools: 'Tools',
    roles: 'Areas of work',
    repository: 'Project repository',
    website: 'Open Yo!',
  },
  ja: {
    tools: '使用技術',
    roles: '担当分野',
    repository: 'プロジェクトのリポジトリ',
    website: 'Yo! を開く',
  },
}

function GitHubIcon() {
  return (
    <svg aria-hidden="true" width="21" height="21" viewBox="0 0 16 16" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38v-1.49c-2.22.48-2.69-.94-2.69-.94-.36-.92-.88-1.16-.88-1.16-.73-.5.06-.49.06-.49.81.06 1.23.83 1.23.83.71 1.22 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.01.08-2.11 0 0 .67-.21 2.2.82a7.7 7.7 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.91.08 2.11.51.56.82 1.28.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.74.54 1.49v2.21c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  )
}

function ProjectIcon({ icon }: { icon: Project['icon'] }) {
  if (icon === 'connect')
    return <img className="project-icon" src={connectIcon} alt="" width="64" height="64" />

  return (
    <span
      className={'project-icon project-icon--' + icon}
      aria-hidden="true"
      lang={icon === 'yo' ? 'ja' : undefined}
    >
      {icon === 'yo' ? 'よ!' : '⚑'}
    </span>
  )
}

export default function Projects({ locale }: { locale: Locale }) {
  const t = labels[locale]

  return (
    <article className="projects-list">
      {projects.map((project) => {
        const title = project.title?.[locale] ?? project.name

        return (
          <section className="project-entry" key={project.name}>
            <div className="project-heading">
              <ProjectIcon icon={project.icon} />
              <div>
                <h2>{title}</h2>
                <p className="project-meta">
                  <time dateTime={String(project.year)}>{project.year}</time> ·{' '}
                  {project.category[locale]}
                </p>
              </div>
            </div>
            {project.description.map((paragraph, i) => (
              <p key={i}>{paragraph[locale]}</p>
            ))}
            <h3>{t.tools}</h3>
            <ul className="project-tools" aria-label={t.tools}>
              {project.tools.map((tool) => (
                <li key={tool}>{tool}</li>
              ))}
            </ul>
            <h3>{t.roles}</h3>
            <p>{project.roles[locale]}</p>
            <div className="project-links">
              {project.website && (
                <a
                  href={project.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="project-visit"
                >
                  {t.website}
                  <span aria-hidden="true">↗</span>
                </a>
              )}
              <a href={project.repository} target="_blank" rel="noopener noreferrer">
                <GitHubIcon />
                <span>{t.repository}</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </section>
        )
      })}
    </article>
  )
}
