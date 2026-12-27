import { contacts, copy, type Locale } from './profile'
import { Experience, Education } from './timeline'
import Projects from './Projects'

const skills = [
  [
    'Análise de sistemas e negócios',
    'Análisis de sistemas y negocios',
    'Systems and business analysis',
    'システム・業務分析',
    'Scrum, Kanban',
    'Levantamento, análise e validação de requisitos, modelagem de processos e sistemas, definição de soluções e gestão de projetos.',
    'Levantamiento, análisis y validación de requisitos, modelado de procesos y sistemas, definición de soluciones y gestión de proyectos.',
    'Requirements gathering, analysis and validation, process and systems modeling, solution design and project management.',
    '要件の収集・分析・検証、業務とシステムのモデリング、解決策の設計、プロジェクト管理。',
  ],
  [
    'Linguagens de programação',
    'Lenguajes de programación',
    'Programming languages',
    'プログラミング言語',
    'TypeScript, JavaScript, Java, Kotlin, C, C#',
  ],
  [
    'Engenharia de software e back-end',
    'Ingeniería de software y back-end',
    'Software engineering and back-end',
    'ソフトウェア工学・バックエンド',
    'Node.js, Bun, NestJS, .NET Framework, ASP.NET, TypeORM, REST APIs',
    'Orientação a objetos, arquitetura modular, injeção de dependências e sistemas multi-tenant.',
    'Programación orientada a objetos, arquitectura modular, inyección de dependencias y sistemas multi-tenant.',
    'Object-oriented programming, modular architecture, dependency injection and multi-tenant systems.',
    'オブジェクト指向、モジュール設計、依存性注入、マルチテナントシステム。',
  ],
  [
    'Front-end, full stack e mobile',
    'Front-end, full stack y desarrollo móvil',
    'Front-end, full-stack and mobile',
    'フロントエンド・フルスタック・モバイル',
    'React, React Native, HTML, CSS, Bootstrap, Razor, Jetpack Compose',
  ],
  [
    'Integração e hiperautomação',
    'Integración e hiperautomatización',
    'Integration and hyperautomation',
    'システム連携・ハイパーオートメーション',
    'n8n, Make, HTTP, Webhooks, CRM, ERP, WhatsApp Business, Facebook, Instagram',
    'Sistemas de agendamento e plataformas SaaS omnichannel.',
    'Sistemas de gestión de citas y plataformas SaaS omnicanal.',
    'Scheduling systems and omnichannel SaaS platforms.',
    '予約システムとオムニチャネルSaaSの連携。',
  ],
  [
    'Inteligência artificial aplicada',
    'Inteligencia artificial aplicada',
    'Applied artificial intelligence',
    'AIの応用',
    'LLMs, GPT, Gemini, Claude, MCP, Function Calling, Tool Calling, Structured Output',
    'Agentes autônomos e conversacionais, engenharia de prompts, áudio, memória, contexto, fallback e transferência para atendimento humano.',
    'Agentes autónomos y conversacionales, ingeniería de prompts, audio, memoria, contexto, mecanismos de respaldo y transferencia a un operador humano.',
    'Autonomous and conversational agents, prompt engineering, audio, memory, context, fallback and human handoff.',
    '自律型・対話型エージェント、プロンプト設計、音声処理、記憶、文脈管理、代替応答、有人対応への引き継ぎ。',
  ],
  [
    'Dados',
    'Datos',
    'Data',
    'データ',
    'SQL, MySQL, Redis, Supabase, Firebase',
    'Modelagem relacional, consultas complexas, transações, migrations, persistência e concorrência.',
    'Modelado relacional, consultas complejas, transacciones, migraciones, persistencia y concurrencia.',
    'Relational modeling, complex queries, transactions, migrations, persistence and concurrency.',
    'リレーショナル設計、複雑なクエリ、トランザクション、マイグレーション、永続化、並行処理。',
  ],
  [
    'Segurança de aplicações',
    'Seguridad de aplicaciones',
    'Application security',
    'アプリケーションセキュリティ',
    'RBAC, JWT, guards, decorators',
    'Autorização por escopos, isolamento de dados, validação e auditoria.',
    'Autorización por ámbitos, aislamiento de datos, validación y auditoría.',
    'Scope-based authorization, data isolation, validation and auditing.',
    'スコープ単位の認可、データ分離、検証、監査。',
  ],
  [
    'Desenvolvimento e entrega',
    'Desarrollo y entrega',
    'Development and delivery',
    '開発・リリース',
    'Git, GitLab, Docker, Docker Compose, Postman, cURL',
    'Revisão de código, testes de APIs, feature flags, implantação e manutenção.',
    'Revisión de código, pruebas de API, feature flags, implementación y mantenimiento.',
    'Code review, API testing, feature flags, deployment and maintenance.',
    'コードレビュー、APIテスト、機能フラグ、導入、保守。',
  ],
  [
    'Criação 3D e audiovisual',
    'Creación 3D y producción audiovisual',
    '3D art and audiovisual production',
    '3D・映像制作',
    'Blender, ZBrush',
    'Modelagem, escultura digital, composição, rigging, animação, direção e edição de vídeo.',
    'Modelado, escultura digital, composición, rigging, animación, dirección y edición de video.',
    'Modeling, digital sculpting, composition, rigging, animation, direction and video editing.',
    'モデリング、デジタル造形、構図設計、リギング、アニメーション、演出、動画編集。',
  ],
  [
    'Suporte e administração',
    'Soporte y administración',
    'IT support and administration',
    'ITサポート・事務',
    'Microsoft Office, Word, Excel',
    'Hardware, software, infraestrutura de TI, redes, atendimento ao cliente e rotinas administrativas.',
    'Hardware, software, infraestructura de TI, redes, atención al cliente y tareas administrativas.',
    'Hardware, software, IT infrastructure, networking, customer service and office administration.',
    'ハードウェア、ソフトウェア、ITインフラ、ネットワーク、顧客対応、一般事務。',
  ],
]

