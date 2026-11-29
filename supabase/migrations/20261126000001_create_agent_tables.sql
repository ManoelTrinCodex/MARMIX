-- ============================================================================
-- MIGRATION: Create Agent IA WhatsApp Tables
-- Data: 2026-11-26
-- Descrição: Tabelas para catálogo de produtos, clientes, endereços,
--            instruções do agente, horários de atendimento e pedidos
-- ============================================================================

-- ============================================================================
-- 01. CATEGORIAS DE PRODUTO
-- ============================================================================
create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_categories_unique_name_per_admin unique (admin_id, name)
);

comment on table public.product_categories is
  'Categorias de produtos por tenant (admin_id).';
comment on column public.product_categories.admin_id is
  'ID da conta raiz proprietária da categoria.';
comment on column public.product_categories.name is
  'Nome da categoria (único por tenant).';
comment on column public.product_categories.sort_order is
  'Ordem de exibição em listagens (separado do z_index visual).';

create index if not exists product_categories_admin_id_idx
  on public.product_categories (admin_id);
create index if not exists product_categories_is_active_idx
  on public.product_categories (is_active);

alter table public.product_categories enable row level security;

drop policy if exists "Workspace members can read product categories" on public.product_categories;
create policy "Workspace members can read product categories"
  on public.product_categories
  for select
  to authenticated
  using (
    admin_id = coalesce(
      (select profile.admin_id from public.profiles as profile where profile.id = (select auth.uid())),
      (select auth.uid())
    )
  );

drop policy if exists "Workspace admins can manage product categories" on public.product_categories;
create policy "Workspace admins can manage product categories"
  on public.product_categories
  for all
  to authenticated
  using (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  )
  with check (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );

revoke all on table public.product_categories from anon, authenticated;
grant select on table public.product_categories to authenticated;
grant all on table public.product_categories to service_role;

drop trigger if exists set_product_categories_updated_at on public.product_categories;
create trigger set_product_categories_updated_at
  before update on public.product_categories
  for each row
  execute function public.set_profiles_updated_at();

-- ============================================================================
-- 02. PRODUTOS
-- ============================================================================
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  category_id uuid references public.product_categories (id) on delete set null,
  name text not null,
  description text,
  image_path text, -- Caminho no Supabase Storage (ex: products/{admin_id}/{uuid}.webp)
  price_cents integer not null check (price_cents >= 0),
  unit text not null default 'un', -- un, kg, g, l, ml, m, cm, pacote, caixa, bandeja
  weight_quantity numeric(10,3), -- Peso/quantidade por unidade (ex: 0.500 para 500g)
  status text not null default 'available'
    check (status in ('available', 'unavailable', 'archived')),
  track_stock boolean not null default false,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  z_index integer not null default 0, -- Camada visual CSS (z-index real)
  sort_order integer not null default 0, -- Ordem de listagem
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.products is
  'Catálogo de produtos por tenant. Preço em centavos para evitar ponto flutuante.';
comment on column public.products.admin_id is
  'ID da conta raiz proprietária do produto.';
comment on column public.products.category_id is
  'Categoria opcional do produto.';
comment on column public.products.image_path is
  'Caminho no Supabase Storage, isolado por tenant. Não armazenar base64.';
comment on column public.products.price_cents is
  'Preço em centavos (ex: 2990 = R$ 29,90).';
comment on column public.products.unit is
  'Unidade de medida: un, kg, g, l, ml, m, cm, pacote, caixa, bandeja.';
comment on column public.products.weight_quantity is
  'Peso ou quantidade por unidade de venda (ex: 0.500 kg, 1.000 un).';
comment on column public.products.status is
  'available = disponível para venda, unavailable = temporariamente indisponível, archived = arquivado.';
comment on column public.products.track_stock is
  'Se true, stock_quantity é validado antes de vender.';
comment on column public.products.stock_quantity is
  'Quantidade em estoque (apenas relevante se track_stock = true).';
comment on column public.products.z_index is
  'Camada visual CSS (z-index real) para posicionamento em grids/carrosséis.';
comment on column public.products.sort_order is
  'Ordem de exibição em listagens administrativas e catálogos.';

