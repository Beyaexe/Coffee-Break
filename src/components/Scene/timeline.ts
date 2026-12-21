import type { Locale } from './profile'

type Text = Record<Locale, string>

const tr = (pt: string, en: string, ja: string): Text => ({ 'pt-BR': pt, en, ja })

type Entry = {
  name: string
  dates: [string, string]
  title: Text
  location?: string
  mode?: Text
  body: Text[]
  link?: { url: string; label: Text }
}

export const Experience: Entry[] = [
  {
    name: 'TRKBIT',
    dates: ['2026-06', '2026-12'],
    location: 'São Paulo',
    mode: tr('Híbrido', 'Hybrid', 'ハイブリッド勤務'),
    title: tr('Desenvolvedor back-end', 'Back-end Developer', 'バックエンド開発者'),
    body: [
      tr(
        'Desenvolvi serviços e APIs para uma intermediadora de ativos virtuais, com foco na segurança das operações e na integridade dos dados financeiros.',
        'I built services and APIs for a virtual asset intermediary, focusing on secure operations and financial data integrity.',
        '暗号資産の仲介事業者で、取引の安全性と金融データの整合性を重視したサービスとAPIを開発しました。',
      ),
      tr(
        'Analisei requisitos e implementei APIs REST e regras de negócio com TypeScript, Node.js e NestJS. Organizei os serviços em módulos com injeção de dependências e separação de responsabilidades.',
        'I analyzed requirements and implemented REST APIs and business logic in TypeScript, Node.js and NestJS, using a modular architecture, dependency injection and separation of concerns.',
        '要件を分析し、TypeScript、Node.js、NestJSでREST APIと業務ロジックを実装しました。責務を分離し、依存性注入を取り入れたモジュール構成を採用しました。',
      ),
      tr(
        'Reforcei o isolamento de dados entre clientes em sistemas multi-tenant. Implementei RBAC, autorização por escopos, JWT, guards e decorators. Usei feature flags para controlar a disponibilidade de funcionalidades.',
        'I strengthened tenant isolation with role-based access control (RBAC), scope-based authorization, JWTs, guards and decorators. I used feature flags to manage feature availability.',
        'マルチテナント環境でRBAC、スコープ単位の認可、JWT、ガード、デコレーターを活用して顧客間のデータ分離を強化し、機能フラグで利用可能な機能を制御しました。',
      ),
      tr(
        'Modelei bancos relacionais, escrevi consultas SQL complexas e gerenciei transações com MySQL e TypeORM. Versionei alterações de esquema por meio de migrations.',
        'I modeled relational databases, wrote complex SQL queries, managed transactions with MySQL and TypeORM, and versioned schema changes through migrations.',
        'MySQLとTypeORMでリレーショナルデータベースの設計、複雑なSQLクエリの作成、トランザクション管理を担当し、マイグレーションでスキーマの変更履歴を管理しました。',
      ),
      tr(
        'Padronizei contratos de API, validações, auditoria e tratamento de exceções na integração com o front-end. Refatorei serviços e corrigi falhas de concorrência, integridade de dados e segurança.',
        'I standardized API contracts, validation, auditing and exception handling for front-end integration. I refactored services and fixed concurrency, data integrity and security issues.',
        'フロントエンドとの連携に向けてAPI仕様、検証、監査、例外処理を標準化しました。サービスをリファクタリングし、並行処理、データ整合性、セキュリティの問題を解消しました。',
      ),
      tr(
        'Trabalhei com Node.js, Bun, Docker e Docker Compose. Testei APIs com Postman e cURL, versionei código com Git e participei de revisões e merge requests no GitLab com desenvolvedores, QA e liderança técnica.',
        'I worked with Node.js, Bun, Docker and Docker Compose, tested APIs with Postman and cURL, and used Git and GitLab for version control, code reviews and merge requests with developers, QA and technical leads.',
        'Node.js、Bun、Docker、Docker Composeを使い、PostmanとcURLでAPIをテストしました。Gitでコードを管理し、開発者、QA担当者、技術リーダーとGitLab上でレビューやマージリクエストに取り組みました。',
      ),
    ],
  },
  {
    name: 'SimplesDesk',
    dates: ['2025-05', '2026-06'],
    location: 'São Paulo, SP',
    mode: tr('Remoto', 'Remote', 'リモート勤務'),
    title: tr(
      'Analista de Sistemas e Automação',
      'Systems and Automation Analyst',
      'システム・自動化アナリスト',
    ),
    body: [
      tr(
        'Na plataforma SaaS de atendimento omnichannel da SimplesDesk, desenvolvi agentes autônomos de IA e automações personalizadas que reduziram em 85% as atividades operacionais manuais em empresas de diferentes segmentos.',
        'At SimplesDesk, an omnichannel customer support SaaS platform, I built autonomous AI agents and custom automations that reduced manual operational tasks by 85% across businesses in different industries.',
        'オムニチャネルの顧客対応SaaS「SimplesDesk」で自律型AIエージェントと各社向けの自動化機能を開発し、複数の業種で手作業を85%削減しました。',
      ),
      tr(
        'Conduzi reuniões com clientes e demais envolvidos para identificar necessidades operacionais, levantar e validar requisitos e definir soluções alinhadas aos objetivos de negócio. Liderei o desenvolvimento, a implantação, a manutenção e a evolução dos sistemas.',
        'I met with clients and stakeholders to identify operational needs, gather and validate requirements, and align solutions with business goals. I led development, deployment, maintenance and ongoing improvements.',
        '顧客や関係者との打ち合わせで業務課題を把握し、要件を整理・検証して事業目標に沿った解決策を提案しました。開発から導入、保守、継続的な改善までを主導しました。',
      ),
      tr(
        'Combinei n8n com GPT, Gemini e Claude. Usei engenharia de prompts, Model Context Protocol (MCP), chamadas de funções e ferramentas e saídas estruturadas para conectar agentes a serviços externos.',
        'I combined n8n with GPT, Gemini and Claude, using prompt engineering, Model Context Protocol (MCP), function and tool calling, and structured outputs to connect agents to external services.',
        'n8nとGPT、Gemini、Claudeを組み合わせ、プロンプト設計、MCP、関数やツールの呼び出し、構造化出力を活用してエージェントを外部サービスと連携させました。',
      ),
      tr(
        'Implementei processamento de áudio, memória e contexto de conversa, qualificação automática de leads, respostas alternativas em caso de falha e transferência do atendimento para operadores humanos.',
        'I implemented audio processing, conversational memory and context, automated lead qualification, fallback responses and handoffs to human agents.',
        '音声処理、会話の記憶と文脈管理、見込み客の自動評価、障害時の代替応答、有人対応への引き継ぎを実装しました。',
      ),
      tr(
        'Conectei CRMs, ERPs, sistemas de agendamento e plataformas SaaS por APIs REST, webhooks e requisições HTTP. Integrei a API oficial do WhatsApp Business, o Facebook e o Instagram seguindo as diretrizes da Meta.',
        'I integrated CRM, ERP, scheduling and SaaS systems using REST APIs, webhooks and HTTP requests. I connected the official WhatsApp Business API, Facebook and Instagram following Meta guidelines.',
        'REST API、Webhook、HTTPリクエストでCRM、ERP、予約システム、SaaSを連携させました。Metaのガイドラインに従い、WhatsApp Business公式API、Facebook、Instagramにも接続しました。',
      ),
      tr(
        'Desenvolvi componentes e regras de negócio em JavaScript. Usei Redis e Supabase para gerenciar o estado das conversas e persistir dados, com tratamento de falhas nas integrações.',
        'I built components and business logic in JavaScript, used Redis and Supabase to manage conversation state and persist data, and handled integration failures.',
        'JavaScriptでコンポーネントと業務ロジックを実装し、RedisとSupabaseで会話の状態管理とデータの永続化を行い、連携時の障害にも対応しました。',
      ),
    ],
  },
  {
    name: 'MSCON Informática',
    dates: ['2023-03', '2025-05'],
    location: 'São Paulo, SP',
    title: tr('Técnico de Informática', 'IT Technician', 'ITサポート技術者'),
    body: [
      tr(
        'Prestei suporte técnico a clientes, diagnostiquei e resolvi incidentes de hardware e software e realizei manutenção de equipamentos e da infraestrutura corporativa de TI. Analisei problemas de conectividade de rede e implementei soluções para restabelecer o acesso dos usuários.',
        'I provided customer support, diagnosed and resolved hardware and software incidents, maintained equipment and corporate IT infrastructure, and investigated network connectivity issues to restore user access.',
        '顧客の技術サポートを担当し、ハードウェアとソフトウェアの障害を診断・解決しました。機器と社内ITインフラの保守に加え、ネットワーク接続の不具合を調査し、利用者の接続を復旧しました。',
      ),
    ],
  },
]
export const Education: Entry[] = [
  {
    name: 'Yoshi!',
    dates: ['2025-07', '2028-01'],
    mode: tr(
      'Em andamento (término previsto)',
      'In progress (expected end date)',
      '受講中（修了予定）',
    ),
    title: tr('Língua japonesa', 'Japanese Language', '日本語コース'),
    body: [
      tr(
        'Estudo hiragana, katakana e kanji, além de gramática, vocabulário, pronúncia e cultura japonesa. Pratico leitura, escrita, compreensão oral e conversação.',
        'I study hiragana, katakana, kanji, grammar, vocabulary, pronunciation and Japanese culture. I practice reading, writing, listening and conversation.',
        'ひらがな、カタカナ、漢字、文法、語彙、発音、日本文化を学び、読む・書く・聞く・話す力を磨いています。',
      ),
      tr(
        'Yo! — No primeiro semestre, criei uma aplicação web em React com mecânicas de jogo para memorizar hiragana e katakana. Meus colegas e eu usamos os diferentes modos e níveis de treino para praticar os silabários.',
        'Yo! — In my first semester, I built a game-based React web app to help memorize hiragana and katakana. My classmates and I practiced using its different training modes and difficulty levels.',
        'Yo! — 最初の学期に、ひらがなとカタカナをゲーム感覚で覚えられるWebアプリをReactで開発しました。クラスメートと一緒に、さまざまなモードや難易度で練習しました。',
      ),
    ],
    link: {
      url: 'https://yo-dun.vercel.app/',
      label: tr('Praticar com o Yo!', 'Practice with Yo!', 'Yo! で練習する'),
    },
  },
  {
    name: 'Universidade Cruzeiro do Sul (UNICSUL)',
    dates: ['2024-08', '2026-06'],
    location: 'São Paulo, SP',
    title: tr(
      'Graduação tecnológica em Análise e Desenvolvimento de Sistemas',
      'Technology Degree in Systems Analysis and Development',
      'システム分析・開発専攻（技術系学位）',
    ),
    body: [
      tr(
        'Estudei engenharia de software e de requisitos, arquitetura e modelagem de sistemas, desenvolvimento de aplicações, bancos de dados e integração de sistemas. Apliquei métodos ágeis e práticas de gestão de projetos desde a análise do problema e o planejamento até a implementação e a evolução das aplicações.',
        'I studied software and requirements engineering, systems architecture and modeling, application development, databases and integration. I applied agile methods and project management practices from problem analysis and planning through implementation and ongoing improvements.',
        'ソフトウェア工学、要求工学、システム設計とモデリング、アプリ開発、データベース、システム連携を学びました。課題分析と計画から実装、改善まで、アジャイル手法とプロジェクト管理を実践しました。',
      ),
      tr(
        'Fala Ativa — No trabalho de conclusão de curso, desenvolvi uma plataforma para centralizar canais de denúncias públicas e facilitar o acesso de pessoas em situação de vulnerabilidade ou com dificuldades no uso de tecnologia. A solução prevê anonimato, proteção da privacidade, triagem automatizada e encaminhamento aos órgãos competentes com auxílio de IA.',
        'Fala Ativa — For my capstone, I developed a platform that brings public reporting channels together for people in vulnerable situations or who face barriers to using technology. It supports anonymous reporting, privacy protection, automated triage and AI-assisted routing to the appropriate authorities.',
        'Fala Ativa — 卒業制作では、社会的に弱い立場にある方やデジタル機器の利用が難しい方のために、公的機関への通報窓口を集約するプラットフォームを開発しました。匿名性とプライバシーに配慮し、AIによる自動分類と担当機関への振り分けを取り入れました。',
      ),
    ],
  },
  {
    name: 'Senac São Paulo',
    dates: ['2024-04', '2024-10'],
    title: tr(
      'Desenvolvimento de Sistemas para Internet · Formação complementar',
      'Web Systems Development · Continuing education',
      'Webシステム開発・専門講座',
    ),
    body: [
      tr(
        'Desenvolvi individualmente aplicações web com C# e ASP.NET, aplicando programação orientada a objetos. Integrei interfaces em HTML, CSS, Bootstrap e Razor a funcionalidades de back-end e bancos de dados relacionais com consultas SQL.',
        'I independently built object-oriented web applications with C# and ASP.NET. I integrated HTML, CSS, Bootstrap and Razor interfaces with back-end functionality and relational databases using SQL queries.',
        'C#とASP.NETでオブジェクト指向のWebアプリを個人開発しました。HTML、CSS、Bootstrap、Razorで作成した画面をバックエンドと連携させ、SQLでリレーショナルデータベースを操作しました。',
      ),
    ],
    link: {
      url: 'https://github.com/Beyaexe/CeuEscuro.UI',
      label: tr(
        'Ver CeuEscuro.UI no GitHub',
        'View CeuEscuro.UI on GitHub',
        'GitHubでCeuEscuro.UIを見る',
      ),
    },
  },
  {
    name: 'ETEC · Escola Técnica Estadual de São Paulo (Centro Paula Souza)',
    dates: ['2022-06', '2023-12'],
    location: 'São Paulo, SP',
    title: tr(
      'Técnico em Desenvolvimento de Sistemas',
      'Technical Diploma in Systems Development',
      'システム開発技術課程',
    ),
    body: [
      tr(
        'Estudei lógica de programação, orientação a objetos, engenharia de software, levantamento e análise de requisitos, modelagem de sistemas e bancos de dados. Desenvolvi aplicações web e móveis com front-end, back-end, APIs, persistência e regras de negócio. Trabalhei com métodos ágeis e versionamento de código.',
        'I studied programming logic, object-oriented programming, software engineering, requirements gathering and analysis, systems modeling and databases. I built web and mobile apps with front-end and back-end components, APIs, persistence and business logic, using agile methods and version control.',
        'プログラミングの論理、オブジェクト指向、ソフトウェア工学、要件の収集・分析、システムとデータベースの設計を学びました。アジャイル手法とバージョン管理を活用し、Web・モバイルアプリの画面、バックエンド、API、データ永続化、業務ロジックを実装しました。',
      ),
      tr(
        'Connect Student — Idealizei e desenvolvi uma rede social móvel para alunos, professores e equipes institucionais. Usei arquitetura multi-tenant e controle de acesso por papéis (RBAC). A aplicação reúne perfis, informações acadêmicas, publicações institucionais, comunicação, solicitações e compartilhamento de arquivos. A versão inicial foi publicada na Google Play.',
        'Connect Student — I designed and built a mobile social network for students, teachers and staff with multi-tenant architecture and role-based access control (RBAC). It includes profiles, academic information, institutional posts, messaging, requests and file sharing. The initial release was published on Google Play.',
        'Connect Student — 学生、教員、職員向けのモバイルSNSを企画・開発しました。マルチテナント構成とロールベースのアクセス制御（RBAC）を採用し、プロフィール、学業情報、学校からのお知らせ、メッセージ、申請、ファイル共有を実装しました。初版はGoogle Playで公開されました。',
      ),
    ],
  },
  {
    name: 'Escola de Artes SAGA',
    dates: ['2022-02', '2023-02'],
    title: tr(
      'Modelagem e Animação em 3D · Curso livre',
      '3D Modeling and Animation · Short course',
      '3Dモデリング・アニメーション講座',
    ),
    body: [
      tr(
        'Estudei geometria tridimensional, modelagem poligonal, edição de malhas, escultura digital e composição de cenas com Blender e ZBrush. Trabalhei com quadros-chave e interpolação de movimentos.',
        'I studied 3D geometry, polygon modeling, mesh editing, digital sculpting and scene composition using Blender and ZBrush. I worked with keyframes and motion interpolation.',
        'BlenderとZBrushで立体幾何、ポリゴンモデリング、メッシュ編集、デジタル造形、シーン構成を学び、キーフレームと動きの補間を実践しました。',
      ),
      tr(
        'Curta-metragem autoral — Como trabalho de conclusão, produzi individualmente um curta em 3D. Criei o personagem e cuidei da modelagem, do rigging, da animação, da direção e da edição audiovisual.',
        'Original short film — For my final project, I produced a 3D short film independently, handling character creation, modeling, rigging, animation, direction and audiovisual editing.',
        '自主制作短編映画 — 修了制作として3D短編映画を一人で制作しました。キャラクター制作、モデリング、リギング、アニメーション、監督、映像・音声の編集を担当しました。',
      ),
    ],
    link: {
      url: 'https://drive.google.com/file/d/1G0YwkXI1l6d7a7hCYJgSylqAYQ9IFqui/view',
      label: tr('Assistir ao curta em 3D', 'Watch the 3D short film', '3D短編映画を見る'),
    },
  },
  {
    name: 'Nova MicroWay',
    dates: ['2017-02', '2019-02'],
    title: tr(
      'Rotinas administrativas e secretariado · Qualificação profissional',
      'Office Administration and Secretarial Skills · Vocational training',
      '一般事務・秘書業務の職業訓練',
    ),
    body: [
      tr(
        'Durante dois anos, estudei fundamentos de administração e informática aplicada ao ambiente corporativo, com ênfase em Word e Excel do Microsoft Office.',
        'I spent two years studying the fundamentals of administration and business computing, with a focus on Microsoft Office, particularly Word and Excel.',
        '2年間にわたり、事務管理の基礎と業務でのIT活用を学び、特にMicrosoft OfficeのWordとExcelを重点的に習得しました。',
      ),
    ],
  },
]
