import type { Locale } from './profile'

type Text = Record<Locale, string>

const tr = (pt: string, es: string, en: string, ja: string): Text => ({ 'pt-BR': pt, 'es-419': es, en, ja })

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
    mode: tr('Híbrido', 'Híbrido', 'Hybrid', 'ハイブリッド勤務'),
    title: tr('Desenvolvedor back-end', 'Desarrollador back-end', 'Back-end Developer', 'バックエンド開発者'),
    body: [
      tr(
        "A TRKBIT é uma intermediadora de ativos virtuais, especializada no mercado cripto.\n\nAtuação em engenharia e desenvolvimento de software para os mercados financeiro e de criptoativos, com ênfase em arquitetura back-end, segurança de APIs, modelagem e persistência de dados, integração e evolução de sistemas.",
        'TRKBIT es una empresa intermediaria de activos virtuales especializada en el mercado de criptoactivos.\n\nTrabajé en ingeniería y desarrollo de software para los mercados financiero y de criptoactivos, con énfasis en arquitectura back-end, seguridad de API, modelado y persistencia de datos, integración y evolución de sistemas.',
        "TRKBIT is a virtual asset intermediary specializing in the crypto market.\n\nI worked in software engineering and development for the financial and crypto asset markets, focusing on back-end architecture, API security, data modeling and persistence, and system integration and evolution.",
        "TRKBITは、暗号資産市場を専門とするデジタル資産の仲介事業者です。\n\n金融・暗号資産市場向けのソフトウェアエンジニアリングと開発を担当し、バックエンドアーキテクチャ、APIセキュリティ、データモデリングと永続化、システム連携および既存システムの改善に注力しました。",
      ),
      tr(
        "Analisei requisitos e defini soluções técnicas para desenvolvimento e evolução de APIs REST, serviços e regras de negócio, aplicando arquitetura modular, injeção de dependência e separação de responsabilidades com TypeScript, Node.js e NestJS.",
        'Analicé requisitos y definí soluciones técnicas para desarrollar y mejorar API REST, servicios y reglas de negocio. Apliqué arquitectura modular, inyección de dependencias y separación de responsabilidades con TypeScript, Node.js y NestJS.',
        "I analyzed requirements and defined technical solutions for building and evolving REST APIs, services, and business rules, applying modular architecture, dependency injection, and separation of concerns with TypeScript, Node.js, and NestJS.",
        "要件を分析し、REST API、サービス、業務ルールの開発・改善に向けた技術的な解決策を定義しました。TypeScript、Node.js、NestJSを使用し、モジュール化、依存性注入、関心の分離を適用しました。",
      ),
      tr(
        "Fortaleci a segurança de APIs e o isolamento de dados em sistemas multi-tenant, implementando controle de acesso baseado em papéis (RBAC), autorização por escopos, JWT, guards, decorators e controle de funcionalidades (feature flags).",
        'Reforcé la seguridad de las API y el aislamiento de datos en sistemas multi-tenant mediante control de acceso basado en roles (RBAC), autorización por ámbitos, JWT, guards, decoradores y mecanismos de activación de funcionalidades (feature flags).',
        "I strengthened API security and data isolation in multi-tenant systems by implementing role-based access control (RBAC), scope-based authorization, JWTs, guards, decorators, and feature flags.",
        "マルチテナントシステムで、ロールベースのアクセス制御（RBAC）、スコープベースの認可、JWT、ガード、デコレーター、機能フラグを実装し、APIのセキュリティとデータの分離を強化しました。",
      ),
      tr(
        "Realizei modelagem de bancos de dados relacionais, desenvolvimento de consultas complexas, gerenciamento de transações e versionamento de schemas mediante migrations, utilizando SQL, MySQL e TypeORM.",
        'Modelé bases de datos relacionales, desarrollé consultas complejas, gestioné transacciones y controlé las versiones de los esquemas mediante migraciones con SQL, MySQL y TypeORM.',
        "I modeled relational databases, wrote complex queries, managed transactions, and versioned database schemas through migrations using SQL, MySQL, and TypeORM.",
        "SQL、MySQL、TypeORMを使用し、リレーショナルデータベースのモデリング、複雑なクエリの作成、トランザクション管理、マイグレーションによるスキーマのバージョン管理を行いました。",
      ),
      tr(
        "Desenvolvi e padronizei funcionalidades, contratos de APIs, validações de dados, mecanismos de auditoria e tratamento de exceções, contemplando integrações com aplicações front-end.",
        'Desarrollé y estandaricé funcionalidades, contratos de API, validaciones de datos, mecanismos de auditoría y manejo de excepciones, incluidas las integraciones con aplicaciones front-end.',
        "I developed and standardized features, API contracts, data validation, auditing mechanisms, and exception handling, including for integrations with front-end applications.",
        "フロントエンドアプリケーションとの連携も含め、機能、APIコントラクト、データ検証、監査の仕組み、例外処理を開発・標準化しました。",
      ),
      tr(
        "Diagnostiquei e corrigi problemas de concorrência, integridade de dados e segurança, realizando refatorações e melhorias contínuas na confiabilidade dos sistemas.",
        'Diagnostiqué y corregí problemas de concurrencia, integridad de datos y seguridad. Refactoricé el código y mejoré continuamente la confiabilidad de los sistemas.',
        "I diagnosed and fixed concurrency, data integrity, and security issues, refactoring code and continuously improving system reliability.",
        "並行処理、データ整合性、セキュリティの問題を診断・修正し、リファクタリングと継続的な改善を通じてシステムの信頼性を高めました。",
      ),
      tr(
        "Atuei em ambientes de desenvolvimento utilizando Node, Bun, Docker e Docker Compose, realizando testes de APIs com Postman e cURL, versionamento com Git, revisão de código e merge requests via GitLab, em colaboração com QA, liderança técnica e equipe de desenvolvimento.",
        'Trabajé en entornos de desarrollo con Node, Bun, Docker y Docker Compose. Probé API con Postman y cURL, gestioné versiones con Git y participé en revisiones de código y solicitudes de fusión en GitLab junto con el equipo de QA, los líderes técnicos y el equipo de desarrollo.',
        "I worked in development environments using Node, Bun, Docker, and Docker Compose. I tested APIs with Postman and cURL, managed versions with Git, and handled code reviews and merge requests in GitLab in collaboration with QA, technical leads, and the development team.",
        "Node、Bun、Docker、Docker Composeを用いた開発環境で、PostmanとcURLによるAPIテスト、Gitでのバージョン管理、GitLabでのコードレビューとマージリクエスト対応を行いました。QA担当者、技術リーダー、開発チームと連携して進めました。",
      ),
    ],
  },
  {
    name: 'SimplesDesk',
    dates: ['2025-05', '2026-06'],
    location: 'São Paulo, SP',
    mode: tr('Remoto', 'Remoto', 'Remote', 'リモート勤務'),
    title: tr(
      'Analista de Sistemas e Automação',
      'Analista de sistemas y automatización',
      'Systems and Automation Analyst',
      'システム・自動化アナリスト',
    ),
    body: [
      tr(
        "A SimplesDesk é uma plataforma SaaS de atendimento omnichannel, automação de processos e inteligência artificial, voltada à centralização de serviços e à otimização das operações de empresas de diferentes segmentos.\n\nAtuação em engenharia de software, hiperautomação e desenvolvimento de soluções com inteligência artificial, abrangendo análise de processos, arquitetura de agentes autônomos, integração entre sistemas e implantação de soluções personalizadas para diferentes segmentos de negócio.",
        'SimplesDesk es una plataforma SaaS de atención omnicanal, automatización de procesos e inteligencia artificial que centraliza servicios y optimiza las operaciones de empresas de distintos sectores.\n\nTrabajé en ingeniería de software, hiperautomatización y desarrollo de soluciones de inteligencia artificial. Analicé procesos, diseñé la arquitectura de agentes autónomos, integré sistemas e implementé soluciones a medida para distintos sectores.',
        "SimplesDesk is a SaaS platform for omnichannel customer support, process automation, and artificial intelligence. It helps companies across industries centralize their services and streamline operations.\n\nI worked in software engineering, hyperautomation, and AI solution development, covering process analysis, autonomous agent architecture, system integration, and deployment of tailored solutions for different industries.",
        "SimplesDeskは、オムニチャネルの顧客対応、業務プロセスの自動化、AIを提供するSaaSプラットフォームです。さまざまな業種の企業で、サービスの一元化と業務の効率化を支援しています。\n\nソフトウェアエンジニアリング、ハイパーオートメーション、AIソリューション開発を担当しました。プロセス分析、自律型エージェントのアーキテクチャ設計、システム連携、業種ごとのカスタムソリューション導入に携わりました。",
      ),
      tr(
        "Desenvolvi agentes autônomos de IA e automações personalizadas com n8n e grandes modelos de linguagem (LLMs), incluindo GPT, Gemini e Claude, reduzindo em 85% as atividades operacionais manuais.",
        'Desarrollé agentes autónomos de IA y automatizaciones a medida con n8n y grandes modelos de lenguaje (LLM), entre ellos GPT, Gemini y Claude. Con ello reduje en un 85 % las tareas operativas manuales.',
        "I developed autonomous AI agents and custom automations using n8n and large language models (LLMs), including GPT, Gemini, and Claude, reducing manual operational tasks by 85%.",
        "n8nとGPT、Gemini、Claudeなどの大規模言語モデル（LLM）を用いて、自律型AIエージェントと個別要件に合わせた自動化を開発し、手作業で行う業務を85％削減しました。",
      ),
      tr(
        "Projetei e implementei integrações via APIs REST, webhooks e requisições HTTP, conectando CRMs, ERPs, sistemas de agendamento, plataformas SaaS e canais como WhatsApp Business (API oficial), Facebook e Instagram, conforme as diretrizes da Meta.",
        'Diseñé e implementé integraciones mediante API REST, webhooks y solicitudes HTTP. Conecté sistemas CRM y ERP, sistemas de gestión de citas, plataformas SaaS y canales como WhatsApp Business (API oficial), Facebook e Instagram, de acuerdo con las pautas de Meta.',
        "I designed and implemented integrations using REST APIs, webhooks, and HTTP requests, connecting CRM and ERP systems, scheduling systems, SaaS platforms, and channels such as WhatsApp Business (official API), Facebook, and Instagram in line with Meta guidelines.",
        "REST API、Webhook、HTTPリクエストを用いた連携を設計・実装しました。CRM、ERP、予約システム、SaaSプラットフォームのほか、WhatsApp Business（公式API）、Facebook、Instagramなどのチャネルを、Metaのガイドラインに沿って接続しました。",
      ),
      tr(
        "Arquitetei agentes de IA conversacionais aplicando Prompt Engineering, MCP (Model Context Protocol), Function Calling, Tool Calling e Structured Output, com mecanismos de processamento de áudio, memória e contexto conversacional, qualificação automatizada de leads, fallback e transferência de atendimento para operadores humanos (Handoff).",
        'Diseñé la arquitectura de agentes conversacionales de IA con ingeniería de prompts, MCP (Model Context Protocol), Function Calling, Tool Calling y Structured Output. Incorporé procesamiento de audio, memoria y contexto conversacional, calificación automática de clientes potenciales, mecanismos de respaldo y transferencia de la atención a operadores humanos (handoff).',
        "I architected conversational AI agents using prompt engineering, Model Context Protocol (MCP), function calling, tool calling, and structured output. The agents supported audio processing, conversational memory and context, automated lead qualification, fallback handling, and handoff to human operators.",
        "プロンプトエンジニアリング、Model Context Protocol（MCP）、Function Calling、Tool Calling、Structured Outputを活用し、対話型AIエージェントを設計しました。音声処理、会話の記憶と文脈管理、見込み顧客の自動選別、フォールバック、有人オペレーターへの引き継ぎ（ハンドオフ）の仕組みを組み込みました。",
      ),
      tr(
        "Desenvolvi soluções back-end e implementei regras de negócio com JavaScript, Redis e Supabase, contemplando gerenciamento de estado, persistência de dados e tratamento de falhas.",
        'Desarrollé soluciones back-end e implementé reglas de negocio con JavaScript, Redis y Supabase para gestionar el estado, la persistencia de datos y el manejo de errores.',
        "I developed back-end solutions and implemented business rules with JavaScript, Redis, and Supabase, covering state management, data persistence, and failure handling.",
        "JavaScript、Redis、Supabaseを用いて、状態管理、データの永続化、障害処理を含むバックエンドのソリューションを開発し、業務ルールを実装しました。",
      ),
      tr(
        "Conduzi reuniões com clientes e stakeholders para levantamento de requisitos, mapeamento de processos e definição de soluções técnicas, atuando de ponta a ponta no desenvolvimento, implantação, manutenção e evolução contínua dos sistemas.",
        'Dirigí reuniones con clientes y otras partes interesadas para recopilar requisitos, documentar procesos y definir soluciones técnicas. Participé en todo el ciclo de desarrollo, implementación, mantenimiento y mejora continua de los sistemas.',
        "I led meetings with clients and stakeholders to gather requirements, map processes, and define technical solutions. I worked across the full lifecycle, from development and deployment to maintenance and ongoing system improvements.",
        "顧客やステークホルダーとの会議を進行し、要件のヒアリング、業務プロセスの可視化、技術的な解決策の策定を行いました。開発・導入から保守、継続的なシステム改善まで一貫して携わりました。",
      ),
    ],
  },
  {
    name: 'MSCON Informática',
    dates: ['2023-03', '2025-05'],
    location: 'São Paulo, SP',
    title: tr('Técnico de Informática', 'Técnico en informática', 'IT Technician', 'ITサポート技術者'),
    body: [
      tr(
        'Prestei suporte técnico a clientes, diagnostiquei e resolvi incidentes de hardware e software e realizei manutenção de equipamentos e da infraestrutura corporativa de TI. Analisei problemas de conectividade de rede e implementei soluções para restabelecer o acesso dos usuários.',
        'Brindé soporte técnico a clientes, diagnostiqué y resolví incidentes de hardware y software, y realicé el mantenimiento de equipos y de la infraestructura informática de la empresa. Analicé problemas de conectividad de red e implementé soluciones para restablecer el acceso de los usuarios.',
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
      'En curso (finalización prevista)',
      'In progress (expected end date)',
      '受講中（修了予定）',
    ),
    title: tr('Língua japonesa', 'Lengua japonesa', 'Japanese Language', '日本語コース'),
    body: [
      tr(
        'Estudo hiragana, katakana e kanji, além de gramática, vocabulário, pronúncia e cultura japonesa. Pratico leitura, escrita, compreensão oral e conversação.',
        'Estudio hiragana, katakana y kanji, además de gramática, vocabulario, pronunciación y cultura japonesa. Practico lectura, escritura, comprensión auditiva y conversación.',
        'I study hiragana, katakana, kanji, grammar, vocabulary, pronunciation and Japanese culture. I practice reading, writing, listening and conversation.',
        'ひらがな、カタカナ、漢字、文法、語彙、発音、日本文化を学び、読む・書く・聞く・話す力を磨いています。',
      ),
      tr(
        'Yo! — No primeiro semestre, criei uma aplicação web em React com mecânicas de jogo para memorizar hiragana e katakana. Meus colegas e eu usamos os diferentes modos e níveis de treino para praticar os silabários.',
        'Yo! — En el primer semestre creé una aplicación web en React con mecánicas de juego para memorizar hiragana y katakana. Mis compañeros y yo usamos los distintos modos y niveles de práctica para aprender los silabarios.',
        'Yo! — In my first semester, I built a game-based React web app to help memorize hiragana and katakana. My classmates and I practiced using its different training modes and difficulty levels.',
        'Yo! — 最初の学期に、ひらがなとカタカナをゲーム感覚で覚えられるWebアプリをReactで開発しました。クラスメートと一緒に、さまざまなモードや難易度で練習しました。',
      ),
    ],
    link: {
      url: 'https://yo-dun.vercel.app/',
      label: tr('Praticar com o Yo!', 'Practicar con Yo!', 'Practice with Yo!', 'Yo! で練習する'),
    },
  },
  {
    name: 'Universidade Cruzeiro do Sul (UNICSUL)',
    dates: ['2024-08', '2026-06'],
    location: 'São Paulo, SP',
    title: tr(
      'Graduação tecnológica em Análise e Desenvolvimento de Sistemas',
      'Carrera tecnológica en Análisis y Desarrollo de Sistemas',
      'Technology Degree in Systems Analysis and Development',
      'システム分析・開発専攻（技術系学位）',
    ),
    body: [
      tr(
        'Estudei engenharia de software e de requisitos, arquitetura e modelagem de sistemas, desenvolvimento de aplicações, bancos de dados e integração de sistemas. Apliquei métodos ágeis e práticas de gestão de projetos desde a análise do problema e o planejamento até a implementação e a evolução das aplicações.',
        'Estudié ingeniería de software y de requisitos, arquitectura y modelado de sistemas, desarrollo de aplicaciones, bases de datos e integración de sistemas. Apliqué métodos ágiles y prácticas de gestión de proyectos desde el análisis del problema y la planificación hasta la implementación y evolución de las aplicaciones.',
        'I studied software and requirements engineering, systems architecture and modeling, application development, databases and integration. I applied agile methods and project management practices from problem analysis and planning through implementation and ongoing improvements.',
        'ソフトウェア工学、要求工学、システム設計とモデリング、アプリ開発、データベース、システム連携を学びました。課題分析と計画から実装、改善まで、アジャイル手法とプロジェクト管理を実践しました。',
      ),
      tr(
        'Fala Ativa — No trabalho de conclusão de curso, desenvolvi uma plataforma para centralizar canais de denúncias públicas e facilitar o acesso de pessoas em situação de vulnerabilidade ou com dificuldades no uso de tecnologia. A solução prevê anonimato, proteção da privacidade, triagem automatizada e encaminhamento aos órgãos competentes com auxílio de IA.',
        'Fala Ativa — Para mi proyecto de graduación desarrollé una plataforma que centraliza los canales de denuncias públicas y facilita el acceso de personas en situación de vulnerabilidad o con dificultades para usar la tecnología. La solución contempla el anonimato, la protección de la privacidad, la clasificación automática y la derivación de las denuncias a las autoridades competentes con ayuda de IA.',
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
      'Desarrollo de sistemas para Internet · Formación complementaria',
      'Web Systems Development · Continuing education',
      'Webシステム開発・専門講座',
    ),
    body: [
      tr(
        "Formação complementar em desenvolvimento de aplicações web com C# e ASP.NET, abrangendo programação orientada a objetos, desenvolvimento front-end e back-end, integração com bancos de dados relacionais e consultas SQL.\n\nAplicação prática dos conhecimentos por meio de projetos individuais, utilizando HTML, CSS, Bootstrap e Razor para construção de interfaces web integradas às funcionalidades do sistema.",
        'Formación complementaria en desarrollo de aplicaciones web con C# y ASP.NET. Estudié programación orientada a objetos, desarrollo front-end y back-end, integración con bases de datos relacionales y consultas SQL.\n\nApliqué lo aprendido en proyectos individuales con HTML, CSS, Bootstrap y Razor para crear interfaces web integradas con las funciones del sistema.',
        "Continuing education in web application development with C# and ASP.NET, covering object-oriented programming, front-end and back-end development, relational database integration, and SQL queries.\n\nI applied what I learned in individual projects, using HTML, CSS, Bootstrap, and Razor to build web interfaces integrated with system functionality.",
        "C#とASP.NETを用いたWebアプリケーション開発の専門講座を受講しました。オブジェクト指向プログラミング、フロントエンド・バックエンド開発、リレーショナルデータベースとの連携、SQLクエリを学びました。\n\n個人プロジェクトで学んだ内容を実践し、HTML、CSS、Bootstrap、Razorを使って、システムの機能と連携するWebインターフェースを構築しました。",
      ),
    ],
    link: {
      url: 'https://github.com/Beyaexe/CeuEscuro.UI',
      label: tr(
        'Ver CeuEscuro.UI no GitHub',
        'Ver CeuEscuro.UI en GitHub',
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
      'Técnico en Desarrollo de Sistemas',
      'Technical Diploma in Systems Development',
      'システム開発技術課程',
    ),
    body: [
      tr(
        'Estudei lógica de programação, orientação a objetos, engenharia de software, levantamento e análise de requisitos, modelagem de sistemas e bancos de dados. Desenvolvi aplicações web e móveis com front-end, back-end, APIs, persistência e regras de negócio. Trabalhei com métodos ágeis e versionamento de código.',
        'Estudié lógica de programación, orientación a objetos, ingeniería de software, recopilación y análisis de requisitos, modelado de sistemas y bases de datos. Desarrollé aplicaciones web y móviles con front-end, back-end, API, persistencia de datos y reglas de negocio. Trabajé con métodos ágiles y control de versiones.',
        'I studied programming logic, object-oriented programming, software engineering, requirements gathering and analysis, systems modeling and databases. I built web and mobile apps with front-end and back-end components, APIs, persistence and business logic, using agile methods and version control.',
        'プログラミングの論理、オブジェクト指向、ソフトウェア工学、要件の収集・分析、システムとデータベースの設計を学びました。アジャイル手法とバージョン管理を活用し、Web・モバイルアプリの画面、バックエンド、API、データ永続化、業務ロジックを実装しました。',
      ),
      tr(
        'Connect Student — Idealizei e desenvolvi uma rede social móvel para alunos, professores e equipes institucionais. Usei arquitetura multi-tenant e controle de acesso por papéis (RBAC). A aplicação reúne perfis, informações acadêmicas, publicações institucionais, comunicação, solicitações e compartilhamento de arquivos. A versão inicial foi publicada na Google Play.',
        'Connect Student — Concebí y desarrollé una red social móvil para estudiantes, docentes y personal de instituciones educativas. Utilicé una arquitectura multi-tenant y control de acceso basado en roles (RBAC). La aplicación reúne perfiles, información académica, publicaciones institucionales, comunicación, solicitudes y archivos compartidos. La versión inicial se publicó en Google Play.',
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
      'Modelado y animación 3D · Curso libre',
      '3D Modeling and Animation · Short course',
      '3Dモデリング・アニメーション講座',
    ),
    body: [
      tr(
        'Estudei geometria tridimensional, modelagem poligonal, edição de malhas, escultura digital e composição de cenas com Blender e ZBrush. Trabalhei com quadros-chave e interpolação de movimentos.',
        'Estudié geometría tridimensional, modelado poligonal, edición de mallas, escultura digital y composición de escenas con Blender y ZBrush. Trabajé con fotogramas clave e interpolación de movimientos.',
        'I studied 3D geometry, polygon modeling, mesh editing, digital sculpting and scene composition using Blender and ZBrush. I worked with keyframes and motion interpolation.',
        'BlenderとZBrushで立体幾何、ポリゴンモデリング、メッシュ編集、デジタル造形、シーン構成を学び、キーフレームと動きの補間を実践しました。',
      ),
      tr(
        'Curta-metragem autoral — Como trabalho de conclusão, produzi individualmente um curta em 3D. Criei o personagem e cuidei da modelagem, do rigging, da animação, da direção e da edição audiovisual.',
        'Cortometraje de autor — Como proyecto final produje por mi cuenta un cortometraje en 3D. Creé el personaje y me encargué del modelado, el rigging, la animación, la dirección y la edición audiovisual.',
        'Original short film — For my final project, I produced a 3D short film independently, handling character creation, modeling, rigging, animation, direction and audiovisual editing.',
        '自主制作短編映画 — 修了制作として3D短編映画を一人で制作しました。キャラクター制作、モデリング、リギング、アニメーション、監督、映像・音声の編集を担当しました。',
      ),
    ],
    link: {
      url: 'https://drive.google.com/file/d/1G0YwkXI1l6d7a7hCYJgSylqAYQ9IFqui/view',
      label: tr('Assistir ao curta em 3D', 'Ver el cortometraje en 3D', 'Watch the 3D short film', '3D短編映画を見る'),
    },
  },
  {
    name: 'Nova MicroWay',
    dates: ['2017-02', '2019-02'],
    title: tr(
      'Rotinas administrativas e secretariado · Qualificação profissional',
      'Procesos administrativos y secretariado · Formación profesional',
      'Office Administration and Secretarial Skills · Vocational training',
      '一般事務・秘書業務の職業訓練',
    ),
    body: [
      tr(
        'Durante dois anos, estudei fundamentos de administração e informática aplicada ao ambiente corporativo, com ênfase em Word e Excel do Microsoft Office.',
        'Durante dos años estudié fundamentos de administración e informática aplicada al entorno empresarial, con énfasis en Word y Excel de Microsoft Office.',
        'I spent two years studying the fundamentals of administration and business computing, with a focus on Microsoft Office, particularly Word and Excel.',
        '2年間にわたり、事務管理の基礎と業務でのIT活用を学び、特にMicrosoft OfficeのWordとExcelを重点的に習得しました。',
      ),
    ],
  },
]