create index if not exists products_admin_id_idx on public.products (admin_id);
create index if not exists products_category_id_idx on public.products (category_id);
create index if not exists products_status_idx on public.products (status);
create index if not exists products_track_stock_idx on public.products (track_stock) where track_stock = true;
create index if not exists products_sort_order_idx on public.products (admin_id, sort_order);

alter table public.products enable row level security;

drop policy if exists "Workspace members can read products" on public.products;
create policy "Workspace members can read products"
  on public.products
  for select
  to authenticated
  using (
    admin_id = coalesce(
      (select profile.admin_id from public.profiles as profile where profile.id = (select auth.uid())),
      (select auth.uid())
    )
  );

drop policy if exists "Workspace admins can manage products" on public.products;
create policy "Workspace admins can manage products"
  on public.products
  for all
  to authenticated
  using (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  )
  with check (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );

revoke all on table public.products from anon, authenticated;
grant select on table public.products to authenticated;
grant all on public.products to service_role;

drop trigger if exists set_products_updated_at on public.products;
create trigger set_products_updated_at
  before update on public.products
  for each row
  execute function public.set_profiles_updated_at();

-- ============================================================================
-- 03. VARIAÇÕES DE PRODUTO
-- ============================================================================
create table if not exists public.product_variations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  admin_id uuid not null references public.profiles (id) on delete cascade,
  name text not null, -- Ex: "Pequena", "Média", "Grande", "Kit 10un"
  sku text, -- Código opcional para integração externa
  price_cents integer not null check (price_cents >= 0),
  unit text not null default 'un',
  weight_quantity numeric(10,3),
  track_stock boolean not null default false,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_variations_unique_name_per_product unique (product_id, name)
);

comment on table public.product_variations is
  'Variações de produto (tamanho, embalagem) com preço/estoque próprios.';
comment on column public.product_variations.product_id is
  'Produto pai ao qual esta variação pertence.';
comment on column public.product_variations.admin_id is
  'ID da conta raiz (redundante para RLS direto sem join).';
comment on column public.product_variations.sku is
  'SKU opcional para integração com ERPs/PDVs externos.';
comment on column public.product_variations.price_cents is
  'Preço da variação em centavos (sobrescreve preço do produto pai).';
comment on column public.product_variations.track_stock is
  'Se true, esta variação tem controle de estoque próprio.';

create index if not exists product_variations_product_id_idx on public.product_variations (product_id);
create index if not exists product_variations_admin_id_idx on public.product_variations (admin_id);
create index if not exists product_variations_is_active_idx on public.product_variations (is_active);

alter table public.product_variations enable row level security;

drop policy if exists "Workspace members can read product variations" on public.product_variations;
create policy "Workspace members can read product variations"
  on public.product_variations
  for select
  to authenticated
  using (
    admin_id = coalesce(
      (select profile.admin_id from public.profiles as profile where profile.id = (select auth.uid())),
      (select auth.uid())
    )
  );

drop policy if exists "Workspace admins can manage product variations" on public.product_variations;
create policy "Workspace admins can manage product variations"
  on public.product_variations
  for all
  to authenticated
  using (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  )
  with check (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );

revoke all on table public.product_variations from anon, authenticated;
grant select on table public.product_variations to authenticated;
grant all on table public.product_variations to service_role;

drop trigger if exists set_product_variations_updated_at on public.product_variations;
create trigger set_product_variations_updated_at
  before update on public.product_variations
  for each row
  execute function public.set_profiles_updated_at();

-- ============================================================================
-- 04. INSTRUÇÕES DO AGENTE (PROMPTS POR ESCOPO)
-- ============================================================================
create table if not exists public.agent_instructions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  scope text not null
    check (scope in ('general', 'products', 'orders', 'business_hours', 'custom')),
  content text not null,
  is_active boolean not null default true,
  version integer not null default 1,
  author_id uuid references public.profiles (id) on delete set null,
  product_id uuid references public.products (id) on delete cascade, -- Para instrução específica de produto
  category_id uuid references public.product_categories (id) on delete cascade, -- Para instrução específica de categoria
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agent_instructions_unique_scope_per_admin unique (admin_id, scope, product_id, category_id)
);

