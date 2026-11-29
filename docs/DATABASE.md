# Schema do Banco de Dados - Marmix

## Visão Geral

Banco PostgreSQL gerenciado pelo Supabase. Todas as tabelas principais possuem isolamento multi-tenant via `admin_id` referenciando `profiles.id` (conta raiz/admin).

Políticas RLS (Row Level Security) garantem que usuários só acessem dados do próprio tenant.

---

## Tabelas Principais

### 1. profiles (Base - Auth Integration)
Perfis de usuários sincronizados com Supabase Auth.

```sql
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  admin_id uuid references public.profiles (id) on delete set null,
  name text,
  email text,
  phone text,
  avatar_url text,
  terms_accepted boolean not null default false,
  role text not null default 'user' check (role in ('admin', 'user')),
  permissions jsonb not null default '{}'::jsonb
    check (jsonb_typeof(permissions) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

**Índices/Constraints:**
- `admin_id` aponta para a conta raiz do tenant (próprio id para admins)
- RLS: usuários só leem próprio perfil
- Trigger `set_profiles_updated_at` atualiza `updated_at`

---

### 2. whatsapp_connections (Base)
Metadados da instância WhatsApp por tenant.

```sql
create table public.whatsapp_connections (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  provider text not null default 'evolution' check (provider = 'evolution'),
  instance_name text not null unique,
  phone_number text not null check (phone_number ~ '^\+[1-9][0-9]{9,14}$'),
  status text not null default 'pending_setup'
    check (status in ('pending_setup','creating','qr_pending','connected','disconnected','error')),
  connected_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint whatsapp_connections_one_per_admin unique (admin_id)
);
```

**Estados:** `pending_setup` → `creating` → `qr_pending` → `connected` / `error` / `disconnected`

---

### 3. company_profiles (Complementar)
Dados institucionais da empresa/marmitaria (1 por admin).

```sql
create table public.company_profiles (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null unique references public.profiles (id) on delete cascade,
  company_name text not null check (length(btrim(company_name)) > 0),
  legal_name text,
  cnpj text check (cnpj is null or cnpj ~ '^[0-9]{14}$'),
  description text,
  logo_path text,
  banner_path text,
  email text,
  phone text,
  whatsapp_phone text,
  website_url text,
  social_links jsonb not null default '{}'::jsonb check (jsonb_typeof(social_links) = 'object'),
  public_info_enabled boolean not null default false,
  postal_code text,
  street text,
  street_number text,
  address_complement text,
  neighborhood text,
  city text,
  state text,
  country_code text not null default 'BR' check (country_code ~ '^[A-Z]{2}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

---

### 4. product_categories (Complementar)
Categorias do catálogo.

```sql
create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_categories_admin_id_id_key unique (admin_id, id)
);
```

---

### 5. products (Complementar)
Catálogo de produtos vendáveis.

```sql
create table public.products (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  category_id uuid,
  sku text,
  name text not null check (length(btrim(name)) > 0),
  description text,
  image_path text,
  price numeric(12, 2) not null check (price >= 0),
  unit_of_measure text not null default 'un' check (length(btrim(unit_of_measure)) > 0),
  measure_value numeric(12, 3) check (measure_value is null or measure_value > 0),
  status text not null default 'unavailable'
    check (status in ('available', 'unavailable', 'archived')),
  track_stock boolean not null default false,
  stock_quantity numeric(12, 3) not null default 0 check (stock_quantity >= 0),
  z_index integer not null default 0,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_admin_id_id_key unique (admin_id, id),
  constraint products_category_same_admin_fk
    foreign key (admin_id, category_id)
    references public.product_categories (admin_id, id)
    on delete restrict
);
```

**Campos importantes:**
- `unit_of_measure`: `un`, `kg`, `g`, `l`, `ml`, `pacote`, `caixa`
- `measure_value`: quantidade/peso por unidade (ex: 1.5 para 1.5kg)
- `track_stock`: se true, valida `stock_quantity` antes de vender
- `z_index`: camada visual (CSS z-index) para exibição
- `display_order`: ordenação na listagem (menor primeiro)

---

### 6. product_variants (Complementar)
Variações de produto (tamanho, embalagem, etc.).

```sql
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null,
  name text not null check (length(btrim(name)) > 0),
  sku text,
  price numeric(12, 2) not null check (price >= 0),
  unit_of_measure text not null check (length(btrim(unit_of_measure)) > 0),
  measure_value numeric(12, 3) check (measure_value is null or measure_value > 0),
  status text not null default 'unavailable'
    check (status in ('available', 'unavailable', 'archived')),
  track_stock boolean not null default false,
  stock_quantity numeric(12, 3) not null default 0 check (stock_quantity >= 0),
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_variants_admin_id_product_id_id_key unique (admin_id, product_id, id),
  constraint product_variants_product_same_admin_fk
    foreign key (admin_id, product_id)
    references public.products (admin_id, id)
    on delete cascade
);
```

---

### 7. customers (Complementar)
Clientes do tenant (único por telefone E.164 dentro do tenant).

```sql
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  phone_e164 text not null check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  name text,
  email text,
  avatar_url text,
  notes text,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customers_admin_id_phone_e164_key unique (admin_id, phone_e164),
  constraint customers_admin_id_id_key unique (admin_id, id)
);
```

---

### 8. customer_addresses (Complementar)
Endereços de entrega dos clientes.

```sql
create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  customer_id uuid not null,
  label text not null default 'Principal' check (length(btrim(label)) > 0),
  postal_code text,
  street text,
  street_number text,
  address_complement text,
  neighborhood text,
  city text,
  state text,
  country_code text not null default 'BR' check (country_code ~ '^[A-Z]{2}$'),
  delivery_instructions text,
  latitude numeric(10, 7) check (latitude is null or latitude between -90 and 90),
  longitude numeric(10, 7) check (longitude is null or longitude between -180 and 180),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customer_addresses_admin_id_customer_id_id_key unique (admin_id, customer_id, id),
  constraint customer_addresses_customer_same_admin_fk
    foreign key (admin_id, customer_id)
    references public.customers (admin_id, id)
    on delete cascade
);
```

---

### 9. agent_settings (Complementar)
Configurações persistentes do agente IA por tenant.

```sql
create table public.agent_settings (
  admin_id uuid primary key references public.profiles (id) on delete cascade,
  is_enabled boolean not null default false,
  timezone text not null default 'America/Sao_Paulo' check (length(btrim(timezone)) > 0),
  currency_code text not null default 'BRL' check (currency_code ~ '^[A-Z]{3}$'),
  out_of_hours_action text not null default 'no_reply'
    check (out_of_hours_action in ('no_reply', 'send_message')),
  out_of_hours_message text,
  memory_ttl_seconds integer not null default 82800
    check (memory_ttl_seconds between 60 and 82800),
  human_handoff_seconds integer not null default 3600
    check (human_handoff_seconds between 60 and 86400),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agent_settings_after_hours_message_check
    check (
      out_of_hours_action <> 'send_message'
      or nullif(btrim(out_of_hours_message), '') is not null
    )
);
```

**Valores padrão:**
- `memory_ttl_seconds`: 82800 (23 horas) - TTL do histórico no Redis
- `human_handoff_seconds`: 3600 (1 hora) - Pausa após transferência humana
- `out_of_hours_action`: `no_reply` ou `send_message`

---

### 10. agent_business_hours (Complementar)
Janelas semanais de atendimento (0=domingo ... 6=sábado).

```sql
create table public.agent_business_hours (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  opens_at time not null,
  closes_at time not null,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agent_business_hours_same_day_check check (opens_at < closes_at),
  constraint agent_business_hours_slot_key unique (admin_id, weekday, opens_at)
);
```

---

### 11. agent_business_hour_exceptions (Complementar)
Exceções de calendário (feriados, horários especiais).

```sql
create table public.agent_business_hour_exceptions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  exception_date date not null,
  is_closed boolean not null default true,
  opens_at time,
  closes_at time,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agent_business_hour_exceptions_date_key unique (admin_id, exception_date),
  constraint agent_business_hour_exceptions_hours_check
    check (
      (is_closed and opens_at is null and closes_at is null)
      or (not is_closed and opens_at is not null and closes_at is not null and opens_at < closes_at)
    )
);
```

---

### 12. agent_prompt_templates (Complementar)
Instruções do agente por escopo.

```sql
create table public.agent_prompt_templates (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  scope text not null check (scope in ('general', 'products', 'orders', 'delivery', 'company_info')),
  category_id uuid,
  product_id uuid,
  content text not null check (length(btrim(content)) > 0),
  is_active boolean not null default true,
  version integer not null default 1 check (version > 0),
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agent_prompt_templates_target_check
    check (
      not (category_id is not null and product_id is not null)
      and ((category_id is null and product_id is null) or scope = 'products')
    ),
  constraint agent_prompt_templates_product_same_admin_fk
    foreign key (admin_id, product_id)
    references public.products (admin_id, id) on delete cascade,
  constraint agent_prompt_templates_category_same_admin_fk
    foreign key (admin_id, category_id)
    references public.product_categories (admin_id, id) on delete cascade
);
```

**Escopos:**
- `general`: Instruções gerais de atendimento
- `products`: Como apresentar produtos (pode vincular a categoria/produto)
- `orders`: Como processar pedidos
- `delivery`: Informações de entrega
- `company_info`: Dados da empresa para contexto

---

### 13. orders (Complementar)
Pedidos dos clientes.

```sql
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  order_number text,
  customer_id uuid not null,
  address_id uuid,
  status text not null default 'draft'
    check (status in ('draft','awaiting_confirmation','confirmed','preparing','ready','out_for_delivery','completed','cancelled')),
  channel text not null default 'whatsapp'
    check (channel in ('whatsapp', 'dashboard', 'other')),
  delivery_method text not null default 'delivery'
    check (delivery_method in ('delivery', 'pickup', 'onsite')),
  currency_code text not null default 'BRL' check (currency_code ~ '^[A-Z]{3}$'),
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  delivery_fee numeric(12, 2) not null default 0 check (delivery_fee >= 0),
  total numeric(12, 2) not null default 0 check (total >= 0),
  customer_notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_admin_id_id_key unique (admin_id, id),
  constraint orders_admin_order_number_key unique (admin_id, order_number),
  constraint orders_customer_same_admin_fk
    foreign key (admin_id, customer_id)
    references public.customers (admin_id, id) on delete restrict,
  constraint orders_address_same_customer_fk
    foreign key (admin_id, customer_id, address_id)
    references public.customer_addresses (admin_id, customer_id, id) on delete restrict
);
```

---

### 14. order_items (Complementar)
Itens do pedido (snapshot de preço/produto no momento da compra).

```sql
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  order_id uuid not null,
  product_id uuid,
  product_variant_id uuid,
  product_name_snapshot text not null check (length(btrim(product_name_snapshot)) > 0),
  sku_snapshot text,
  unit_snapshot text not null check (length(btrim(unit_snapshot)) > 0),
  quantity numeric(12, 3) not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  total_price numeric(12, 2) not null check (total_price >= 0),
  created_at timestamptz not null default now(),
  constraint order_items_order_same_admin_fk
    foreign key (admin_id, order_id)
    references public.orders (admin_id, id) on delete cascade
);
```

---

## Funções Auxiliares

### agent_current_admin_id()
```sql
create or replace function public.agent_current_admin_id()
returns uuid
language sql stable security definer set search_path = ''
as $function$
  select coalesce(profile.admin_id, profile.id)
  from public.profiles as profile
  where profile.id = (select auth.uid());
$function$;
```
Retorna o `admin_id` do usuário autenticado (ou próprio id se for admin raiz).

### agent_is_workspace_admin()
```sql
create or replace function public.agent_is_workspace_admin()
returns boolean
language sql stable security definer set search_path = ''
as $function$
  select exists (
    select 1 from public.profiles as profile
    where profile.id = (select auth.uid())
      and profile.role = 'admin'
      and coalesce(profile.admin_id, profile.id) = profile.id
  );
$function$;
```
Verifica se o usuário autenticado é o admin raiz do tenant.

### replace_agent_business_hours(timezone, hours_jsonb)
Substitui atomicamente timezone e janelas semanais do tenant autenticado.
Valida: timezone IANA válido, até 42 janelas, dias 0-6, horários válidos, sem sobreposição no mesmo dia.

---

## Políticas RLS (Resumo)

Todas as tabelas com `admin_id` têm políticas que restringem acesso ao tenant do usuário autenticado:

```sql
-- Exemplo padrão para SELECT
create policy "tenant_select" on public.tabela
  for select to authenticated
  using (admin_id = public.agent_current_admin_id());

-- Para INSERT (apenas admin raiz)
create policy "admin_insert" on public.tabela
  for insert to authenticated
  with check (
    admin_id = (select auth.uid())
    and public.agent_is_workspace_admin()
  );

-- UPDATE/DELETE similar
```

`service_role` (backend) tem acesso total (`grant all`).

---

## Storage (Supabase)

### Buckets
- `catalog-images` - Imagens de produtos/categorias (público para leitura, admin para escrita)
- `customer-avatars` - Fotos de clientes (privado)

### Políticas Storage
```sql
-- catalog-images: leitura pública, escrita apenas admin do tenant
-- customer-avatars: leitura/escrita apenas admin do tenant
```

Caminhos isolados por tenant: `{admin_id}/products/{product_id}/...`

---

## Migrations

Localizadas em `supabase/migrations/`:
- `20261126000001_create_agent_tables.sql` - Tabelas base do agente
- `20261126000002_create_conversation_tables.sql` - Tabelas de conversa (futuro)
- `20261126000003_create_storage_buckets.sql` - Buckets e políticas Storage

Script completo unificado: `supabase.sql` (base + complementar)

---

## Diagramas de Relacionamento

```mermaid
erDiagram
    PROFILES ||--o{ WHATSAPP_CONNECTIONS : "admin_id"
    PROFILES ||--o| COMPANY_PROFILES : "admin_id"
    PROFILES ||--o{ PRODUCT_CATEGORIES : "admin_id"
    PROFILES ||--o{ PRODUCTS : "admin_id"
    PROFILES ||--o{ CUSTOMERS : "admin_id"
    PROFILES ||--o{ AGENT_SETTINGS : "admin_id"
    PROFILES ||--o{ AGENT_BUSINESS_HOURS : "admin_id"
    PROFILES ||--o{ AGENT_PROMPT_TEMPLATES : "admin_id"
    PROFILES ||--o{ ORDERS : "admin_id"
    
    PRODUCT_CATEGORIES ||--o{ PRODUCTS : "category_id"
    PRODUCTS ||--o{ PRODUCT_VARIANTS : "product_id"
    
    CUSTOMERS ||--o{ CUSTOMER_ADDRESSES : "customer_id"
    CUSTOMERS ||--o{ ORDERS : "customer_id"
    CUSTOMER_ADDRESSES ||--o{ ORDERS : "address_id"
    
    ORDERS ||--o{ ORDER_ITEMS : "order_id"
    PRODUCTS ||--o{ ORDER_ITEMS : "product_id"
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : "product_variant_id"
```

---

## Convenções de Nomenclatura

- Tabelas: `snake_case` plural (`products`, `customer_addresses`)
- Colunas: `snake_case` (`created_at`, `phone_e164`)
- Chaves primárias: `id` (uuid)
- Chaves estrangeiras: `{tabela}_id` ou `{tabela}_{coluna}_fk`
- Constraints: `{tabela}_{coluna}_key` (unique), `{tabela}_{coluna}_fk` (foreign key)
- Índices: `{tabela}_{coluna}_idx`
- Triggers: `set_{tabela}_updated_at`
- Funções: `snake_case` descritivo (`agent_current_admin_id`)