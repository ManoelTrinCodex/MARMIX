# Arquitetura do Marmix

## Visão Geral

O **Marmix** é uma plataforma completa de gestão e atendimento automatizado para marmitarias e restaurantes que vendem marmitex, integrando WhatsApp (via Evolution API), automação com n8n, inteligência artificial (Gemini) e banco de dados PostgreSQL (Supabase).

---

## Diagrama de Arquitetura

```mermaid
graph TB
    subgraph "Cliente"
        A[WhatsApp Cliente] --> B[Evolution API]
    end
    
    subgraph "Infraestrutura Docker"
        B --> C[n8n Workflow Atendimento]
        C --> D[Next.js API /agente/atendimento]
        D --> E[(Supabase PostgreSQL)]
        D --> F[(Redis - Upstash)]
        D --> G[Gemini AI]
    end
    
    subgraph "Painel Administrativo"
        H[Next.js Dashboard] --> E
        H --> I[Supabase Storage]
        H --> J[Evolution API Management]
    end
    
    subgraph "Gerenciamento WhatsApp"
        K[n8n Workflow Conexão] --> B
        J --> K
    end
```

---

## Componentes Principais

### 1. **Frontend - Next.js 15 (App Router)**
- **Painel Administrativo** (`/painel/*`): Dashboard, produtos, funcionários, configurações, WhatsApp
- **Páginas Públicas** (`/publicPage/*`): Login, registro, recuperação de senha
- **API Routes** (`/api/*`): Endpoints para agente, auth, produtos, configurações, integrações

### 2. **Backend - Módulos Organizados por Domínio**
```
modules/
├── auth/           # Autenticação e perfis
├── company/        # Perfil da empresa, configurações
├── products/       # Catálogo, categorias, variações, estoque
├── settings/       # Horários, prompts, exceções
├── whatsapp/       # Evolution API, webhooks, conexões
```

### 3. **Banco de Dados - Supabase (PostgreSQL)**
Principais tabelas:
- `profiles` - Usuários e admins (multi-tenant)
- `company_profiles` - Dados da empresa/marmitaria
- `products` / `product_categories` / `product_variants` - Catálogo completo
- `customers` / `customer_addresses` - Clientes e endereços
- `orders` / `order_items` - Pedidos
- `agent_settings` / `agent_business_hours` - Configurações do agente IA
- `agent_prompt_templates` - Prompts por escopo (geral, produtos, pedidos, etc.)
- `whatsapp_connections` - Metadados da instância Evolution

### 4. **Integração WhatsApp - Evolution API + n8n**
- **Evolution API**: Gerencia instâncias WhatsApp, webhooks, QR Codes
- **n8n**: Dois workflows separados:
  - *Conexão*: Criação/reconexão de instâncias (já funcional)
  - *Atendimento*: Recebe mensagens, normaliza, chama API Next.js, envia respostas
- **Next.js API**: Endpoint interno `/api/agente/atendimento` processa a lógica do agente

### 5. **Inteligência Artificial - Google Gemini**
- Cliente em `libs/ia/gemini.js`
- Recebe: prompt do sistema (composto por templates do admin), histórico da conversa, catálogo relevante
- Retorna: Decisão estruturada (responder, não responder, transferir para humano)
- Contexto isolado por tenant via `admin_id`

### 6. **Cache e Estado - Redis (Upstash)**
- Histórico de conversas (TTL: 23 horas)
- Pausa de atendimento humano (TTL: 1 hora)
- Rate limiting
- Chaves isoladas por `tenant:instance:conversation`

---

## Fluxo de Atendimento Automatizado

```mermaid
sequenceDiagram
    participant Client as Cliente WhatsApp
    participant Evolution as Evolution API
    participant N8N as n8n Workflow Atendimento
    participant API as Next.js /api/agente/atendimento
    participant DB as Supabase
    participant Redis as Redis (Upstash)
    participant Gemini as Gemini AI

    Client->>Evolution: Envia mensagem
    Evolution->>N8N: Webhook evento mensagem
    N8N->>N8N: Normaliza (instância, telefone, msg_id, fromMe)
    N8N->>API: POST /api/agente/atendimento (payload normalizado)
    API->>DB: Resolve tenant por instância WhatsApp
    API->>DB: Verifica horário de atendimento
    API->>Redis: Verifica pausa humana (transferência)
    API->>Redis: Carrega histórico conversa (TTL 23h)
    API->>DB: Busca prompts ativos + catálogo relevante
    API->>Gemini: Envia prompt composto + histórico
    Gemini-->>API: Decisão estruturada (responder/não responder/transferir)
    API-->>N8N: Retorna decisão
    alt Decisão = Responder
        N8N->>Evolution: Envia resposta via API
        Evolution->>Client: Entrega mensagem
    else Decisão = Transferir
        API->>Redis: Registra pausa (TTL 1h)
    end
```

