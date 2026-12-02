# Supabase - Marmix

![Supabase Banner](https://supabase.com/_next/image?url=%2Fimages%2Flogo-dark.svg&w=256&q=75)

---

## Sobre o Supabase

O **Supabase** é uma plataforma **Backend-as-a-Service (BaaS)** open-source construída sobre **PostgreSQL**. Ele fornece autenticação, banco de dados relacional, armazenamento de arquivos, APIs em tempo real e Edge Functions — tudo com a confiabilidade do Postgres.

**No Marmix**, o Supabase é a **camada de dados e autenticação central**:
- **Auth** — Login social (Google), email/senha, sessões, recuperação de senha
- **Database** — PostgreSQL com RLS (Row Level Security) para multi-tenancy
- **Storage** — Imagens do cardápio (bucket `trin-agent-catalog`)
- **Realtime** — (Futuro) Notificações de pedidos, status de conexão WhatsApp

---

## Arquivo de Schema do Banco

Todo o schema SQL está no arquivo **`supabase.sql`** na raiz do projeto.

> ⚠️ **Execute este arquivo completo** no **SQL Editor** do painel do Supabase (do início ao fim). Ele cria:
> - Tabelas: `profiles`, `categories`, `marmitex_items`, `company_profiles`, `business_hours`, `whatsapp_connections`
> - Funções RPC: `sync_profile_for_user`, `agent_current_admin_id`, `agent_is_workspace_admin`, `replace_business_hours`
> - Triggers, índices, RLS policies, grants
> - Buckets e policies de Storage

---

## Configuração Inicial

### 1. Criar conta e projeto no Supabase
1. Acesse [supabase.com](https://supabase.com) → **Start your project**
2. Crie uma organização → **New Project**
3. Escolha região próxima (ex: `sa-east-1` São Paulo)
4. Defina **Database Password** (guarde!)
5. Aguarde provisionamento (~2 min)

### 2. Executar o schema
1. No painel do projeto → **SQL Editor** → **New Query**
2. Copie **todo o conteúdo** de `supabase.sql`
3. Cole e clique **Run** (ou `Ctrl+Enter`)
4. Verifique se não há erros (tabelas criadas em `public`)

### 3. Obter chaves de API
Vá em **Settings** → **API** e copie:
| Variável | Onde encontrar | Uso |
|----------|----------------|-----|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL | Cliente Next.js (browser) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` public | Cliente Next.js (browser) |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` secret | **Server-only** (API routes, admin, webhooks) |

> ⚠️ **NUNCA** exponha `SUPABASE_SERVICE_ROLE_KEY` no frontend. Use apenas em `libs/supabase/admin.js` e API routes.

### 4. Configurar variáveis no `.env.local`
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIs...

# Site URL (para redirects OAuth)
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

---

## Configurar Login com Google (OAuth)

O Marmix usa **Google OAuth** via Supabase Auth. Siga os passos:

### 1. Criar projeto no Google Cloud Console
1. Acesse [console.cloud.google.com](https://console.cloud.google.com)
2. **Novo projeto** → Nome: `Marmix Auth` → Criar
3. No menu lateral → **APIs e serviços** → **Credenciais**

### 2. Configurar Tela de Consentimento OAuth
1. **Tela de consentimento OAuth** → **Externo** → Criar
2. Preencha:
   - **Nome do app**: `Marmix`
   - **E-mail de suporte**: seu e-mail
   - **Domínios autorizados**: `seu-projeto.supabase.co` (adicione depois)
   - **Escopos**: `.../auth/userinfo.email`, `.../auth/userinfo.profile`, `openid`
3. **Usuários de teste**: Adicione seu e-mail (para testar em dev)
4. Salve e **Publique o app** (status: "Em produção")

### 3. Criar Credencial OAuth 2.0
1. **Credenciais** → **Criar credenciais** → **ID do cliente OAuth**
2. **Tipo**: Aplicativo da Web
3. **Nome**: `Marmix Web Client`
4. **Origens JavaScript autorizadas**:
   ```
   http://localhost:3000
   https://seu-projeto.supabase.co
   ```
5. **URIs de redirecionamento autorizados**:
   ```
   http://localhost:3000/api/auth/callback
   https://seu-projeto.supabase.co/auth/v1/callback
   ```
6. **Criar** → Copie **Client ID** e **Client Secret**

### 4. Configurar no Supabase
1. No painel Supabase → **Authentication** → **Providers** → **Google**
2. **Enable Google provider** → Ative
3. Cole:
   - **Client ID** (do Google Cloud)
   - **Client Secret** (do Google Cloud)
4. **Save**

### 5. URLs de Redirect no Supabase
Em **Authentication** → **URL Configuration**:
- **Site URL**: `http://localhost:3000` (dev) ou `https://seudominio.com` (prod)
- **Redirect URLs** (adicione todas):
  ```
  http://localhost:3000/api/auth/callback
  http://localhost:3000/dashboard
  https://seudominio.com/api/auth/callback
  https://seudominio.com/dashboard
  ```

---

## Multi-Tenancy (RLS)

O Marmix usa **Row Level Security** para isolar dados por `admin_id` (conta raiz da marmitaria).

### Funções-chave
| Função | Descrição |
|--------|-----------|
| `agent_current_admin_id()` | Retorna `admin_id` do usuário autenticado (via `auth.uid()` → `profiles.admin_id`) |
| `agent_is_workspace_admin()` | Verifica se usuário é `admin` do workspace atual |

### Como funciona
1. Usuário faz login → `auth.users` + `profiles` (via trigger `sync_profile_for_user`)
2. `profiles.admin_id` aponta para a conta raiz (próprio usuário se for o primeiro)
3. Todas as tabelas de negócio têm coluna `admin_id` + policy `USING (admin_id = agent_current_admin_id())`
4. Queries automáticas filtram pelo `admin_id` da sessão

> **Importante**: Para webhooks (n8n, Evolution API) use `supabaseAdmin` (service_role) que **ignora RLS**.

---

## Storage (Imagens do Cardápio)

Bucket: **`trin-agent-catalog`** (criado pelo `supabase.sql`)

Estrutura de pastas:
```
trin-agent-catalog/
└── {adminId}/
    └── marmitex/
        ├── {uuid}-arroz.jpg
        ├── {uuid}-feijao.png
        └── ...
```

Policies (já no SQL):
- **Public read** — Qualquer um lê imagens do cardápio
- **Admin insert/update/delete** — Apenas `admin_id` dono gerencia seus arquivos

---

## Variáveis de Ambiente Completas

```env
# ==========================================
# SUPABASE
# ==========================================
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIs...

# Site (OAuth redirects)
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# ==========================================
# GOOGLE OAUTH (configurado no Supabase Auth)
# ==========================================
# Não precisa de variáveis extras — credenciais ficam no painel Supabase
```

---

## Checklist de Deploy

- [ ] Projeto Supabase criado
- [ ] `supabase.sql` executado sem erros
- [ ] Chaves `anon` e `service_role` no `.env.local`
- [ ] Google Cloud Console: Projeto + OAuth Consent + Credencial Web
- [ ] Supabase Auth: Provider Google habilitado com Client ID/Secret
- [ ] URLs de redirect configuradas no Supabase e Google Cloud
- [ ] Bucket `trin-agent-catalog` criado (verificar em Storage)
- [ ] Teste login Google em `http://localhost:3000/login`

---

## Links Úteis

- [Supabase Docs](https://supabase.com/docs)
- [Supabase Auth - Google Provider](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)
- [Storage](https://supabase.com/docs/guides/storage)
- [Google Cloud Console](https://console.cloud.google.com)