comment on table public.agent_instructions is
  'Instruções/prompts do agente por escopo e tenant. Permite instrução geral, por produto ou categoria.';
comment on column public.agent_instructions.scope is
  'general = instrução base, products = catálogo, orders = pedidos, business_hours = horários, custom = outro.';
comment on column public.agent_instructions.version is
  'Versão da instrução para auditoria/histórico.';
comment on column public.agent_instructions.author_id is
  'Admin que criou/alterou a instrução.';
comment on column public.agent_instructions.product_id is
  'Se preenchido, instrução específica para este produto (scope=products).';
comment on column public.agent_instructions.category_id is
  'Se preenchido, instrução específica para esta categoria (scope=products).';

create index if not exists agent_instructions_admin_id_idx on public.agent_instructions (admin_id);
create index if not exists agent_instructions_scope_idx on public.agent_instructions (scope);
create index if not exists agent_instructions_product_id_idx on public.agent_instructions (product_id);
create index if not exists agent_instructions_category_id_idx on public.agent_instructions (category_id);

alter table public.agent_instructions enable row level security;

drop policy if exists "Workspace members can read agent instructions" on public.agent_instructions;
create policy "Workspace members can read agent instructions"
  on public.agent_instructions
  for select
  to authenticated
  using (
    admin_id = coalesce(
      (select profile.admin_id from public.profiles as profile where profile.id = (select auth.uid())),
      (select auth.uid())
    )
  );

drop policy if exists "Workspace admins can manage agent instructions" on public.agent_instructions;
create policy "Workspace admins can manage agent instructions"
  on public.agent_instructions
  for all
  to authenticated
  using (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  )
  with check (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );

revoke all on table public.agent_instructions from anon, authenticated;
grant select on table public.agent_instructions to authenticated;
grant all on table public.agent_instructions to service_role;

drop trigger if exists set_agent_instructions_updated_at on public.agent_instructions;
create trigger set_agent_instructions_updated_at
  before update on public.agent_instructions
  for each row
  execute function public.set_profiles_updated_at();

-- ============================================================================
-- 05. CONFIGURAÇÕES E HORÁRIOS DO AGENTE (EXPANSÃO)
-- ============================================================================
-- Nota: agent_business_hours já existe no supabase.sql, vamos expandir via ALTER TABLE
-- Se não existir, criar. Se existir, adicionar colunas.