---

## Multi-tenancy (Isolamento por Empresa)

Todas as tabelas principais possuem `admin_id` referenciando `profiles.id` (conta raiz/admin).

**Políticas RLS (Row Level Security):**
- Usuários só acessam dados do próprio `admin_id`
- `agent_current_admin_id()` resolve o tenant da sessão
- `agent_is_workspace_admin()` valida se é admin raiz
- Service role (backend) tem acesso total para operações autorizadas

---

## Segurança

- **Variáveis de ambiente**: `.env.local` (nunca commitado)
- **API Keys**: Evolution, Supabase, Gemini, Upstash apenas no servidor
- **Autenticação**: Supabase Auth (email/senha + OAuth Google)
- **Webhook n8n → Next.js**: Segredo compartilhado servidor-a-servidor (não `body.apikey`)
- **RLS**: Isolamento total entre tenants no banco
- **Validação**: Zod schemas em todas as entradas de API
- **Rate Limiting**: Upstash Redis nas rotas públicas

---

## Tecnologias Utilizadas

| Camada | Tecnologia | Versão |
|--------|------------|--------|
| Framework | Next.js | 15.4.6 (App Router) |
| Runtime | React | 19.3.0 |
| Estilização | Tailwind CSS | 4.3.3 |
| Banco de Dados | Supabase (PostgreSQL) | - |
| ORM/Client | @supabase/supabase-js | 2.119.1 |
| Auth | @supabase/ssr | 0.12.7 |
| IA | Google Gemini | @google/genai 3.6.1 |
| Cache/Queue | Upstash Redis | 1.41.1 |
| Rate Limit | @upstash/ratelimit | 2.2.2 |
| Validação | Zod | 4.6.7 |
| Estado UI | Zustand | 5.1.0 |
| Notificações | react-hot-toast | 2.6.1 |
| Ícones | react-icons | 5.7.0 |
| Mapas | Leaflet | 1.9.4 |
| WhatsApp | Evolution API | 2.x (Docker) |
| Automação | n8n | Latest (Docker) |
| Containerização | Docker Compose | - |

---

## Estrutura de Pastas Principais

```
trin-agent/
├── app/                    # Next.js App Router
│   ├── (painel)/          # Rotas protegidas (dashboard)
│   ├── (publicPage)/      # Rotas públicas (auth)
│   └── api/               # API Routes
├── components/            # Componentes React compartilhados
│   ├── layout/           # Layout components (Header, Sidebar)
│   └── ui/               # UI primitives (Button, Input, DataTable, etc.)
├── modules/              # Lógica de negócio por domínio
│   ├── auth/
│   ├── company/
│   ├── products/
│   ├── settings/
│   └── whatsapp/
├── libs/                 # Bibliotecas e utilitários compartilhados
│   ├── errors/
│   ├── ia/
│   ├── permissions/
│   ├── redis/
│   └── supabase/
├── supabase/             # Migrations SQL
├── docs/                 # Documentação do projeto
├── instrucoes/           # Planos de implementação
├── tests/                # Testes automatizados
├── utils/                # Formatters, validators
├── docker-compose.yml    # Orquestração local
└── package.json
```

---

## Variáveis de Ambiente Principais

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Evolution API
EVOLUTION_SERVER_URL=
EVOLUTION_API_KEY=
EVOLUTION_DATABASE_URI=
EVOLUTION_REDIS_PASSWORD=

# n8n
N8N_HOST=
N8N_PROTOCOL=
N8N_WEBHOOK_URL=
N8N_ENCRYPTION_KEY=
N8N_USER=
N8N_PASSWORD=

# Gemini AI
GEMINI_API_KEY=

# Upstash Redis (Rate Limit / Cache App)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# App
NEXT_PUBLIC_APP_URL=
```

---

## Comandos de Desenvolvimento

```bash
# Instalar dependências
npm install

# Desenvolvimento (Turbopack)
npm run dev

# Build de produção
npm run build

# Iniciar produção
npm start

# Lint
npm run lint

# Testes
npm test

# Subir infraestrutura Docker
docker-compose up -d

# Ver logs
docker-compose logs -f
```

---

## Próximos Passos (Roadmap)

Consulte [PLANO_IMPLEMENTACAO.md](./PLANO_IMPLEMENTACAO.md) para o plano detalhado de implementação do agente de IA para WhatsApp.