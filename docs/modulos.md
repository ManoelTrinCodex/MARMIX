# Arquitetura de Módulos - Marmix

---

## Visão Geral

O Marmix segue uma **arquitetura modular** baseada em **Domain-Driven Design (DDD) leve**, onde cada domínio de negócio é encapsulado em um módulo independente sob `modules/`. Isso garante **baixo acoplamento**, **alta coesão** e **facilidade de manutenção/testes**.

```
modules/
├── auth/           # Autenticação e perfis
├── marmitex/       # Cardápio (itens, categorias)
├── company/        # Dados da empresa/marmitaria
├── settings/       # Configurações (horários, etc.)
├── whatsapp/       # Integração Evolution API
└── ia/             # Agente de IA (atendimento)
```

---

## Padrão de Estrutura por Módulo

Cada módulo segue a mesma estrutura interna:

```
modules/{nome-do-modulo}/
├── schemas/           # Validação (Zod) - entrada/saída de dados
├── repository/        # Acesso a dados (Supabase, queries SQL)
├── services/          # Regras de negócio, orquestração, APIs externas
├── hooks/             # React hooks para consumo no frontend
├── components/        # Componentes UI específicos do módulo
├── store/             # Estado global (Zustand) - se necessário
└── index.js           # Barrel export (opcional)
```

### Responsabilidades por Camada

| Camada | Responsabilidade | Exemplo |
|--------|------------------|---------|
| **schemas** | Validação de entrada/saída, tipos TypeScript/Zod | `productSchemas.js` - `cardapioItemSchema` |
| **repository** | **Apenas** queries ao banco (Supabase), sem lógica de negócio | `productRepository.js` - `getCardapioItems()` |
| **services** | Regras de negócio, transformações, chamadas HTTP, orquestração | `productService.js` - `createCardapioItem()` |
| **hooks** | Interface React para componentes (data fetching, mutations) | `useProducts.js` - `useCardapio()` |
| **components** | UI pura (apresentação), recebem props, não acessam banco | `CardapioPage.jsx`, `ProductForm.jsx` |
| **store** | Estado global compartilhado (auth, carrinho, etc.) | `useAuthStore.js` |

---

## Módulos Existentes

### 1. `auth` - Autenticação e Perfis
```
modules/auth/
├── components/          # LoginForm, RegisterForm, UserProfileDropdown, AuthLayout
├── hooks/               # authHooks.js (useAuth, useUser, useSession)
├── repository/          # authRepository.js (syncProfileForUser, authenticateUser)
├── schemas/             # zodSchemas.js (loginSchema, registerSchema)
├── services/            # authServices.js (login, register, logout, resetPassword)
├── store/               # useAuthStore.js (estado global: user, session, loading)
└── repository/          # authGoogleRepository.js, authPasskeyRepository.js
```
**Fluxo**: Login Google → `/api/auth/google` → callback → `syncProfileForUser` (RPC) → `profiles` table

---

### 2. `marmitex` - Cardápio (Itens + Categorias)
```
modules/marmitex/
└── cardapio/
    ├── components/      # CardapioPage, ProductForm, List, Filters, SummaryCard, StatusBadge
    ├── hooks/           # useProducts.js → useCardapio (fetch, create, update, delete, toggleStatus)
    ├── repository/      # productRepository.js (CRUD marmitex_items, categories)
    ├── schemas/         # productSchemas.js, productTableSchema.js (Zod + DataTable cols)
    ├── services/        # productService.js, productApiService.js, productHttp.js, productAccess.js
```
**Tabelas**: `marmitex_items`, `categories` (compartilhada)
**Campos principais**: `name`, `description`, `image_path`, `category_id`, `status`, `z_index`, `display_order`, `product_prompt`

---

### 3. `company` - Dados da Empresa
```
modules/company/
├── components/          # CompanyCard, CompanyForm
├── hooks/               # useCompany.js
├── repository/          # companyRepository.js (CRUD company_profiles)
├── schemas/             # companySchemas.js
├── services/            # companyService.js, companyApiService.js, companyHttp.js
```
**Tabela**: `company_profiles` (um por `admin_id`)
**Campos**: `fantasy_name`, `cnpj`, `phone`, `email`, `street`, `number`, `neighborhood`, `city`, `state`, `zip_code`, `logo_url`, `settings_json`

---