do $$
begin
  -- Adicionar colunas se a tabela já existir
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'agent_business_hours') then
    -- Timezone
    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'agent_business_hours' and column_name = 'timezone') then
      alter table public.agent_business_hours add column timezone text not null default 'America/Sao_Paulo';
    end if;
    -- Comportamento fora do horário
    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'agent_business_hours' and column_name = 'after_hours_behavior') then
      alter table public.agent_business_hours add column after_hours_behavior text not null default 'custom_message'
        check (after_hours_behavior in ('silent', 'custom_message', 'queue'));
    end if;
    -- Mensagem personalizada fora do horário
    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'agent_business_hours' and column_name = 'after_hours_message') then
      alter table public.agent_business_hours add column after_hours_message text;
    end if;
    -- Exceções/feriados (JSONB)
    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'agent_business_hours' and column_name = 'exceptions') then
      alter table public.agent_business_hours add column exceptions jsonb not null default '[]'::jsonb;
    end if;
    -- updated_at trigger
    drop trigger if exists set_agent_business_hours_updated_at on public.agent_business_hours;
    create trigger set_agent_business_hours_updated_at
      before update on public.agent_business_hours
      for each row
      execute function public.set_profiles_updated_at();
  else
    -- Criar tabela se não existir
    create table public.agent_business_hours (
      id uuid primary key default gen_random_uuid(),
      admin_id uuid not null references public.profiles (id) on delete cascade,
      timezone text not null default 'America/Sao_Paulo',
      -- Janelas semanais: array de objetos {day: 0-6, start: "HH:MM", end: "HH:MM", is_open: boolean}
      weekly_schedule jsonb not null default '[]'::jsonb,
      after_hours_behavior text not null default 'custom_message'
        check (after_hours_behavior in ('silent', 'custom_message', 'queue')),
      after_hours_message text,
      exceptions jsonb not null default '[]'::jsonb, -- [{date: "YYYY-MM-DD", is_open: boolean, reason: "Feriado"}]
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      constraint agent_business_hours_one_per_admin unique (admin_id)
    );

    comment on table public.agent_business_hours is
      'Configuração de horários de atendimento por tenant. weekly_schedule: array de {day, start, end, is_open}. exceptions: array de {date, is_open, reason}.';
    comment on column public.agent_business_hours.weekly_schedule is
      'Array JSON: [{"day": 1, "start": "08:00", "end": "18:00", "is_open": true}, ...]. Dia 0=Domingo, 6=Sábado.';
    comment on column public.agent_business_hours.after_hours_behavior is
      'silent = não responder, custom_message = responder com after_hours_message, queue = aguardar próximo horário.';
    comment on column public.agent_business_hours.exceptions is
      'Datas específicas com horário diferente (feriados, recessos).';

    create index if not exists agent_business_hours_admin_id_idx on public.agent_business_hours (admin_id);

    alter table public.agent_business_hours enable row level security;

    drop policy if exists "Workspace members can read business hours" on public.agent_business_hours;
    create policy "Workspace members can read business hours"
      on public.agent_business_hours
      for select
      to authenticated
      using (
        admin_id = coalesce(
          (select profile.admin_id from public.profiles as profile where profile.id = (select auth.uid())),
          (select auth.uid())
        )
      );

    drop policy if exists "Workspace admins can manage business hours" on public.agent_business_hours;
    create policy "Workspace admins can manage business hours"
      on public.agent_business_hours
      for all
      to authenticated
      using (
        admin_id = (select auth.uid())
        and exists (
          select 1 from public.profiles as profile
          where profile.id = (select auth.uid())
            and profile.role = 'admin'
            and coalesce(profile.admin_id, profile.id) = profile.id
        )
      )
      with check (
        admin_id = (select auth.uid())
        and exists (
          select 1 from public.profiles as profile
          where profile.id = (select auth.uid())
            and profile.role = 'admin'
            and coalesce(profile.admin_id, profile.id) = profile.id
        )
      );

    revoke all on table public.agent_business_hours from anon, authenticated;
    grant select on table public.agent_business_hours to authenticated;
    grant all on table public.agent_business_hours to service_role;

    drop trigger if exists set_agent_business_hours_updated_at on public.agent_business_hours;
    create trigger set_agent_business_hours_updated_at
      before update on public.agent_business_hours
      for each row
      execute function public.set_profiles_updated_at();
  end if;
end $$;

-- ============================================================================
-- 06. CLIENTES
-- ============================================================================
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  phone_e164 text not null
    check (phone_e164 ~ '^\+[1-9][0-9]{9,14}$'),
  name text,
  email text,
  avatar_url text,
  metadata jsonb not null default '{}'::jsonb, -- Dados adicionais flexíveis
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customers_unique_phone_per_admin unique (admin_id, phone_e164)
);

comment on table public.customers is
  'Clientes do tenant. Unicidade de telefone por admin_id (não global).';
comment on column public.customers.admin_id is
  'ID da conta raiz proprietária do cliente.';
comment on column public.customers.phone_e164 is
  'Telefone normalizado E.164 (ex: +5511999999999). Único por tenant.';
comment on column public.customers.metadata is
  'Dados extras flexíveis (ex: origem, tags, preferências).';

create index if not exists customers_admin_id_idx on public.customers (admin_id);
create index if not exists customers_phone_e164_idx on public.customers (phone_e164);

alter table public.customers enable row level security;

drop policy if exists "Workspace members can read customers" on public.customers;
create policy "Workspace members can read customers"
  on public.customers
  for select
  to authenticated
  using (
    admin_id = coalesce(
      (select profile.admin_id from public.profiles as profile where profile.id = (select auth.uid())),
      (select auth.uid())
    )
  );

