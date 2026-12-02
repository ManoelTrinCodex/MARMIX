# 🍱 Marmix - Plataforma de Gestão e Atendimento Automatizado para Marmitarias

<div align="center">

![Marmix Banner](public/marmix.png)

**Sistema completo para marmitarias: catálogo, pedidos, WhatsApp automatizado com IA (Gemini + NVIDIA Nemotron fallback) e gestão multi-tenant**

[![Next.js](https://img.shields.io/badge/Next.js-15.4.6-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.0-blue?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=flat-square&logo=supabase)](https://supabase.com/)
[![Google Gemini](https://img.shields.io/badge/Gemini_AI-1.5_Flash-4285F4?style=flat-square&logo=google)](https://ai.google.dev/)
[![NVIDIA Nemotron](https://img.shields.io/badge/NVIDIA_Nemotron-3_Ultra-76B900?style=flat-square&logo=nvidia)](https://www.nvidia.com/en-us/ai-data-science/foundation-models/nemotron-3-ultra/)
[![Evolution API](https://img.shields.io/badge/Evolution_API-WhatsApp-25D366?style=flat-square&logo=whatsapp)](https://evolution-api.com/)
[![n8n](https://img.shields.io/badge/n8n-Automation-EA4B71?style=flat-square&logo=n8n)](https://n8n.io/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker)](https://docs.docker.com/compose/)
[![Upstash Redis](https://img.shields.io/badge/Upstash_Redis-Rate_Limit-FF6B35?style=flat-square&logo=redis)](https://upstash.com/)

</div>

---

## 🎯 O Problema

**Marmitarias e pequenos restaurantes enfrentam desafios operacionais críticos:**

| Problema | Impacto |
|----------|---------|
| **Atendimento manual no WhatsApp** | Perda de pedidos fora do horário, erros humanos, tempo de resposta lento |
| **Gestão de cardápio dispersa** | Fotos no celular, preços em planilhas, estoque desatualizado |
| **Sem histórico de clientes** | Não sabe preferências, endereços, frequência de pedidos |
| **Falta de automação** | Tudo depende do dono estar online 24/7 |
| **Dificuldade de escalar** | Cada nova unidade replica processos manuais |

---

## 💡 A Ideia Original

> **"E se a marmitaria tivesse um atendente virtual que conhece o cardápio, horários, estoque e histórico do cliente — e responde automaticamente no WhatsApp como se fosse o próprio dono?"**

O **Marmix** nasceu da necessidade real de uma marmitaria que:
- Recebia 50+ mensagens/dia no WhatsApp
- Perdia pedidos à noite e fins de semana
- Tinha cardápio só no "zap" do dono
- Não conseguia contratar atendente full-time

A solução: **um agente de IA treinado com os dados da empresa, integrado ao WhatsApp real, que atende 24/7 e só chama humano quando necessário.**

---

## 🏗️ A Solução Adotada

### Arquitetura Híbrida: IA + Automação + Humano no Loop

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENTE WHATSAPP                          │
└─────────────────────────────┬───────────────────────────────────┘
                              │ Evolution API (Webhook)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      n8n WORKFLOW ATENDIMENTO                    │
│  • Normaliza mensagem (telefone, msg_id, fromMe, instância)     │
│  • Remove duplicatas, ignora mensagens próprias                 │
│  • Chama API interna Next.js com payload limpo                  │
└─────────────────────────────┬───────────────────────────────────┘
                              │ HTTP POST (segredo compartilhado)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  NEXT.JS API /api/agente/atendimento             │
│  1. Resolve TENANT pela instância WhatsApp (segurança)          │
│  2. Verifica HORÁRIO DE ATENDIMENTO (config por tenant)         │
│  3. Verifica PAUSA HUMANA no Redis (TTL 1h após transferência)  │
│  4. Carrega HISTÓRICO conversa Redis (TTL 23h)                  │
│  5. Busca PROMPTS ativos + CATÁLOGO relevante (Supabase)        │
│  6. Chama GEMINI com prompt composto + histórico                │
│  7. Retorna DECISÃO ESTRUTURADA: reply / no_reply / transfer    │
└─────────────────────────────┬───────────────────────────────────┘
                              │ Decisão JSON
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         n8n → EVOLUTION API                      │
│  • Se reply: envia resposta via Evolution API                   │
│  • Se transfer: registra pausa, notifica admin                  │
│  • Se no_reply: silencioso (fora de horário/pausa)              │
└─────────────────────────────────────────────────────────────────┘
```

### Diferenciais Técnicos

| Característica | Implementação |
|----------------|---------------|
| **Multi-tenant real** | RLS no PostgreSQL + `admin_id` em todas as tabelas |
| **Segurança** | Tenant resolvido **apenas** pela instância WhatsApp no banco (nunca confia no webhook) |
| **Contexto confiável** | IA recebe apenas dados validados do banco (preço, estoque, horários) — **nunca inventa** |
| **Humano no loop** | Transferência pausa IA por 1h; mensagens manuais não disparam IA |
| **Memória isolada** | Redis com chaves `tenant:instance:conversation` — zero vazamento entre clientes |
| **Prompts versionados** | Admin cadastra instruções por escopo (geral, produtos, pedidos, entrega) no painel |
| **Horários flexíveis** | Janelas semanais + exceções/feriados + timezone IANA por tenant |
| **Catálogo rico** | Produtos com variações, unidade/medida, estoque opcional, imagens no Supabase Storage |

---

## 🛠️ Stack Tecnológica

### Frontend
- **Next.js 15** (App Router, Server Components, Turbopack)
- **React 19** + **TypeScript**
- **Tailwind CSS 4** (design system próprio)
- **Zustand** (estado global leve)
- **React Hook Form + Zod** (validação)

### Backend & Banco
- **Supabase** (PostgreSQL + Auth + Storage + Realtime)
- **Row Level Security** nativo para multi-tenancy
- **Migrations incrementais** versionadas

### IA & Automação
- **Google Gemini 1.5 Flash** (rápido, barato, JSON mode)
- **n8n** (workflows visuais, self-hosted via Docker)
- **Evolution API** (WhatsApp Business API não-oficial, estável)

### Infraestrutura
- **Docker Compose** (dev/prod local)
- **Upstash Redis** (rate limit, cache, memória conversa)
- **Vercel** (deploy Next.js) ou VPS (Docker)

---

## 📁 Estrutura do Projeto

```
marmix/
├── app/                          # Next.js App Router
│   ├── (painel)/                # Rotas protegidas (dashboard admin)
│   │   ├── dashboard/           # Visão geral
│   │   ├── marmitex/            # Cardápio Marmitex
│   │   │   └── cardapio/        # CRUD itens + categorias
│   │   ├── employees/           # Funcionários (futuro)
│   │   ├── settings/            # Configurações empresa/horários/prompts
│   │   │   ├── business-hours/  # Horários de funcionamento
│   │   │   └── whatsapp/        # Conexão WhatsApp
│   │   └── whatsapp/            # Conexão WhatsApp (atalho)
│   ├── (publicPage)/            # Rotas públicas (auth)
│   │   ├── login/ | register/ | forgot-password/ | reset-password/
│   └── api/                     # API Routes
│       ├── auth/                # Autenticação Supabase
│       ├── marmitex/            # CRUD cardápio marmitex/categorias
│       ├── settings/            # Empresa, horários, prompts
│       ├── integrations/        # WhatsApp/Evolution
│       └── agente/atendimento/  # 🤖 Endpoint interno do agente IA
│
├── components/                   # Componentes React
│   ├── layout/                  # Header, Sidebar, DashboardLayout
│   └── ui/                      # Primitivas: Button, Input, DataTable, Modal...
│
├── modules/                      # Lógica de negócio por domínio
│   ├── auth/                    # Perfis, sessões, permissões
│   ├── company/                 # Perfil empresa, configurações
│   ├── marmitex/                # Cardápio da marmitaria (itens simplificados)
│   ├── settings/                # Horários, prompts, exceções
│   └── whatsapp/                # Evolution API, webhooks, conexões
│
├── libs/                         # Bibliotecas compartilhadas
│   ├── ia/gemini.js             # Cliente Gemini validado
│   ├── redis/ratelimit.js       # Rate limiting Upstash
│   ├── supabase/                # Clients (server, client, admin)
│   ├── errors/AppError.js       # Erros tipados
│   └── permissions/             # Helpers de permissão
│
├── supabase/                     # Migrations SQL
│   └── migrations/
│
├── docs/                         # 📚 Documentação
│   ├── ARQUITETURA.md           # Arquitetura completa
│   ├── PLANO_IMPLEMENTACAO.md   # Plano detalhado do agente IA
│   ├── API.md                   # Referência da API
│   └── DATABASE.md              # Schema do banco
│
├── docker-compose.yml            # Infra local (n8n, Evolution, Postgres, Redis)
├── package.json
└── README.md
```

---

## 🚀 Como Executar

### Pré-requisitos
- Node.js 20+
- Docker & Docker Compose
- Conta Supabase (projeto criado)
- Chave API Google Gemini
- Conta Upstash (Redis)

### 1. Clone e instale
```bash
git clone https://github.com/seu-usuario/marmix.git
cd marmix
npm install
```

### 2. Configure variáveis
```bash
cp .env.example .env.local
# Edite .env.local com suas credenciais
```

**Variáveis obrigatórias:**
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Evolution API
EVOLUTION_SERVER_URL=http://localhost:8080
EVOLUTION_API_KEY=sua-chave-secreta
EVOLUTION_DATABASE_URI=postgresql://postgres:senha@localhost:5432/evolution
EVOLUTION_REDIS_PASSWORD=senha-redis

# n8n
N8N_HOST=localhost
N8N_PROTOCOL=http
N8N_WEBHOOK_URL=http://localhost:5678/webhook
N8N_ENCRYPTION_KEY=chave-32-chars
N8N_USER=admin
N8N_PASSWORD=senha

# Gemini
GEMINI_API_KEY=sua-chave-gemini

# Upstash Redis (Rate Limit / Memória Agente)
UPSTASH_REDIS_REST_URL=https://xxx.upstash.io
UPSTASH_REDIS_REST_TOKEN=eyJ...

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Suba a infraestrutura
```bash
docker-compose up -d
# Aguarde healthchecks passarem (Postgres, Redis, Evolution, n8n)
```

### 4. Execute migrations no Supabase
```bash
# No painel Supabase > SQL Editor, execute o conteúdo de supabase.sql
# Ou use Supabase CLI: supabase db push
```

### 5. Configure n8n
1. Acesse `http://localhost:5678` (user/pass do .env)
2. Importe workflows:
   - **Conexão WhatsApp** (já funcional - não altere)
   - **Atendimento IA** (criar novo seguindo docs/ARQUITETURA.md)

### 6. Inicie desenvolvimento
```bash
npm run dev
# Acesse http://localhost:3000
```

---

## 📸 Capturas de Tela

### 📱 Conexão WhatsApp
Configuração e gerenciamento da instância WhatsApp via Evolution API.

<div align="center">
  <img src="public/whatsappConectionPage.png" alt="WhatsApp Connection Page" width="800" style="border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
  <p><em>Tela de conexão WhatsApp - QR Code, status da instância, webhook configurado</em></p>
</div>

### 🍽️ Cardápio Marmitex
Gerenciamento visual do cardápio com drag-and-drop, categorias, imagens e ordem de exibição.

<div align="center">
  <img src="public/CardapioPage.png" alt="Cardápio Marmitex Page" width="800" style="border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
  <p><em>Tela do cardápio - lista de itens, filtros, formulário de cadastro, ordenação visual</em></p>
</div>

---

## 📚 Documentação

| Documento | Descrição |
|-----------|-----------|
| [ARQUITETURA.md](./docs/ARQUITETURA.md) | Arquitetura completa, diagramas Mermaid, fluxos, segurança |
| [PLANO_IMPLEMENTACAO.md](./docs/PLANO_IMPLEMENTACAO.md) | Plano detalhado 8 etapas para agente IA WhatsApp |
| [API.md](./docs/API.md) | Referência completa de endpoints, payloads, erros |
| [DATABASE.md](./docs/DATABASE.md) | Schema detalhado, relações, RLS, functions, storage |
| [docker.md](./docs/docker.md) | Docker + Docker Compose, comandos, serviços orquestrados |
| [n8n.md](./docs/n8n.md) | n8n workflows, fluxos, áreas para JSON exportado |
| [supabase.md](./docs/supabase.md) | Supabase setup, Google OAuth, RLS, Storage |
| [MODULOS.md](./docs/MODULOS.md) | Arquitetura modular, padrões, como criar módulos |

---

## 🤖 Mini Agente de Conversa (Simulação)

> **Contexto:** Cliente fala com o Marmix pelo WhatsApp simulado via n8n + Evolution API

```
👤 Cliente: "Oi, tem marmitex hoje?"
🤖 Marmix: "Olá! Temos sim! 🍱
   • Marmitex Tradicional - R$ 25,00 (arroz, feijão, carne, salada, batata frita)
   • Marmitex Especial - R$ 30,00 (+ ovo e bacon)
   • Marmitex Fit - R$ 28,00 (arroz integral, frango grelhado, legumes)
   
   Qual vai ser? Posso anotar seu pedido! 😊"

👤 Cliente: "Quero o tradicional, entrega no centro"
🤖 Marmix: "Perfeito! Um Marmitex Tradicional (R$ 25,00).
   Para entrega no Centro, taxa de R$ 5,00. Total: R$ 30,00.
   
   Confirma o endereço?
   📍 Rua das Flores, 123 - Centro
   
   Responda 'sim' para confirmar ou me passe o endereço correto."

👤 Cliente: "sim"
🤖 Marmix: "✅ Pedido confirmado! #1234
   🕐 Previsão: 35-45 min
   💰 Total: R$ 30,00 (pagamento na entrega)
   
   Obrigado pela preferência! 🍱💚"

--- FORA DE HORÁRIO ---
👤 Cliente: "Quero pedir" (22h - fechado)
🤖 Marmix: "Estamos fechados no momento! 🌙
   Funcionamos: Seg-Sex 11h-14h e 18h-23h | Sáb 11h-23h
   Seu pedido será atendido assim que abrirmos. Obrigado!"

--- TRANSFERÊNCIA HUMANA ---
👤 Cliente: "Quero falar com atendente"
🤖 Marmix: "Claro! Transferindo para nossa equipe... 👨‍💼
   (IA pausada por 1 hora - atendente humano assume)"
```

---

## 🎯 Status do Projeto

| Módulo | Status |
|--------|--------|
| ✅ Autenticação (Supabase Auth) | Completo |
| ✅ Perfil Empresa / Configurações | Completo |
| ✅ Cardápio Marmitex (CRUD, imagens, categorias, ordem/z-index) | Completo |
| ✅ Horários Atendimento + Exceções | Completo |
| ✅ Prompts Agente por Escopo | Completo |
| ✅ Conexão WhatsApp (Evolution + n8n) | Completo |
| 🚧 Agente IA Atendimento (Gemini + Redis + n8n) | **Em implementação** |
| 📋 Clientes / Endereços / Pedidos | Planejado |
| 📋 Dashboard Analytics | Planejado |

---

## 🤝 Contribuindo

1. Fork o projeto
2. Crie branch: `git checkout -b feature/nova-funcionalidade`
3. Commit: `git commit -m 'feat: adiciona nova funcionalidade'`
4. Push: `git push origin feature/nova-funcionalidade`
5. Abra Pull Request

---

## 📄 Licença

MIT License - veja [LICENSE](LICENSE) para detalhes.

---

## 🙋 Suporte

- **Issues**: [GitHub Issues](https://github.com/ManoelTrinCodex/MARMIX/issues)
- **Discussões**: [GitHub Discussions](https://github.com/ManoelTrinCodex/MARMIX/discussions)
- **Email**: fernandomfss10@gmail.com
- **Telefone**: +55 74 93505-0160
- **GitHub**: [ManoelTrinCodex](https://github.com/ManoelTrinCodex?tab=repositories)
- **Projeto**: [MARMIX](https://github.com/ManoelTrinCodex/MARMIX)

---

<div align="center">

**Feito com ❤️ para marmitarias do Brasil**

*Marmix - Seu atendente virtual que nunca dorme* 🍱🤖

</div>