### 4. `settings` - Configurações (Horários de Funcionamento)
```
modules/settings/
└── businessHours/
    ├── components/      # BusinessHoursPage, BusinessDayCard
    ├── repository/      # businessHoursRepository.js (CRUD business_hours, RPC replace_business_hours)
    ├── schemas/         # businessHoursSchemas.js
    ├── services/        # businessHoursAccess.js, businessHoursApiService.js, businessHoursHttp.js
```
**Tabela**: `business_hours` (7 registros por `admin_id` - um por dia da semana)
**Campos**: `weekday` (0-6), `open_time`, `close_time`, `is_closed`, `admin_id`

---

### 5. `whatsapp` - Integração Evolution API
```
modules/whatsapp/
├── components/          # WhatsAppConnectionPage, ConnectionStatusBadge, PhoneNumberForm
├── hooks/               # useWhatsAppConnection.js
├── repository/          # whatsappRepository.js (CRUD whatsapp_connections)
├── schemas/             # whatsappSchemas.js
├── services/            # whatsappService.js, evolutionApiService.js, evolutionConnectionState.js
                        # evolutionWebhookAction.js, evolutionWebhookResponse.js, evolutionWebhookService.js
```
**Tabela**: `whatsapp_connections` (uma por `admin_id`)
**Fluxo**: Cria instância → QR Code → Webhook `messages.upsert` → n8n → Agente IA

---

### 6. `ia` - Agente de IA (Atendimento Automatizado)
```
modules/ia/
├── index.js             # Barrel export
├── schemas/             # agentSchemas.js (Zod: AgentRequest, AgentResponse, AgentContext)
├── repository/          # agentRepository.js (getCardapioForAgent, getBusinessHoursForAgent, getCompanyForAgent, isBusinessOpen, getAgentContext)
├── services/            # agentService.js (buildSystemPrompt, processAgentRequest, checkBusinessStatus, getFormattedMenu, getFormattedHours)
```
**API**: `POST /api/agente/atendimento` (webhook n8n)
**Modelos**: Gemini 1.5 Flash (primário) + NVIDIA Nemotron 3 Ultra (fallback)
**Contexto**: Cardápio do dia + Horários + Dados empresa + Instruções IA (`product_prompt`) + Histórico Redis (TTL 23h)

---

## Comunicação Entre Módulos

### 1. **Barrel Exports** (Recomendado)
```javascript
// modules/marmitex/index.js
export * from './cardapio/schemas/productSchemas'
export * from './cardapio/repository/productRepository'
export * from './cardapio/services/productService'
export * from './cardapio/hooks/useProducts'

// Uso em outro módulo
import { getCardapioItems, cardapioItemSchema } from '@/modules/marmitex'
```

### 2. **Service Layer** (Orquestração)
```javascript
// modules/ia/services/agentService.js
import { getCardapioForAgent } from '@/modules/marmitex/cardapio/repository/productRepository'
import { getBusinessHoursForAgent } from '@/modules/settings/businessHours/repository/businessHoursRepository'
import { getCompanyForAgent } from '@/modules/company/repository/companyRepository'
```

### 3. **Eventos/Callbacks** (Desacoplamento futuro)
- Para ações assíncronas (ex: item criado → invalidar cache do agente)
- Implementar com EventEmitter ou Supabase Realtime

---

## Regras de Ouro

| Regra | Descrição |
|-------|-----------|
| **Repository não chama Service** | Repository = apenas queries. Service = regras de negócio. |
| **Service não importa Components** | Camadas não voltam para UI. |
| **Hooks usam Services** | `useCardapio` chama `productService.createCardapioItem()` |
| **Components recebem props** | Não fazem fetch direto; usam hooks. |
| **Schemas são a fonte da verdade** | Zod schemas definem tipos TypeScript inferidos. |
| **Um módulo não acessa tabelas de outro** | Use o repository/service do módulo dono. |

---

## Como Criar um Novo Módulo

### 1. Estrutura de Pastas
```bash
mkdir -p modules/novo-modulo/{schemas,repository,services,hooks,components}
```

### 2. Schemas (Zod)
```javascript
// modules/novo-modulo/schemas/novoModuloSchemas.js
import { z } from 'zod'

export const novoModuloSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().optional(),
  status: z.enum(['active', 'inactive']).default('active'),
})

export type NovoModulo = z.infer<typeof novoModuloSchema>
```

### 3. Repository
```javascript
// modules/novo-modulo/repository/novoModuloRepository.js
import { createClient } from '@/libs/supabase/server'

export async function getNovoModuloItems(adminId) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('novo_modulo_items')
    .select('*')
    .eq('admin_id', adminId)
    .order('display_order')
  
  if (error) throw error
  return data
}
```