drop policy if exists "Workspace admins can manage customers" on public.customers;
create policy "Workspace admins can manage customers"
  on public.customers
  for all
  to authenticated
  using (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  )
  with check (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );

revoke all on table public.customers from anon, authenticated;
grant select on table public.customers to authenticated;
grant all on table public.customers to service_role;

drop trigger if exists set_customers_updated_at on public.customers;
create trigger set_customers_updated_at
  before update on public.customers
  for each row
  execute function public.set_profiles_updated_at();

-- ============================================================================
-- 07. ENDEREÇOS DOS CLIENTES
-- ============================================================================
create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  admin_id uuid not null references public.profiles (id) on delete cascade,
  label text not null, -- Ex: "Casa", "Trabalho", "Mãe"
  street text not null,
  number text,
  complement text,
  neighborhood text,
  city text not null,
  state text not null, -- UF (ex: SP)
  zip_code text not null
    check (zip_code ~ '^\d{5}-?\d{3}$'),
  country text not null default 'Brasil',
  delivery_instructions text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.customer_addresses is
  'Endereços de entrega dos clientes. Permite múltiplos por cliente.';
comment on column public.customer_addresses.label is
  'Rótulo amigável para o cliente identificar o endereço.';
comment on column public.customer_addresses.zip_code is
  'CEP no formato 00000-000 ou 00000000.';
comment on column public.customer_addresses.is_default is
  'Endereço padrão para entregas. Apenas um por cliente deve ser true.';

create index if not exists customer_addresses_customer_id_idx on public.customer_addresses (customer_id);
create index if not exists customer_addresses_admin_id_idx on public.customer_addresses (admin_id);
create index if not exists customer_addresses_is_default_idx on public.customer_addresses (customer_id, is_default) where is_default = true;

alter table public.customer_addresses enable row level security;

drop policy if exists "Workspace members can read customer addresses" on public.customer_addresses;
create policy "Workspace members can read customer addresses"
  on public.customer_addresses
  for select
  to authenticated
  using (
    admin_id = coalesce(
      (select profile.admin_id from public.profiles as profile where profile.id = (select auth.uid())),
      (select auth.uid())
    )
  );

drop policy if exists "Workspace admins can manage customer addresses" on public.customer_addresses;
create policy "Workspace admins can manage customer addresses"
  on public.customer_addresses
  for all
  to authenticated
  using (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  )
  with check (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );

revoke all on table public.customer_addresses from anon, authenticated;
grant select on table public.customer_addresses to authenticated;
grant all on table public.customer_addresses to service_role;

drop trigger if exists set_customer_addresses_updated_at on public.customer_addresses;
create trigger set_customer_addresses_updated_at
  before update on public.customer_addresses
  for each row
  execute function public.set_profiles_updated_at();

-- ============================================================================
-- 08. FUNÇÃO PARA GARANTIR APENAS UM ENDEREÇO PADRÃO POR CLIENTE
-- ============================================================================
create or replace function public.ensure_single_default_address()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.is_default then
    update public.customer_addresses
    set is_default = false,
        updated_at = now()
    where customer_id = new.customer_id
      and id != new.id
      and is_default = true;
  end if;
  return new;
end;
$function$;

drop trigger if exists ensure_single_default_address on public.customer_addresses;
create trigger ensure_single_default_address
  before insert or update on public.customer_addresses
  for each row
  execute function public.ensure_single_default_address();

comment on function public.ensure_single_default_address() is
  'Garante que apenas um endereço por cliente seja marcado como padrão.';

-- ============================================================================
-- 09. PEDIDOS (ETAPA POSTERIOR - ESTRUTURA BASE)
-- ============================================================================
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete restrict,
  address_id uuid references public.customer_addresses (id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'preparing', 'ready', 'delivering', 'delivered', 'cancelled')),
  subtotal_cents integer not null default 0 check (subtotal_cents >= 0),
  delivery_fee_cents integer not null default 0 check (delivery_fee_cents >= 0),
  discount_cents integer not null default 0 check (discount_cents >= 0),
  total_cents integer not null default 0 check (total_cents >= 0),
  payment_method text, -- pix, cash, card, etc.
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'refunded', 'failed')),
  notes text, -- Observações do cliente ou admin
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  confirmed_at timestamptz,
  delivered_at timestamptz
);