const languages = [
  ['Português', 'Portugués', 'Portuguese', 'ポルトガル語', 'Nativo', 'Nativo', 'Native', '母語'],
  ['Inglês', 'Inglés', 'English', '英語', 'Avançado', 'Avanzado', 'Advanced', '上級'],
  [
    'Japonês',
    'Japonés',
    'Japanese',
    '日本語',
    'Básico (N5) · Cerca de 50 kanji aprendidos. Estudos em andamento.',
    'Básico (N5) · He aprendido unos 50 kanji. Sigo estudiando.',
    'Basic (N5) · About 50 kanji learned. Currently studying Japanese.',
    '初級（N5相当）・漢字を約50字習得。現在も学習中です。',
  ],
]

function duration(start: string, end: string, locale: Locale) {
  const [y, m] = start.split('-').map(Number)
  const [lastYear, lastMonth] = end.split('-').map(Number)
  const total = (lastYear - y) * 12 + lastMonth - m + 1
  const years = Math.floor(total / 12)
  const months = total % 12
  const unit = (value: number, name: 'year' | 'month') =>
    new Intl.NumberFormat(locale, { style: 'unit', unit: name, unitDisplay: 'long' }).format(value)

  return new Intl.ListFormat(locale).format([
    ...(years ? [unit(years, 'year')] : []),
    ...(months ? [unit(months, 'month')] : []),
  ])
}

function Timeline({ locale, work }: { locale: Locale; work: boolean }) {
  const date = new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' })
  const month = (value: string) => (
    <time dateTime={value}>{date.format(new Date(value + '-01'))}</time>
  )

  return (
    <article className="resume">
      {(work ? Experience : Education).map((entry) => {
        const [start, end] = entry.dates

        return (
          <section key={entry.name}>
            <h2>{entry.name}</h2>
            <strong>{entry.title[locale]}</strong>
            <div className="period">
              {month(start)} – {month(end)}
              {work && <> · {duration(start, end, locale)}</>}
              {entry.location && <> · {entry.location}</>}
              {entry.mode && <> · {entry.mode[locale]}</>}
            </div>
            {entry.body[0][locale].split('\n\n').map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {work && entry.body.length > 1 && (
              <ul>
                {entry.body.slice(1).filter((line) => line[locale]).map((line, i) => (
                  <li key={i}>{line[locale]}</li>
                ))}
              </ul>
            )}
            {!work && entry.body.slice(1).map((line, i) => <p key={i}>{line[locale]}</p>)}
            {entry.link && (
              <a href={entry.link.url} target="_blank" rel="noopener noreferrer">
                {entry.link.label[locale]} <span aria-hidden="true">↗</span>
              </a>
            )}
          </section>
        )
      })}
    </article>
  )
}

export default function Resume({ page, locale }: { page: string; locale: Locale }) {
  const t = copy[locale]
  const i = { 'pt-BR': 0, 'es-419': 1, en: 2, ja: 3 }[locale]

  if (page === 'Projects') return <Projects locale={locale} />
  if (page === 'Experience' || page === 'Education')
    return <Timeline locale={locale} work={page === 'Experience'} />
  if (page === 'Skills')
    return (
      <article className="resume">
        {skills.map((row) => (
          <section key={row[0]}>
            <h2>{row[i]}</h2>
            {row[i + 5] && <p>{row[i + 5]}</p>}
            <div className="tools">{row[4]}</div>
          </section>
        ))}
      </article>
    )
  if (page === 'Languages')
    return (
      <article className="resume">
        {languages.map((row) => (
          <section key={row[0]}>
            <h2>{row[i]}</h2>
            <p>{row[i + 4]}</p>
          </section>
        ))}
      </article>
    )

  const contact = page === 'Contact'

  return (
    <>
      <article>
        {contact ? (
          <>
            <h2>Jonatas Bahia</h2>
            <p>São Paulo, SP · {['Brasil', 'Brasil', 'Brazil', 'ブラジル'][i]}</p>
            <p>{t.contactIntro}</p>
          </>
        ) : (
          t.About.split('\n\n').map((p, j) => <p key={j}>{p}</p>)
        )}
      </article>
      <footer className={contact ? 'channels' : ''} aria-label={t.labels[6]}>
        {Object.entries(contacts).map(([key, url]) => (
          <a key={key} href={url} target="_blank" rel="noopener noreferrer">
            {key === 'Email' ? t.email : key}
            {contact && (
              <span>
                {url.replace(/^(mailto:|https:\/\/)/, '').replace(/\/$/, '')}
              </span>
            )}
          </a>
        ))}
      </footer>
    </>
  )
}