### 4. Service
```javascript
// modules/novo-modulo/services/novoModuloService.js
import { novoModuloSchema } from '../schemas/novoModuloSchemas'
import { getNovoModuloItems, createNovoModuloItem } from '../repository/novoModuloRepository'

export async function createNovoModulo(adminId, input) {
  const validated = novoModuloSchema.parse(input)
  // Regras de negócio aqui
  return createNovoModuloItem(adminId, validated)
}
```

### 5. Hook
```javascript
// modules/novo-modulo/hooks/useNovoModulo.js
import { useQuery, useMutation } from '@tanstack/react-query'
import { getNovoModuloItems } from '../repository/novoModuloRepository'
import { createNovoModulo } from '../services/novoModuloService'

export function useNovoModulo(adminId) {
  const { data, isLoading } = useQuery({
    queryKey: ['novo-modulo', adminId],
    queryFn: () => getNovoModuloItems(adminId),
  })
  
  const createMutation = useMutation({
    mutationFn: (input) => createNovoModulo(adminId, input),
  })
  
  return { items: data, isLoading, create: createMutation.mutateAsync }
}
```

### 6. Componentes
```jsx
// modules/novo-modulo/components/NovoModuloPage.jsx
'use client'
import { useNovoModulo } from '../hooks/useNovoModulo'
import { NovoModuloForm } from './NovoModuloForm'

export function NovoModuloPage({ adminId }) {
  const { items, isLoading, create } = useNovoModulo(adminId)
  
  return (
    <div>
      <NovoModuloForm onSubmit={create} />
      {isLoading ? <Spinner /> : <NovoModuloList items={items} />}
    </div>
  )
}
```

### 7. API Route (se necessário)
```javascript
// app/api/novo-modulo/route.js
import { createNovoModulo } from '@/modules/novo-modulo/services/novoModuloService'
import { getCurrentAdminId } from '@/libs/auth/server'

export async function POST(request) {
  const adminId = await getCurrentAdminId()
  const body = await request.json()
  const item = await createNovoModulo(adminId, body)
  return Response.json({ success: true, data: item })
}
```

### 8. Página no Dashboard
```jsx
// app/(painel)/novo-modulo/page.jsx
import { NovoModuloPage } from '@/modules/novo-modulo/components/NovoModuloPage'
import { getCurrentAdminId } from '@/libs/auth/server'

export default async function Page() {
  const adminId = await getCurrentAdminId()
  return <NovoModuloPage adminId={adminId} />
}
```

---

## Testes por Módulo

```
modules/{modulo}/
├── __tests__/
│   ├── schemas/           # Testes de validação Zod
│   ├── repository/        # Testes de integração (Supabase test DB)
│   ├── services/          # Testes unitários (mock repository)
│   └── hooks/             # Testes React (React Testing Library)
```

### Exemplo: Testar Schema
```javascript
// modules/marmitex/__tests__/schemas/productSchemas.test.js
import { cardapioItemSchema } from '@/modules/marmitex/cardapio/schemas/productSchemas'

describe('cardapioItemSchema', () => {
  it('valida item válido', () => {
    const result = cardapioItemSchema.safeParse({
      categoryId: 'uuid',
      name: 'Arroz Branco',
      description: 'Arroz soltinho',
      status: 'available',
      zIndex: 1,
      displayOrder: 1,
    })
    expect(result.success).toBe(true)
  })
  
  it('rejeita nome vazio', () => {
    const result = cardapioItemSchema.safeParse({ name: '' })
    expect(result.success).toBe(false)
  })
})
```

---

## Migração de Módulos Legados

Se encontrar código fora do padrão `modules/` (ex: `lib/`, `components/` soltos):

1. **Identifique o domínio** → Qual módulo pertence?
2. **Mova para `modules/{dominio}/`** → Mantenha estrutura
3. **Atualize imports** → Use `@/modules/{dominio}/...`
4. **Remova duplicatas** → Consolide schemas, types, utils
5. **Adicione testes** → Cobertura mínima 80% em services/repository

---

## Referências

- [Domain-Driven Design](https://martinfowler.com/bliki/DomainDrivenDesign.html)
- [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)
- [Zod Documentation](https://zod.dev/)
- [TanStack Query](https://tanstack.com/query/latest)
- [Supabase Client](https://supabase.com/docs/reference/javascript/initializing)