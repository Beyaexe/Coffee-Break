import { contacts, copy, type Locale } from './profile'
import { Experience, Education } from './timeline'
import Projects from './Projects'

const skills = [
  [
    'Análise de sistemas e negócios',
    'Systems and business analysis',
    'システム・業務分析',
    'Scrum, Kanban',
    'Levantamento, análise e validação de requisitos, modelagem de processos e sistemas, definição de soluções e gestão de projetos.',
    'Requirements gathering, analysis and validation, process and systems modeling, solution design and project management.',
    '要件の収集・分析・検証、業務とシステムのモデリング、解決策の設計、プロジェクト管理。',
  ],
  [
    'Linguagens de programação',
    'Programming languages',
    'プログラミング言語',
    'TypeScript, JavaScript, Java, Kotlin, C, C#',
  ],
  [
    'Engenharia de software e back-end',
    'Software engineering and back-end',
    'ソフトウェア工学・バックエンド',
    'Node.js, Bun, NestJS, .NET Framework, ASP.NET, TypeORM, REST APIs',
    'Orientação a objetos, arquitetura modular, injeção de dependências e sistemas multi-tenant.',
    'Object-oriented programming, modular architecture, dependency injection and multi-tenant systems.',
    'オブジェクト指向、モジュール設計、依存性注入、マルチテナントシステム。',
  ],
  [
    'Front-end, full stack e mobile',
    'Front-end, full-stack and mobile',
    'フロントエンド・フルスタック・モバイル',
    'React, React Native, HTML, CSS, Bootstrap, Razor, Jetpack Compose',
  ],
  [
    'Integração e hiperautomação',
    'Integration and hyperautomation',
    'システム連携・ハイパーオートメーション',
    'n8n, Make, HTTP, Webhooks, CRM, ERP, WhatsApp Business, Facebook, Instagram',
    'Sistemas de agendamento e plataformas SaaS omnichannel.',
    'Scheduling systems and omnichannel SaaS platforms.',
    '予約システムとオムニチャネルSaaSの連携。',
  ],
  [
    'Inteligência artificial aplicada',
    'Applied artificial intelligence',
    'AIの応用',
    'LLMs, GPT, Gemini, Claude, MCP, Function Calling, Tool Calling, Structured Output',
    'Agentes autônomos e conversacionais, engenharia de prompts, áudio, memória, contexto, fallback e transferência para atendimento humano.',
    'Autonomous and conversational agents, prompt engineering, audio, memory, context, fallback and human handoff.',
    '自律型・対話型エージェント、プロンプト設計、音声処理、記憶、文脈管理、代替応答、有人対応への引き継ぎ。',
  ],
  [
    'Dados',
    'Data',
    'データ',
    'SQL, MySQL, Redis, Supabase, Firebase',
    'Modelagem relacional, consultas complexas, transações, migrations, persistência e concorrência.',
    'Relational modeling, complex queries, transactions, migrations, persistence and concurrency.',
    'リレーショナル設計、複雑なクエリ、トランザクション、マイグレーション、永続化、並行処理。',
  ],
  [
    'Segurança de aplicações',
    'Application security',
    'アプリケーションセキュリティ',
    'RBAC, JWT, guards, decorators',
    'Autorização por escopos, isolamento de dados, validação e auditoria.',
    'Scope-based authorization, data isolation, validation and auditing.',
    'スコープ単位の認可、データ分離、検証、監査。',
  ],
  [
    'Desenvolvimento e entrega',
    'Development and delivery',
    '開発・リリース',
    'Git, GitLab, Docker, Docker Compose, Postman, cURL',
    'Revisão de código, testes de APIs, feature flags, implantação e manutenção.',
    'Code review, API testing, feature flags, deployment and maintenance.',
    'コードレビュー、APIテスト、機能フラグ、導入、保守。',
  ],
  [
    'Criação 3D e audiovisual',
    '3D art and audiovisual production',
    '3D・映像制作',
    'Blender, ZBrush',
    'Modelagem, escultura digital, composição, rigging, animação, direção e edição de vídeo.',
    'Modeling, digital sculpting, composition, rigging, animation, direction and video editing.',
    'モデリング、デジタル造形、構図設計、リギング、アニメーション、演出、動画編集。',
  ],
  [
    'Suporte e administração',
    'IT support and administration',
    'ITサポート・事務',
    'Microsoft Office, Word, Excel',
    'Hardware, software, infraestrutura de TI, redes, atendimento ao cliente e rotinas administrativas.',
    'Hardware, software, IT infrastructure, networking, customer service and office administration.',
    'ハードウェア、ソフトウェア、ITインフラ、ネットワーク、顧客対応、一般事務。',
  ],
]

const languages = [
  ['Português', 'Portuguese', 'ポルトガル語', 'Nativo', 'Native', '母語'],
  ['Inglês', 'English', '英語', 'Avançado', 'Advanced', '上級'],
  [
    'Japonês',
    'Japanese',
    '日本語',
    'Básico (N5) · Cerca de 50 kanji aprendidos. Estudos em andamento.',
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
  const i = { 'pt-BR': 0, en: 1, ja: 2 }[locale]

  if (page === 'Projects') return <Projects locale={locale} />
  if (page === 'Experience' || page === 'Education')
    return <Timeline locale={locale} work={page === 'Experience'} />
  if (page === 'Skills')
    return (
      <article className="resume">
        {skills.map((row) => (
          <section key={row[0]}>
            <h2>{row[i]}</h2>
            {row[i + 4] && <p>{row[i + 4]}</p>}
            <div className="tools">{row[3]}</div>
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
            <p>{row[i + 3]}</p>
          </section>
        ))}
      </article>
    )

  const paragraphs = t.About.split('\n\n')
  const contact = page === 'Contact'

  return (
    <>
      <article>
        {contact ? (
          <>
            <h2>Jonatas Bahia</h2>
            <p>São Paulo, SP · {['Brasil', 'Brazil', 'ブラジル'][i]}</p>
            <p>{paragraphs.at(-1)}</p>
          </>
        ) : (
          paragraphs.map((p, j) => <p key={j}>{p}</p>)
        )}
      </article>
      <footer className={contact ? 'channels' : ''} aria-label={t.labels[6]}>
        {Object.entries(contacts).map(([key, url]) => (
          <a key={key} href={url} target="_blank" rel="noopener noreferrer">
            {key === 'Email' ? t.email : key}
            {contact && (
              <span>
                {key === 'WhatsApp'
                  ? url
                      .replace('https://wa.me/', '')
                      .replace(/(\d{2})(\d{2})(\d{5})(\d{4})/, '+$1 $2 $3-$4')
                  : url.replace(/^(mailto:|https:\/\/)/, '').replace(/\/$/, '')}
              </span>
            )}
          </a>
        ))}
      </footer>
    </>
  )
}