comment on table public.orders is
  'Pedidos dos clientes. Preços em centavos copiados no momento da compra.';
comment on column public.orders.subtotal_cents is
  'Soma dos itens (preço unitário * quantidade) no momento do pedido.';
comment on column public.orders.total_cents is
  'subtotal + delivery_fee - discount.';

create index if not exists orders_admin_id_idx on public.orders (admin_id);
create index if not exists orders_customer_id_idx on public.orders (customer_id);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

alter table public.orders enable row level security;

drop policy if exists "Workspace members can read orders" on public.orders;
create policy "Workspace members can read orders"
  on public.orders
  for select
  to authenticated
  using (
    admin_id = coalesce(
      (select profile.admin_id from public.profiles as profile where profile.id = (select auth.uid())),
      (select auth.uid())
    )
  );

drop policy if exists "Workspace admins can manage orders" on public.orders;
create policy "Workspace admins can manage orders"
  on public.orders
  for all
  to authenticated
  using (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  )
  with check (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );

revoke all on table public.orders from anon, authenticated;
grant select on table public.orders to authenticated;
grant all on table public.orders to service_role;

drop trigger if exists set_orders_updated_at on public.orders;
create trigger set_orders_updated_at
  before update on public.orders
  for each row
  execute function public.set_profiles_updated_at();

-- ============================================================================
-- 10. ITENS DO PEDIDO
-- ============================================================================
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  admin_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  variation_id uuid references public.product_variations (id) on delete set null,
  product_name text not null, -- Copiado no momento do pedido
  variation_name text, -- Copiado no momento do pedido (se houver)
  unit text not null, -- Copiado no momento do pedido
  unit_price_cents integer not null check (unit_price_cents >= 0), -- Preço copiado no momento
  quantity integer not null check (quantity > 0),
  total_cents integer not null check (total_cents >= 0), -- unit_price_cents * quantity
  notes text, -- Observações do item (ex: "sem cebola")
  created_at timestamptz not null default now()
);

comment on table public.order_items is
  'Itens do pedido. Preços e nomes copiados no momento da compra para imutabilidade.';
comment on column public.order_items.product_name is
  'Nome do produto no momento do pedido (não muda se produto for renomeado).';
comment on column public.order_items.variation_name is
  'Nome da variação no momento do pedido.';
comment on column public.order_items.unit_price_cents is
  'Preço unitário copiado no momento do pedido (inclui variação se houver).';
comment on column public.order_items.total_cents is
  'unit_price_cents * quantity.';

create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists order_items_admin_id_idx on public.order_items (admin_id);
create index if not exists order_items_product_id_idx on public.order_items (product_id);

alter table public.order_items enable row level security;

drop policy if exists "Workspace members can read order items" on public.order_items;
create policy "Workspace members can read order items"
  on public.order_items
  for select
  to authenticated
  using (
    admin_id = coalesce(
      (select profile.admin_id from public.profiles as profile where profile.id = (select auth.uid())),
      (select auth.uid())
    )
  );

drop policy if exists "Workspace admins can manage order items" on public.order_items;
create policy "Workspace admins can manage order items"
  on public.order_items
  for all
  to authenticated
  using (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  )
  with check (
    admin_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );

revoke all on table public.order_items from anon, authenticated;
grant select on table public.order_items to authenticated;
grant all on table public.order_items to service_role;

-- ============================================================================
-- 11. FUNÇÃO PARA CÁLCULO AUTOMÁTICO DE TOTAL DO ITEM
-- ============================================================================
create or replace function public.calculate_order_item_total()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.total_cents := new.unit_price_cents * new.quantity;
  return new;
end;
$function$;

drop trigger if exists calculate_order_item_total on public.order_items;
create trigger calculate_order_item_total
  before insert or update on public.order_items
  for each row
  execute function public.calculate_order_item_total();

comment on function public.calculate_order_item_total() is
  'Calcula total_cents = unit_price_cents * quantity automaticamente.';

-- ============================================================================
-- FIM DA MIGRATION
-- ============================================================================