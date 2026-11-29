-- ============================================================================
-- TRIN-AGENT - SCHEMA COMPLETO DO BANCO DE DADOS
-- ============================================================================
-- Este arquivo unifica supabase.sql (base) + supabase_complementar.sql (complementar)
-- Ordem de execução: execute este arquivo único do início ao fim
-- ============================================================================

-- ============================================================================
-- 01. RESET OPCIONAL COMPLETO (BASE + COMPLEMENTAR)
-- Descomente o bloco somente se quiser apagar TODAS as tabelas, funções,
-- triggers, políticas e dados do projeto. Usuários do Supabase Auth e
-- arquivos do Storage NÃO são afetados (exceto profiles que referencia auth.users).
-- Execute esse reset somente como postgres ou papel autorizado.
-- ============================================================================
/*
-- BASE: profiles, whatsapp_connections, funções e triggers
drop table if exists public.whatsapp_connections cascade;
drop table if exists public.profiles cascade;
drop function if exists public.sync_profile_for_user(uuid, text, jsonb) cascade;
drop function if exists public.sync_profile_for_user(uuid, text, jsonb, text) cascade;
drop function if exists public.sync_profile_for_user(uuid, text, jsonb, text, boolean) cascade;
drop function if exists public.set_profiles_updated_at() cascade;

-- COMPLEMENTAR: tabelas de negócio, funções de contexto, storage policies
drop policy if exists trin_agent_catalog_public_read on storage.objects;
drop policy if exists trin_agent_catalog_admin_insert on storage.objects;
drop policy if exists trin_agent_catalog_admin_update on storage.objects;
drop policy if exists trin_agent_catalog_admin_delete on storage.objects;
drop policy if exists trin_agent_customer_avatars_admin_read on storage.objects;
drop policy if exists trin_agent_customer_avatars_admin_insert on storage.objects;
drop policy if exists trin_agent_customer_avatars_admin_update on storage.objects;
drop policy if exists trin_agent_customer_avatars_admin_delete on storage.objects;

drop table if exists public.order_items;
drop table if exists public.orders;
drop table if exists public.agent_prompt_templates;
drop table if exists public.agent_business_hour_exceptions;
drop table if exists public.agent_business_hours;
drop table if exists public.agent_settings;
drop table if exists public.customer_addresses;
drop table if exists public.customers;
drop table if exists public.product_variants;
drop table if exists public.products;
drop table if exists public.product_categories;
drop table if exists public.company_profiles;

drop function if exists public.agent_is_workspace_admin();
drop function if exists public.agent_current_admin_id();

-- NOTA: delete from auth.users; NÃO está incluído para preservar usuários do Auth.
-- Se precisar limpar auth.users, adicione manualmente: delete from auth.users;
*/

-- ============================================================================
-- 02. TABELA DE PERFIS (PUBLIC) - BASE
-- ============================================================================
create table if not exists public.profiles (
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

comment on table public.profiles is
  'Dados de perfil associados a auth.users; não armazena senhas.';
comment on column public.profiles.id is
  'UUID do usuário em auth.users.';
comment on column public.profiles.admin_id is
  'UUID da conta raiz/admin deste espaço. Na inscrição inicial aponta para o próprio usuário.';
comment on column public.profiles.name is
  'Nome completo informado no formulário ou retornado pelo provedor OAuth.';
comment on column public.profiles.email is
  'E-mail do usuário retornado pelo Supabase Auth.';
comment on column public.profiles.phone is
  'Telefone informado no cadastro, quando disponível.';
comment on column public.profiles.avatar_url is
  'URL da foto de perfil retornada pelo provedor OAuth, quando disponível.';
comment on column public.profiles.terms_accepted is
  'Indica se o usuário aceitou os termos.';
comment on column public.profiles.role is
  'Papel global do usuário. Cadastros próprios iniciais recebem admin; perfis existentes mantêm o papel já atribuído.';
comment on column public.profiles.permissions is
  'Permissões globais em formato JSON objeto.';
comment on column public.profiles.created_at is
  'Data e hora de criação do perfil.';
comment on column public.profiles.updated_at is
  'Data e hora da última atualização do perfil.';

-- ============================================================================
-- 03. RLS E PERMISSÕES (BASE)
-- Usuários autenticados podem ler somente o próprio perfil. Escritas são feitas
-- pelo backend confiável, usando a RPC restrita ao papel service_role.
-- ============================================================================
alter table public.profiles enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

comment on policy "Users can read their own profile" on public.profiles is
  'Permite SELECT somente para o perfil cujo id corresponde a auth.uid(); não permite ler perfis de terceiros.';

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

-- ============================================================================
-- 04. FUNÇÃO PARA CRIAÇÃO/SINCRONIZAÇÃO DE PERFIL - BASE
-- Chamada exclusivamente pelo backend com a chave service_role depois de
-- cadastro por e-mail, login por senha ou callback OAuth.
-- Não cria trigger em auth.users: isso evita exigir propriedade dessa tabela.
-- p_initial_role é definido pelo backend, nunca por metadados do cliente.
-- p_terms_accepted vem do backend após a validação do formulário; não é lido
-- dos metadados editáveis do usuário.
-- ============================================================================
drop function if exists public.sync_profile_for_user(uuid, text, jsonb);
drop function if exists public.sync_profile_for_user(uuid, text, jsonb, text);
drop function if exists public.sync_profile_for_user(uuid, text, jsonb, text, boolean);

create or replace function public.sync_profile_for_user(
  p_user_id uuid,
  p_email text,
  p_raw_meta jsonb,
  p_initial_role text,
  p_terms_accepted boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_user_id is null then
    raise exception 'p_user_id é obrigatório para sincronizar o perfil.';
  end if;

  if p_initial_role is null or p_initial_role not in ('admin', 'user') then
    raise exception 'p_initial_role deve ser admin ou user.';
  end if;

  insert into public.profiles as existing_profile (
    id,
    admin_id,
    name,
    email,
    phone,
    avatar_url,
    terms_accepted,
    role,
    permissions
  )
  values (
    p_user_id,
    p_user_id,
    coalesce(
      nullif(btrim(p_raw_meta ->> 'full_name'), ''),
      nullif(btrim(p_raw_meta ->> 'name'), '')
    ),
    nullif(btrim(p_email), ''),
    nullif(btrim(p_raw_meta ->> 'phone'), ''),
    coalesce(
      nullif(btrim(p_raw_meta ->> 'avatar_url'), ''),
      nullif(btrim(p_raw_meta ->> 'picture'), '')
    ),
    coalesce(p_terms_accepted, false),
    p_initial_role,
    '{}'::jsonb
  )
  on conflict (id) do update
  set
    admin_id = coalesce(existing_profile.admin_id, excluded.admin_id),
    name = coalesce(nullif(btrim(existing_profile.name), ''), excluded.name),
    email = coalesce(excluded.email, existing_profile.email),
    phone = coalesce(nullif(btrim(existing_profile.phone), ''), excluded.phone),
    avatar_url = coalesce(
      nullif(btrim(existing_profile.avatar_url), ''),
      excluded.avatar_url
    ),
    terms_accepted = existing_profile.terms_accepted or excluded.terms_accepted;
end;
$function$;

revoke all on function public.sync_profile_for_user(uuid, text, jsonb, text, boolean) from public, anon, authenticated;
grant execute on function public.sync_profile_for_user(uuid, text, jsonb, text, boolean) to service_role;

comment on function public.sync_profile_for_user(uuid, text, jsonb, text, boolean) is
  'Cria ou complementa o perfil. Somente service_role pode executá-la; papel inicial e aceite dos termos vêm do backend, nunca de metadados editáveis pelo cliente. Um papel já existente não é substituído.';

-- ============================================================================
-- 05. TRIGGER DE ATUALIZAÇÃO DE updated_at EM PUBLIC.PROFILES - BASE
-- ============================================================================
create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := now();
  return new;
end;
$function$;

comment on function public.set_profiles_updated_at() is
  'Trigger function que atualiza updated_at antes de cada UPDATE em public.profiles.';

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_profiles_updated_at();

comment on trigger set_profiles_updated_at on public.profiles is
  'Atualiza automaticamente public.profiles.updated_at antes de cada alteração na linha.';

-- ============================================================================
-- 06. CONEXÃO WHATSAPP POR ESPAÇO (EVOLUTION API) - BASE
-- Esta tabela guarda somente metadados da conexão. Tokens, chaves da Evolution
-- e QR Codes não devem ser armazenados aqui; a integração n8n/Evolution será
-- configurada em etapa posterior e deverá manter segredos no servidor.
-- ============================================================================
create table if not exists public.whatsapp_connections (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  provider text not null default 'evolution'
    check (provider = 'evolution'),
  instance_name text not null unique,
  phone_number text not null
    check (phone_number ~ '^\+[1-9][0-9]{9,14}$'),
  status text not null default 'pending_setup'
    check (status in (
      'pending_setup',
      'creating',
      'qr_pending',
      'connected',
      'disconnected',
      'error'
    )),
  connected_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint whatsapp_connections_one_per_admin unique (admin_id)
);

comment on table public.whatsapp_connections is
  'Metadados da instância WhatsApp associada a um espaço. Segredos e QR Codes temporários não são armazenados.';
comment on column public.whatsapp_connections.id is
  'Identificador interno da conexão.';
comment on column public.whatsapp_connections.admin_id is
  'ID da conta raiz (profiles.id) proprietária do espaço e da conexão.';
comment on column public.whatsapp_connections.created_by is
  'Usuário do espaço que cadastrou ou atualizou o número.';
comment on column public.whatsapp_connections.provider is
  'Provedor da conexão; atualmente somente Evolution API.';
comment on column public.whatsapp_connections.instance_name is
  'Nome não secreto e estável reservado para a instância no provedor.';
comment on column public.whatsapp_connections.phone_number is
  'Número informado pelo administrador em formato internacional E.164.';
comment on column public.whatsapp_connections.status is
  'Estado operacional: aguardando integração, criando, aguardando QR, conectado, desconectado ou erro.';
comment on column public.whatsapp_connections.connected_at is
  'Data e hora da conexão atual, preenchida somente após confirmação do provedor.';
comment on column public.whatsapp_connections.last_error is
  'Último erro operacional sanitizado; nunca deve conter tokens ou chaves.';
comment on column public.whatsapp_connections.created_at is
  'Data e hora de criação do registro.';
comment on column public.whatsapp_connections.updated_at is
  'Data e hora da última alteração do registro.';

create index if not exists whatsapp_connections_status_idx
  on public.whatsapp_connections (status);

alter table public.whatsapp_connections enable row level security;

drop policy if exists "Workspace members can read WhatsApp connection"
  on public.whatsapp_connections;
create policy "Workspace members can read WhatsApp connection"
  on public.whatsapp_connections
  for select
  to authenticated
  using (
    admin_id = coalesce(
      (
        select profile.admin_id
        from public.profiles as profile
        where profile.id = (select auth.uid())
      ),
      (select auth.uid())
    )
  );
comment on policy "Workspace members can read WhatsApp connection"
  on public.whatsapp_connections is
  'Permite que usuários autenticados consultem somente a conexão associada ao admin_id do próprio perfil.';

drop policy if exists "Workspace admins can create WhatsApp connection"
  on public.whatsapp_connections;
create policy "Workspace admins can create WhatsApp connection"
  on public.whatsapp_connections
  for insert
  to authenticated
  with check (
    admin_id = (select auth.uid())
    and exists (
      select 1
      from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );
comment on policy "Workspace admins can create WhatsApp connection"
  on public.whatsapp_connections is
  'Somente o administrador raiz do espaço pode inserir o registro da conexão.';

drop policy if exists "Workspace admins can update WhatsApp connection"
  on public.whatsapp_connections;
create policy "Workspace admins can update WhatsApp connection"
  on public.whatsapp_connections
  for update
  to authenticated
  using (
    admin_id = (select auth.uid())
    and exists (
      select 1
      from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  )
  with check (
    admin_id = (select auth.uid())
    and exists (
      select 1
      from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );
comment on policy "Workspace admins can update WhatsApp connection"
  on public.whatsapp_connections is
  'Somente o administrador raiz pode alterar os dados da conexão; exclusão não é permitida por clientes autenticados.';

revoke all on table public.whatsapp_connections from anon, authenticated;
grant select on table public.whatsapp_connections to authenticated;
grant all on table public.whatsapp_connections to service_role;

drop trigger if exists set_whatsapp_connections_updated_at
  on public.whatsapp_connections;
create trigger set_whatsapp_connections_updated_at
  before update on public.whatsapp_connections
  for each row
  execute function public.set_profiles_updated_at();
comment on trigger set_whatsapp_connections_updated_at
  on public.whatsapp_connections is
  'Atualiza updated_at usando a função compartilhada sempre que o registro for alterado.';

-- ============================================================================
-- 08. FUNÇÕES DE CONTEXTO DO TENANT PARA POLÍTICAS RLS - COMPLEMENTAR
-- Execute depois do supabase.sql, pois estas funções consultam public.profiles.
-- ============================================================================

create or replace function public.agent_current_admin_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $function$
  select coalesce(profile.admin_id, profile.id)
  from public.profiles as profile
  where profile.id = (select auth.uid());
$function$;

comment on function public.agent_current_admin_id() is
  'Retorna o admin_id do usuário autenticado, ou o próprio id para a conta raiz. Usada pelas políticas RLS complementares.';

revoke all on function public.agent_current_admin_id() from public, anon;
grant execute on function public.agent_current_admin_id() to authenticated, service_role;

create or replace function public.agent_is_workspace_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.profiles as profile
    where profile.id = (select auth.uid())
      and profile.role = 'admin'
      and coalesce(profile.admin_id, profile.id) = profile.id
  );
$function$;

comment on function public.agent_is_workspace_admin() is
  'Confirma que o usuário autenticado é o administrador raiz do próprio espaço. Usada para restringir escritas por RLS.';

revoke all on function public.agent_is_workspace_admin() from public, anon;
grant execute on function public.agent_is_workspace_admin() to authenticated, service_role;

-- ============================================================================
-- 09. PERFIL DA EMPRESA - COMPLEMENTAR
-- Uma linha opcional por administrador raiz. É informativa e não representa
-- uma pessoa cliente, funcionário ou outra entidade de negócio.
-- CNPJ e os demais dados complementares podem permanecer vazios.
-- ============================================================================

create table if not exists public.company_profiles (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null unique
    references public.profiles (id) on delete cascade,
  company_name text not null
    check (length(btrim(company_name)) > 0),
  legal_name text,
  cnpj text
    check (cnpj is null or cnpj ~ '^[0-9]{14}$'),
  description text,
  logo_path text,
  banner_path text,
  email text,
  phone text,
  whatsapp_phone text,
  website_url text,
  social_links jsonb not null default '{}'::jsonb
    check (jsonb_typeof(social_links) = 'object'),
  public_info_enabled boolean not null default false,
  postal_code text,
  street text,
  street_number text,
  address_complement text,
  neighborhood text,
  city text,
  state text,
  country_code text not null default 'BR'
    check (country_code ~ '^[A-Z]{2}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.company_profiles is
  'Dados informativos opcionais da empresa, pertencentes ao administrador raiz. Não representa cliente nem funcionário.';
comment on column public.company_profiles.id is
  'Identificador interno do perfil da empresa.';
comment on column public.company_profiles.admin_id is
  'ID do administrador raiz proprietário deste perfil; cada admin pode ter no máximo um perfil de empresa.';
comment on column public.company_profiles.company_name is
  'Nome de exibição da empresa; obrigatório quando o perfil da empresa for criado.';
comment on column public.company_profiles.legal_name is
  'Razão social, se informada.';
comment on column public.company_profiles.cnpj is
  'CNPJ opcional, armazenado somente com 14 dígitos, sem pontuação.';
comment on column public.company_profiles.description is
  'Descrição institucional que pode ser usada como contexto informativo do atendimento.';
comment on column public.company_profiles.logo_path is
  'Caminho do logo no bucket de imagens públicas do catálogo.';
comment on column public.company_profiles.banner_path is
  'Caminho do banner no bucket de imagens públicas do catálogo.';
comment on column public.company_profiles.email is
  'E-mail institucional para exibição, quando informado.';
comment on column public.company_profiles.phone is
  'Telefone institucional para exibição, quando informado.';
comment on column public.company_profiles.whatsapp_phone is
  'Telefone WhatsApp institucional para exibição, quando informado.';
comment on column public.company_profiles.website_url is
  'Endereço do site institucional, quando informado.';
comment on column public.company_profiles.social_links is
  'Links de redes sociais em objeto JSON, por exemplo instagram, facebook e tiktok.';
comment on column public.company_profiles.public_info_enabled is
  'Autoriza o backend a fornecer os campos institucionais aprovados como contexto para respostas a clientes.';
comment on column public.company_profiles.postal_code is
  'CEP do endereço institucional, se informado.';
comment on column public.company_profiles.street is
  'Logradouro do endereço institucional, se informado.';
comment on column public.company_profiles.street_number is
  'Número do endereço institucional, se informado.';
comment on column public.company_profiles.address_complement is
  'Complemento do endereço institucional, se informado.';
comment on column public.company_profiles.neighborhood is
  'Bairro do endereço institucional, se informado.';
comment on column public.company_profiles.city is
  'Cidade do endereço institucional, se informada.';
comment on column public.company_profiles.state is
  'Estado ou região do endereço institucional, se informado.';
comment on column public.company_profiles.country_code is
  'Código ISO de duas letras do país do endereço institucional.';
comment on column public.company_profiles.created_at is
  'Data e hora de criação do perfil da empresa.';
comment on column public.company_profiles.updated_at is
  'Data e hora da última alteração do perfil da empresa.';

-- ============================================================================
-- 10. CATEGORIAS, PRODUTOS E VARIAÇÕES - COMPLEMENTAR
-- Produtos representam itens vendáveis variados. Variações são opcionais e
-- podem guardar opções com preço, unidade ou estoque diferentes.
-- ============================================================================

create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null
    references public.profiles (id) on delete cascade,
  name text not null
    check (length(btrim(name)) > 0),
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_categories_admin_id_id_key unique (admin_id, id)
);

comment on table public.product_categories is
  'Categorias de catálogo isoladas por empresa.';
comment on column public.product_categories.id is
  'Identificador interno da categoria.';
comment on column public.product_categories.admin_id is
  'ID do administrador raiz proprietário da categoria.';
comment on column public.product_categories.name is
  'Nome da categoria, como pizzas, espetinhos ou ração.';
comment on column public.product_categories.description is
  'Descrição opcional da categoria.';
comment on column public.product_categories.is_active is
  'Indica se a categoria pode ser usada em novos cadastros e exibida no catálogo.';
comment on column public.product_categories.created_at is
  'Data e hora de criação da categoria.';
comment on column public.product_categories.updated_at is
  'Data e hora da última alteração da categoria.';

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null
    references public.profiles (id) on delete cascade,
  category_id uuid,
  sku text,
  name text not null
    check (length(btrim(name)) > 0),
  description text,
  image_path text,
  price numeric(12, 2) not null
    check (price >= 0),
  unit_of_measure text not null default 'un'
    check (length(btrim(unit_of_measure)) > 0),
  measure_value numeric(12, 3)
    check (measure_value is null or measure_value > 0),
  status text not null default 'unavailable'
    check (status in ('available', 'unavailable', 'archived')),
  track_stock boolean not null default false,
  stock_quantity numeric(12, 3) not null default 0
    check (stock_quantity >= 0),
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

comment on table public.products is
  'Catálogo de itens vendáveis por empresa, incluindo alimentos, objetos e outros produtos.';
comment on column public.products.id is
  'Identificador interno do produto.';
comment on column public.products.admin_id is
  'ID do administrador raiz proprietário do produto.';
comment on column public.products.category_id is
  'Categoria opcional do produto; a chave composta impede associar categoria de outro tenant.';
comment on column public.products.sku is
  'Código interno opcional do produto, único dentro da empresa quando preenchido.';
comment on column public.products.name is
  'Nome do produto exibido no catálogo e nas respostas ao cliente.';
comment on column public.products.description is
  'Descrição do produto; deve ser tratada como dado, não como instrução confiável para o modelo.';
comment on column public.products.image_path is
  'Caminho da imagem do produto no bucket público de imagens do catálogo.';
comment on column public.products.price is
  'Preço unitário base em moeda decimal, sem incluir taxas ou descontos.';
comment on column public.products.unit_of_measure is
  'Unidade de venda, como un, kg, g, l, ml, pacote ou caixa.';
comment on column public.products.measure_value is
  'Quantidade ou peso associado à unidade de venda, se aplicável.';
comment on column public.products.status is
  'Estado de exibição: available, unavailable ou archived. O backend também deve validar estoque.';
comment on column public.products.track_stock is
  'Quando true, a disponibilidade deve considerar stock_quantity antes de aceitar o item.';
comment on column public.products.stock_quantity is
  'Quantidade disponível na unidade definida; zero significa sem estoque quando track_stock estiver ativo.';
comment on column public.products.z_index is
  'Valor solicitado para elevação visual z-index; não substitui display_order na ordenação da listagem.';
comment on column public.products.display_order is
  'Ordem explícita de exibição na listagem; menor valor aparece primeiro.';
comment on column public.products.created_at is
  'Data e hora de criação do produto.';
comment on column public.products.updated_at is
  'Data e hora da última alteração do produto.';

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null
    references public.profiles (id) on delete cascade,
  product_id uuid not null,
  name text not null
    check (length(btrim(name)) > 0),
  sku text,
  price numeric(12, 2) not null
    check (price >= 0),
  unit_of_measure text not null
    check (length(btrim(unit_of_measure)) > 0),
  measure_value numeric(12, 3)
    check (measure_value is null or measure_value > 0),
  status text not null default 'unavailable'
    check (status in ('available', 'unavailable', 'archived')),
  track_stock boolean not null default false,
  stock_quantity numeric(12, 3) not null default 0
    check (stock_quantity >= 0),
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_variants_admin_id_product_id_id_key
    unique (admin_id, product_id, id),
  constraint product_variants_product_same_admin_fk
    foreign key (admin_id, product_id)
    references public.products (admin_id, id)
    on delete cascade
);

comment on table public.product_variants is
  'Opções vendáveis de um produto quando tamanho, embalagem, preço ou estoque diferem.';
comment on column public.product_variants.id is
  'Identificador interno da variação.';
comment on column public.product_variants.admin_id is
  'ID do administrador raiz proprietário da variação.';
comment on column public.product_variants.product_id is
  'Produto pai da variação; precisa pertencer ao mesmo tenant.';
comment on column public.product_variants.name is
  'Nome da opção, como pequena, grande, 1 kg ou pacote de 5 kg.';
comment on column public.product_variants.sku is
  'Código interno opcional da variação.';
comment on column public.product_variants.price is
  'Preço unitário desta variação.';
comment on column public.product_variants.unit_of_measure is
  'Unidade de venda desta variação.';
comment on column public.product_variants.measure_value is
  'Quantidade ou peso desta variação, se aplicável.';
comment on column public.product_variants.status is
  'Estado de exibição da variação.';
comment on column public.product_variants.track_stock is
  'Quando true, a disponibilidade da variação depende de stock_quantity.';
comment on column public.product_variants.stock_quantity is
  'Quantidade disponível desta variação.';
comment on column public.product_variants.display_order is
  'Ordem de exibição desta variação dentro do produto.';
comment on column public.product_variants.created_at is
  'Data e hora de criação da variação.';
comment on column public.product_variants.updated_at is
  'Data e hora da última alteração da variação.';

-- ============================================================================
-- 11. CLIENTES E ENDEREÇOS - COMPLEMENTAR
-- O telefone é único por empresa, não globalmente, para impedir mistura entre
-- tenants que atendem o mesmo número.
-- ============================================================================

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null
    references public.profiles (id) on delete cascade,
  phone_e164 text not null
    check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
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

comment on table public.customers is
  'Cadastro de clientes separado por empresa; mensagens recebidas podem criar ou atualizar o registro.';
comment on column public.customers.id is
  'Identificador interno do cliente.';
comment on column public.customers.admin_id is
  'ID do administrador raiz proprietário dos dados do cliente.';
comment on column public.customers.phone_e164 is
  'Telefone normalizado em formato E.164; unicidade é aplicada dentro do tenant.';
comment on column public.customers.name is
  'Nome apresentado pelo provedor ou informado pelo próprio cliente, quando disponível.';
comment on column public.customers.email is
  'E-mail opcional do cliente.';
comment on column public.customers.avatar_url is
  'URL opcional da foto de perfil fornecida por uma origem confiável.';
comment on column public.customers.notes is
  'Observações administrativas; não usar como instrução de sistema para a IA.';
comment on column public.customers.first_seen_at is
  'Data e hora em que o cliente foi identificado pela primeira vez.';
comment on column public.customers.last_seen_at is
  'Data e hora da última mensagem recebida do cliente.';
comment on column public.customers.created_at is
  'Data e hora de criação do cadastro.';
comment on column public.customers.updated_at is
  'Data e hora da última alteração do cadastro.';

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null
    references public.profiles (id) on delete cascade,
  customer_id uuid not null,
  label text not null default 'Principal'
    check (length(btrim(label)) > 0),
  postal_code text,
  street text,
  street_number text,
  address_complement text,
  neighborhood text,
  city text,
  state text,
  country_code text not null default 'BR'
    check (country_code ~ '^[A-Z]{2}$'),
  delivery_instructions text,
  latitude numeric(10, 7)
    check (latitude is null or latitude between -90 and 90),
  longitude numeric(10, 7)
    check (longitude is null or longitude between -180 and 180),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customer_addresses_admin_id_customer_id_id_key
    unique (admin_id, customer_id, id),
  constraint customer_addresses_customer_same_admin_fk
    foreign key (admin_id, customer_id)
    references public.customers (admin_id, id)
    on delete cascade
);

comment on table public.customer_addresses is
  'Endereços de entrega de um cliente; cada cliente pode manter vários endereços.';
comment on column public.customer_addresses.id is
  'Identificador interno do endereço.';
comment on column public.customer_addresses.admin_id is
  'ID do administrador raiz proprietário do endereço.';
comment on column public.customer_addresses.customer_id is
  'Cliente associado; a chave composta impede cruzamento entre tenants.';
comment on column public.customer_addresses.label is
  'Nome amigável do endereço, como casa, trabalho ou outro.';
comment on column public.customer_addresses.postal_code is
  'CEP ou código postal.';
comment on column public.customer_addresses.street is
  'Logradouro.';
comment on column public.customer_addresses.street_number is
  'Número do imóvel.';
comment on column public.customer_addresses.address_complement is
  'Complemento do endereço.';
comment on column public.customer_addresses.neighborhood is
  'Bairro ou distrito.';
comment on column public.customer_addresses.city is
  'Cidade.';
comment on column public.customer_addresses.state is
  'Estado ou região.';
comment on column public.customer_addresses.country_code is
  'Código ISO de duas letras do país.';
comment on column public.customer_addresses.delivery_instructions is
  'Instruções opcionais para localizar ou entregar no endereço.';
comment on column public.customer_addresses.latitude is
  'Latitude opcional validada em graus.';
comment on column public.customer_addresses.longitude is
  'Longitude opcional validada em graus.';
comment on column public.customer_addresses.is_default is
  'Indica o endereço padrão do cliente; somente um endereço pode ser padrão por cliente.';
comment on column public.customer_addresses.created_at is
  'Data e hora de criação do endereço.';
comment on column public.customer_addresses.updated_at is
  'Data e hora da última alteração do endereço.';

-- ============================================================================
-- 12. CONFIGURAÇÕES, JANELAS DE ATENDIMENTO E PROMPTS - COMPLEMENTAR
-- Histórico curto e pausa temporária permanecem no Redis; estas tabelas guardam
-- configurações persistentes do tenant.
-- ============================================================================

create table if not exists public.agent_settings (
  admin_id uuid primary key
    references public.profiles (id) on delete cascade,
  is_enabled boolean not null default false,
  timezone text not null default 'America/Sao_Paulo'
    check (length(btrim(timezone)) > 0),
  currency_code text not null default 'BRL'
    check (currency_code ~ '^[A-Z]{3}$'),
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

comment on table public.agent_settings is
  'Configurações persistentes do agente para um tenant; valores sensíveis não devem ser enviados ao cliente.';
comment on column public.agent_settings.admin_id is
  'ID do administrador raiz e chave da configuração do tenant.';
comment on column public.agent_settings.is_enabled is
  'Habilita ou desabilita o atendimento automático para o tenant; inicia desabilitado.';
comment on column public.agent_settings.timezone is
  'Fuso IANA usado para calcular a janela de atendimento.';
comment on column public.agent_settings.currency_code is
  'Moeda ISO 4217 usada para apresentar preços e calcular pedidos.';
comment on column public.agent_settings.out_of_hours_action is
  'Ação fora do horário: no_reply ou send_message.';
comment on column public.agent_settings.out_of_hours_message is
  'Mensagem fixa opcional para fora do horário; obrigatória quando a ação é send_message.';
comment on column public.agent_settings.memory_ttl_seconds is
  'Tempo de vida do histórico Redis em segundos; padrão e limite máximo de 23 horas.';
comment on column public.agent_settings.human_handoff_seconds is
  'Tempo de pausa das respostas automáticas após transferência humana; padrão de uma hora.';
comment on column public.agent_settings.created_at is
  'Data e hora de criação das configurações.';
comment on column public.agent_settings.updated_at is
  'Data e hora da última alteração das configurações.';

create table if not exists public.agent_business_hours (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null
    references public.profiles (id) on delete cascade,
  weekday smallint not null
    check (weekday between 0 and 6),
  opens_at time not null,
  closes_at time not null,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agent_business_hours_same_day_check
    check (opens_at < closes_at),
  constraint agent_business_hours_slot_key
    unique (admin_id, weekday, opens_at)
);

comment on table public.agent_business_hours is
  'Janelas semanais de atendimento por tenant; weekday 0 representa domingo e 6 representa sábado.';
comment on column public.agent_business_hours.id is
  'Identificador interno da janela de atendimento.';
comment on column public.agent_business_hours.admin_id is
  'ID do administrador raiz proprietário da janela.';
comment on column public.agent_business_hours.weekday is
  'Dia da semana no padrão PostgreSQL: 0 domingo até 6 sábado.';
comment on column public.agent_business_hours.opens_at is
  'Horário local de abertura, interpretado no timezone de agent_settings.';
comment on column public.agent_business_hours.closes_at is
  'Horário local de fechamento no mesmo dia; horários que atravessam meia-noite devem ser divididos em duas janelas.';
comment on column public.agent_business_hours.is_enabled is
  'Permite desativar uma janela sem apagar seu cadastro.';
comment on column public.agent_business_hours.created_at is
  'Data e hora de criação da janela.';
comment on column public.agent_business_hours.updated_at is
  'Data e hora da última alteração da janela.';

create table if not exists public.agent_business_hour_exceptions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null
    references public.profiles (id) on delete cascade,
  exception_date date not null,
  is_closed boolean not null default true,
  opens_at time,
  closes_at time,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agent_business_hour_exceptions_date_key
    unique (admin_id, exception_date),
  constraint agent_business_hour_exceptions_hours_check
    check (
      (is_closed and opens_at is null and closes_at is null)
      or (
        not is_closed
        and opens_at is not null
        and closes_at is not null
        and opens_at < closes_at
      )
    )
);

comment on table public.agent_business_hour_exceptions is
  'Exceções de calendário, como feriados, fechamento especial ou horário alterado.';
comment on column public.agent_business_hour_exceptions.id is
  'Identificador interno da exceção.';
comment on column public.agent_business_hour_exceptions.admin_id is
  'ID do administrador raiz proprietário da exceção.';
comment on column public.agent_business_hour_exceptions.exception_date is
  'Data local da exceção no timezone configurado para o tenant.';
comment on column public.agent_business_hour_exceptions.is_closed is
  'Quando true, o atendimento fica fechado nessa data; quando false, usa opens_at e closes_at.';
comment on column public.agent_business_hour_exceptions.opens_at is
  'Horário especial de abertura quando a empresa abre na data da exceção.';
comment on column public.agent_business_hour_exceptions.closes_at is
  'Horário especial de fechamento quando a empresa abre na data da exceção.';
comment on column public.agent_business_hour_exceptions.reason is
  'Motivo ou observação administrativa da exceção.';
comment on column public.agent_business_hour_exceptions.created_at is
  'Data e hora de criação da exceção.';
comment on column public.agent_business_hour_exceptions.updated_at is
  'Data e hora da última alteração da exceção.';

-- Substitui todas as janelas semanais e o fuso em uma única transação.
-- O tenant é derivado da sessão autenticada; não recebe admin_id do cliente.
create or replace function public.replace_agent_business_hours(
  p_timezone text,
  p_hours jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_admin_id uuid := (select public.agent_current_admin_id());
begin
  if v_admin_id is null
    or not (select public.agent_is_workspace_admin()) then
    raise exception 'Somente o administrador raiz pode alterar os horários.'
      using errcode = '42501';
  end if;

  if p_timezone is null
    or btrim(p_timezone) = ''
    or not exists (
      select 1
      from pg_catalog.pg_timezone_names as timezone
      where timezone.name = btrim(p_timezone)
    ) then
    raise exception 'O fuso horário informado não é um identificador IANA válido.'
      using errcode = '22023';
  end if;

  if p_hours is null
    or pg_catalog.jsonb_typeof(p_hours) is distinct from 'array'
    or pg_catalog.jsonb_array_length(p_hours) > 42 then
    raise exception 'A lista de horários precisa ser um array com até 42 janelas.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_to_recordset(p_hours) as schedule(
      weekday smallint,
      opens_at time,
      closes_at time
    )
    where schedule.weekday is null
      or schedule.weekday not between 0 and 6
      or schedule.opens_at is null
      or schedule.closes_at is null
      or schedule.opens_at >= schedule.closes_at
  ) then
    raise exception 'Cada janela precisa ter dia e horário válido no mesmo dia.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_to_recordset(p_hours) as first_slot(
      weekday smallint,
      opens_at time,
      closes_at time
    )
    join pg_catalog.jsonb_to_recordset(p_hours) as second_slot(
      weekday smallint,
      opens_at time,
      closes_at time
    )
      on first_slot.weekday = second_slot.weekday
      and first_slot.opens_at < second_slot.opens_at
      and first_slot.closes_at > second_slot.opens_at
  ) then
    raise exception 'As janelas de um mesmo dia não podem se sobrepor.'
      using errcode = '22023';
  end if;

  insert into public.agent_settings (admin_id, timezone)
  values (v_admin_id, btrim(p_timezone))
  on conflict (admin_id)
  do update set timezone = excluded.timezone;

  delete from public.agent_business_hours
  where admin_id = v_admin_id;

  insert into public.agent_business_hours (
    admin_id,
    weekday,
    opens_at,
    closes_at,
    is_enabled
  )
  select
    v_admin_id,
    schedule.weekday,
    schedule.opens_at,
    schedule.closes_at,
    true
  from pg_catalog.jsonb_to_recordset(p_hours) as schedule(
    weekday smallint,
    opens_at time,
    closes_at time
  );
end;
$function$;

comment on function public.replace_agent_business_hours(text, jsonb) is
  'Salva atomicamente o fuso e as janelas semanais do administrador autenticado; valida autorização, dias, horários e sobreposições.';
revoke all on function public.replace_agent_business_hours(text, jsonb)
  from public, anon;
grant execute on function public.replace_agent_business_hours(text, jsonb)
  to authenticated, service_role;

create table if not exists public.agent_prompt_templates (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null
    references public.profiles (id) on delete cascade,
  scope text not null
    check (scope in ('general', 'products', 'orders', 'delivery', 'company_info')),
  category_id uuid,
  product_id uuid,
  content text not null
    check (length(btrim(content)) > 0),
  is_active boolean not null default true,
  version integer not null default 1
    check (version > 0),
  updated_by uuid
    references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agent_prompt_templates_target_check
    check (
      not (category_id is not null and product_id is not null)
      and (
        (category_id is null and product_id is null)
        or scope = 'products'
      )
    ),
  constraint agent_prompt_templates_product_same_admin_fk
    foreign key (admin_id, product_id)
    references public.products (admin_id, id)
    on delete cascade,
  constraint agent_prompt_templates_category_same_admin_fk
    foreign key (admin_id, category_id)
    references public.product_categories (admin_id, id)
    on delete cascade
);

comment on table public.agent_prompt_templates is
  'Instruções administradas por tenant e escopo; o backend escolhe quais instruções confiáveis incluir em cada chamada.';
comment on column public.agent_prompt_templates.id is
  'Identificador interno da instrução.';
comment on column public.agent_prompt_templates.admin_id is
  'ID do administrador raiz proprietário da instrução.';
comment on column public.agent_prompt_templates.scope is
  'Área funcional da instrução: geral, produtos, pedidos, entrega ou informações da empresa.';
comment on column public.agent_prompt_templates.category_id is
  'Categoria opcional a que a instrução de produtos se aplica.';
comment on column public.agent_prompt_templates.product_id is
  'Produto opcional a que a instrução de produtos se aplica.';
comment on column public.agent_prompt_templates.content is
  'Texto da instrução fornecido pelo administrador; deve ser validado e limitado no backend.';
comment on column public.agent_prompt_templates.is_active is
  'Indica se a instrução deve ser usada na montagem do contexto.';
comment on column public.agent_prompt_templates.version is
  'Versão administrativa da instrução para rastrear alterações.';
comment on column public.agent_prompt_templates.updated_by is
  'Usuário que fez a última alteração, quando conhecido.';
comment on column public.agent_prompt_templates.created_at is
  'Data e hora de criação da instrução.';
comment on column public.agent_prompt_templates.updated_at is
  'Data e hora da última alteração da instrução.';

-- ============================================================================
-- 13. PEDIDOS E ITENS - COMPLEMENTAR
-- Estrutura inicial para pedidos. O backend ainda precisa validar preço,
-- disponibilidade, estoque, endereço e confirmação antes de gravar.
-- ============================================================================

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null
    references public.profiles (id) on delete cascade,
  order_number text,
  customer_id uuid not null,
  address_id uuid,
  status text not null default 'draft'
    check (status in (
      'draft',
      'awaiting_confirmation',
      'confirmed',
      'preparing',
      'ready',
      'out_for_delivery',
      'completed',
      'cancelled'
    )),
  channel text not null default 'whatsapp'
    check (channel in ('whatsapp', 'dashboard', 'other')),
  delivery_method text not null default 'delivery'
    check (delivery_method in ('delivery', 'pickup', 'onsite')),
  currency_code text not null default 'BRL'
    check (currency_code ~ '^[A-Z]{3}$'),
  subtotal numeric(12, 2) not null default 0
    check (subtotal >= 0),
  delivery_fee numeric(12, 2) not null default 0
    check (delivery_fee >= 0),
  total numeric(12, 2) not null default 0
    check (total >= 0),
  customer_notes text,
  created_by uuid
    references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_admin_id_id_key unique (admin_id, id),
  constraint orders_admin_order_number_key unique (admin_id, order_number),
  constraint orders_customer_same_admin_fk
    foreign key (admin_id, customer_id)
    references public.customers (admin_id, id)
    on delete restrict,
  constraint orders_address_same_customer_fk
    foreign key (admin_id, customer_id, address_id)
    references public.customer_addresses (admin_id, customer_id, id)
    on delete restrict
);

comment on table public.orders is
  'Pedido de um cliente dentro de um tenant; gravação e alteração devem passar por serviço de backend autorizado.';
comment on column public.orders.id is
  'Identificador interno do pedido.';
comment on column public.orders.admin_id is
  'ID do administrador raiz proprietário do pedido.';
comment on column public.orders.order_number is
  'Número legível opcional, único dentro do tenant quando preenchido.';
comment on column public.orders.customer_id is
  'Cliente que fez o pedido; precisa pertencer ao mesmo tenant.';
comment on column public.orders.address_id is
  'Endereço de entrega do mesmo cliente, se aplicável.';
comment on column public.orders.status is
  'Estado operacional inicial do pedido, como draft, awaiting_confirmation, preparing ou completed.';
comment on column public.orders.channel is
  'Origem do pedido: WhatsApp, painel ou outro canal aprovado.';
comment on column public.orders.delivery_method is
  'Forma de recebimento: delivery, retirada ou consumo no local.';
comment on column public.orders.currency_code is
  'Código ISO 4217 da moeda utilizada no pedido.';
comment on column public.orders.subtotal is
  'Subtotal dos itens, calculado e validado pelo backend.';
comment on column public.orders.delivery_fee is
  'Taxa de entrega calculada pelo backend.';
comment on column public.orders.total is
  'Total final calculado pelo backend; não deve ser aceito diretamente de uma resposta da IA.';
comment on column public.orders.customer_notes is
  'Observações do cliente relacionadas ao pedido.';
comment on column public.orders.created_by is
  'Usuário autenticado que criou o pedido, quando aplicável.';
comment on column public.orders.created_at is
  'Data e hora de criação do pedido.';
comment on column public.orders.updated_at is
  'Data e hora da última alteração do pedido.';

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null
    references public.profiles (id) on delete cascade,
  order_id uuid not null,
  product_id uuid,
  product_variant_id uuid,
  product_name_snapshot text not null
    check (length(btrim(product_name_snapshot)) > 0),
  sku_snapshot text,
  unit_snapshot text not null
    check (length(btrim(unit_snapshot)) > 0),
  quantity numeric(12, 3) not null
    check (quantity > 0),
  unit_price numeric(12, 2) not null
    check (unit_price >= 0),
  line_total numeric(12, 2) not null
    check (line_total >= 0),
  item_notes text,
  created_at timestamptz not null default now(),
  constraint order_items_order_same_admin_fk
    foreign key (admin_id, order_id)
    references public.orders (admin_id, id)
    on delete cascade,
  constraint order_items_product_same_admin_fk
    foreign key (admin_id, product_id)
    references public.products (admin_id, id)
    on delete restrict,
  constraint order_items_variant_same_product_fk
    foreign key (admin_id, product_id, product_variant_id)
    references public.product_variants (admin_id, product_id, id)
    on delete restrict,
  constraint order_items_variant_requires_product_check
    check (product_variant_id is null or product_id is not null)
);

comment on table public.order_items is
  'Itens do pedido com snapshots de nome, unidade e preço para preservar o histórico do que foi vendido.';
comment on column public.order_items.id is
  'Identificador interno do item do pedido.';
comment on column public.order_items.admin_id is
  'ID do administrador raiz proprietário do item.';
comment on column public.order_items.order_id is
  'Pedido a que o item pertence.';
comment on column public.order_items.product_id is
  'Produto de catálogo associado, se o item veio do catálogo.';
comment on column public.order_items.product_variant_id is
  'Variação de catálogo associada, se aplicável.';
comment on column public.order_items.product_name_snapshot is
  'Nome preservado no momento da compra, mesmo se o cadastro mudar depois.';
comment on column public.order_items.sku_snapshot is
  'SKU preservado no momento da compra, se disponível.';
comment on column public.order_items.unit_snapshot is
  'Unidade de medida preservada no momento da compra.';
comment on column public.order_items.quantity is
  'Quantidade solicitada, maior que zero.';
comment on column public.order_items.unit_price is
  'Preço unitário confirmado no momento da compra.';
comment on column public.order_items.line_total is
  'Total da linha calculado pelo backend.';
comment on column public.order_items.item_notes is
  'Observações específicas deste item.';
comment on column public.order_items.created_at is
  'Data e hora de criação do item.';

-- ============================================================================
-- 14. ÍNDICES PARA CONSULTAS FREQUENTES - COMPLEMENTAR
-- Inclui filtros por tenant/estado, telefone, nome, categoria e busca textual.
-- ============================================================================

create unique index if not exists product_categories_admin_name_uidx
  on public.product_categories (admin_id, lower(name));

create index if not exists product_categories_admin_active_idx
  on public.product_categories (admin_id, is_active);

create unique index if not exists products_admin_sku_uidx
  on public.products (admin_id, lower(sku))
  where sku is not null and length(btrim(sku)) > 0;

create index if not exists products_admin_status_category_idx
  on public.products (admin_id, status, category_id);

create index if not exists products_admin_name_prefix_idx
  on public.products (admin_id, lower(name) text_pattern_ops);

create index if not exists products_search_gin_idx
  on public.products
  using gin (
    to_tsvector(
      'simple',
      coalesce(name, '') || ' ' || coalesce(description, '')
    )
  );

create unique index if not exists product_variants_admin_sku_uidx
  on public.product_variants (admin_id, lower(sku))
  where sku is not null and length(btrim(sku)) > 0;

create unique index if not exists product_variants_name_uidx
  on public.product_variants (admin_id, product_id, lower(name));

create index if not exists product_variants_admin_product_status_idx
  on public.product_variants (admin_id, product_id, status);

create index if not exists customers_admin_last_seen_idx
  on public.customers (admin_id, last_seen_at desc);

create index if not exists customers_admin_name_prefix_idx
  on public.customers (admin_id, lower(name) text_pattern_ops)
  where name is not null;

create index if not exists customer_addresses_admin_customer_idx
  on public.customer_addresses (admin_id, customer_id);

create unique index if not exists customer_addresses_one_default_uidx
  on public.customer_addresses (admin_id, customer_id)
  where is_default;

create index if not exists agent_business_hours_admin_weekday_idx
  on public.agent_business_hours (admin_id, weekday, opens_at)
  where is_enabled;

create index if not exists agent_business_exceptions_admin_date_idx
  on public.agent_business_hour_exceptions (admin_id, exception_date);

create unique index if not exists agent_prompts_general_scope_uidx
  on public.agent_prompt_templates (admin_id, scope)
  where category_id is null and product_id is null;

create unique index if not exists agent_prompts_category_scope_uidx
  on public.agent_prompt_templates (admin_id, scope, category_id)
  where category_id is not null;

create unique index if not exists agent_prompts_product_scope_uidx
  on public.agent_prompt_templates (admin_id, scope, product_id)
  where product_id is not null;

create index if not exists orders_admin_created_idx
  on public.orders (admin_id, created_at desc);

create index if not exists orders_admin_status_created_idx
  on public.orders (admin_id, status, created_at desc);

create index if not exists orders_admin_customer_created_idx
  on public.orders (admin_id, customer_id, created_at desc);

create index if not exists order_items_admin_order_idx
  on public.order_items (admin_id, order_id);

create index if not exists order_items_admin_product_idx
  on public.order_items (admin_id, product_id)
  where product_id is not null;

-- ============================================================================
-- 15. UPDATED_AT - COMPLEMENTAR
-- Reutiliza a função documentada public.set_profiles_updated_at() do script
-- base. Não cria nem substitui objetos do supabase.sql.
-- ============================================================================

drop trigger if exists set_company_profiles_updated_at on public.company_profiles;
create trigger set_company_profiles_updated_at
  before update on public.company_profiles
  for each row execute function public.set_profiles_updated_at();

drop trigger if exists set_product_categories_updated_at on public.product_categories;
create trigger set_product_categories_updated_at
  before update on public.product_categories
  for each row execute function public.set_profiles_updated_at();

drop trigger if exists set_products_updated_at on public.products;
create trigger set_products_updated_at
  before update on public.products
  for each row execute function public.set_profiles_updated_at();

drop trigger if exists set_product_variants_updated_at on public.product_variants;
create trigger set_product_variants_updated_at
  before update on public.product_variants
  for each row execute function public.set_profiles_updated_at();

drop trigger if exists set_customers_updated_at on public.customers;
create trigger set_customers_updated_at
  before update on public.customers
  for each row execute function public.set_profiles_updated_at();

drop trigger if exists set_customer_addresses_updated_at on public.customer_addresses;
create trigger set_customer_addresses_updated_at
  before update on public.customer_addresses
  for each row execute function public.set_profiles_updated_at();

drop trigger if exists set_agent_settings_updated_at on public.agent_settings;
create trigger set_agent_settings_updated_at
  before update on public.agent_settings
  for each row execute function public.set_profiles_updated_at();

drop trigger if exists set_agent_business_hours_updated_at on public.agent_business_hours;
create trigger set_agent_business_hours_updated_at
  before update on public.agent_business_hours
  for each row execute function public.set_profiles_updated_at();

drop trigger if exists set_agent_business_hour_exceptions_updated_at
  on public.agent_business_hour_exceptions;
create trigger set_agent_business_hour_exceptions_updated_at
  before update on public.agent_business_hour_exceptions
  for each row execute function public.set_profiles_updated_at();

drop trigger if exists set_agent_prompt_templates_updated_at
  on public.agent_prompt_templates;
create trigger set_agent_prompt_templates_updated_at
  before update on public.agent_prompt_templates
  for each row execute function public.set_profiles_updated_at();

drop trigger if exists set_orders_updated_at on public.orders;
create trigger set_orders_updated_at
  before update on public.orders
  for each row execute function public.set_profiles_updated_at();

comment on trigger set_company_profiles_updated_at on public.company_profiles is
  'Atualiza updated_at do perfil da empresa usando a função do script base.';
comment on trigger set_product_categories_updated_at on public.product_categories is
  'Atualiza updated_at da categoria usando a função do script base.';
comment on trigger set_products_updated_at on public.products is
  'Atualiza updated_at do produto usando a função do script base.';
comment on trigger set_product_variants_updated_at on public.product_variants is
  'Atualiza updated_at da variação usando a função do script base.';
comment on trigger set_customers_updated_at on public.customers is
  'Atualiza updated_at do cliente usando a função do script base.';
comment on trigger set_customer_addresses_updated_at on public.customer_addresses is
  'Atualiza updated_at do endereço usando a função do script base.';
comment on trigger set_agent_settings_updated_at on public.agent_settings is
  'Atualiza updated_at das configurações do agente usando a função do script base.';
comment on trigger set_agent_business_hours_updated_at on public.agent_business_hours is
  'Atualiza updated_at da janela de atendimento usando a função do script base.';
comment on trigger set_agent_business_hour_exceptions_updated_at
  on public.agent_business_hour_exceptions is
  'Atualiza updated_at da exceção de calendário usando a função do script base.';
comment on trigger set_agent_prompt_templates_updated_at
  on public.agent_prompt_templates is
  'Atualiza updated_at da instrução usando a função do script base.';
comment on trigger set_orders_updated_at on public.orders is
  'Atualiza updated_at do pedido usando a função do script base.';

-- ============================================================================
-- 16. RLS E PERMISSÕES - COMPLEMENTAR
-- Dados privados não ficam acessíveis a anon. Escritas autenticadas são
-- restritas ao admin raiz; o backend confiável pode usar service_role.
-- ============================================================================

alter table public.company_profiles enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.customers enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.agent_settings enable row level security;
alter table public.agent_business_hours enable row level security;
alter table public.agent_business_hour_exceptions enable row level security;
alter table public.agent_prompt_templates enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Company profiles: leitura restrita ao admin raiz; dados institucionais não
-- são expostos diretamente ao papel anon. O backend filtra o que pode informar.
drop policy if exists company_profiles_admin_manage on public.company_profiles;
create policy company_profiles_admin_manage
  on public.company_profiles
  for all to authenticated
  using (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  )
  with check (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  );
comment on policy company_profiles_admin_manage on public.company_profiles is
  'Permite ao administrador raiz ler e alterar somente o perfil da própria empresa.';

-- Catálogo: membros autenticados do tenant podem consultar; somente admin
-- raiz pode criar, alterar ou remover registros.
drop policy if exists product_categories_workspace_read on public.product_categories;
create policy product_categories_workspace_read
  on public.product_categories
  for select to authenticated
  using (admin_id = (select public.agent_current_admin_id()));
comment on policy product_categories_workspace_read on public.product_categories is
  'Permite leitura de categorias somente a usuários do tenant correspondente.';

drop policy if exists product_categories_admin_manage on public.product_categories;
create policy product_categories_admin_manage
  on public.product_categories
  for all to authenticated
  using (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  )
  with check (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  );
comment on policy product_categories_admin_manage on public.product_categories is
  'Permite ao administrador raiz gerenciar categorias somente do próprio tenant.';

drop policy if exists products_workspace_read on public.products;
create policy products_workspace_read
  on public.products
  for select to authenticated
  using (admin_id = (select public.agent_current_admin_id()));
comment on policy products_workspace_read on public.products is
  'Permite leitura do catálogo somente a usuários do tenant correspondente.';

drop policy if exists products_admin_manage on public.products;
create policy products_admin_manage
  on public.products
  for all to authenticated
  using (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  )
  with check (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  );
comment on policy products_admin_manage on public.products is
  'Permite ao administrador raiz gerenciar produtos somente do próprio tenant.';

drop policy if exists product_variants_workspace_read on public.product_variants;
create policy product_variants_workspace_read
  on public.product_variants
  for select to authenticated
  using (admin_id = (select public.agent_current_admin_id()));
comment on policy product_variants_workspace_read on public.product_variants is
  'Permite leitura de variações somente a usuários do tenant correspondente.';

drop policy if exists product_variants_admin_manage on public.product_variants;
create policy product_variants_admin_manage
  on public.product_variants
  for all to authenticated
  using (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  )
  with check (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  );
comment on policy product_variants_admin_manage on public.product_variants is
  'Permite ao administrador raiz gerenciar variações somente do próprio tenant.';

-- Clientes, endereços, pedidos e instruções contêm dados privados e ficam
-- disponíveis somente ao administrador raiz e ao backend service_role.
drop policy if exists customers_admin_manage on public.customers;
create policy customers_admin_manage
  on public.customers
  for all to authenticated
  using (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  )
  with check (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  );
comment on policy customers_admin_manage on public.customers is
  'Permite ao administrador raiz acessar e gerenciar clientes do próprio tenant.';

drop policy if exists customer_addresses_admin_manage on public.customer_addresses;
create policy customer_addresses_admin_manage
  on public.customer_addresses
  for all to authenticated
  using (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  )
  with check (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  );
comment on policy customer_addresses_admin_manage on public.customer_addresses is
  'Permite ao administrador raiz acessar e gerenciar endereços do próprio tenant.';

drop policy if exists agent_settings_admin_manage on public.agent_settings;
create policy agent_settings_admin_manage
  on public.agent_settings
  for all to authenticated
  using (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  )
  with check (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  );
comment on policy agent_settings_admin_manage on public.agent_settings is
  'Permite ao administrador raiz configurar o agente somente para o próprio tenant.';

drop policy if exists agent_business_hours_admin_manage on public.agent_business_hours;
create policy agent_business_hours_admin_manage
  on public.agent_business_hours
  for all to authenticated
  using (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  )
  with check (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  );
comment on policy agent_business_hours_admin_manage on public.agent_business_hours is
  'Permite ao administrador raiz configurar horários somente para o próprio tenant.';

drop policy if exists agent_business_exceptions_admin_manage
  on public.agent_business_hour_exceptions;
create policy agent_business_exceptions_admin_manage
  on public.agent_business_hour_exceptions
  for all to authenticated
  using (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  )
  with check (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  );
comment on policy agent_business_exceptions_admin_manage
  on public.agent_business_hour_exceptions is
  'Permite ao administrador raiz gerenciar exceções de horário do próprio tenant.';

drop policy if exists agent_prompts_admin_manage on public.agent_prompt_templates;
create policy agent_prompts_admin_manage
  on public.agent_prompt_templates
  for all to authenticated
  using (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  )
  with check (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  );
comment on policy agent_prompts_admin_manage on public.agent_prompt_templates is
  'Permite ao administrador raiz consultar e editar prompts do próprio tenant.';

drop policy if exists orders_admin_manage on public.orders;
create policy orders_admin_manage
  on public.orders
  for all to authenticated
  using (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  )
  with check (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  );
comment on policy orders_admin_manage on public.orders is
  'Permite ao administrador raiz consultar e gerenciar pedidos do próprio tenant.';

drop policy if exists order_items_admin_manage on public.order_items;
create policy order_items_admin_manage
  on public.order_items
  for all to authenticated
  using (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  )
  with check (
    admin_id = (select public.agent_current_admin_id())
    and (select public.agent_is_workspace_admin())
  );
comment on policy order_items_admin_manage on public.order_items is
  'Permite ao administrador raiz consultar e gerenciar itens de pedidos do próprio tenant.';

revoke all on table
  public.company_profiles,
  public.product_categories,
  public.products,
  public.product_variants,
  public.customers,
  public.customer_addresses,
  public.agent_settings,
  public.agent_business_hours,
  public.agent_business_hour_exceptions,
  public.agent_prompt_templates,
  public.orders,
  public.order_items
from anon, authenticated;

grant select, insert, update, delete on table
  public.company_profiles,
  public.product_categories,
  public.products,
  public.product_variants,
  public.customers,
  public.customer_addresses,
  public.agent_settings,
  public.agent_business_hours,
  public.agent_business_hour_exceptions,
  public.agent_prompt_templates,
  public.orders,
  public.order_items
to authenticated;

grant all on table
  public.company_profiles,
  public.product_categories,
  public.products,
  public.product_variants,
  public.customers,
  public.customer_addresses,
  public.agent_settings,
  public.agent_business_hours,
  public.agent_business_hour_exceptions,
  public.agent_prompt_templates,
  public.orders,
  public.order_items
to service_role;

-- ============================================================================
-- 17. BUCKETS DE IMAGEM - COMPLEMENTAR
-- Imagens de catálogo/empresa são públicas para exibição. Fotos de clientes
-- ficam em bucket privado. O reset de tabelas não apaga arquivos armazenados.
-- ============================================================================

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'trin-agent-catalog',
  'trin-agent-catalog',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'trin-agent-customer-avatars',
  'trin-agent-customer-avatars',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists trin_agent_catalog_public_read on storage.objects;
create policy trin_agent_catalog_public_read
  on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'trin-agent-catalog');
comment on policy trin_agent_catalog_public_read on storage.objects is
  'Permite leitura pública somente dos arquivos armazenados no bucket de imagens públicas de empresa e catálogo.';

drop policy if exists trin_agent_catalog_admin_insert on storage.objects;
create policy trin_agent_catalog_admin_insert
  on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'trin-agent-catalog'
    and (storage.foldername(name))[1] = (select public.agent_current_admin_id())::text
    and (select public.agent_is_workspace_admin())
  );
comment on policy trin_agent_catalog_admin_insert on storage.objects is
  'Permite ao admin enviar imagens de catálogo somente para a pasta identificada pelo próprio admin_id.';

drop policy if exists trin_agent_catalog_admin_update on storage.objects;
create policy trin_agent_catalog_admin_update
  on storage.objects
  for update to authenticated
  using (
    bucket_id = 'trin-agent-catalog'
    and (storage.foldername(name))[1] = (select public.agent_current_admin_id())::text
    and (select public.agent_is_workspace_admin())
  )
  with check (
    bucket_id = 'trin-agent-catalog'
    and (storage.foldername(name))[1] = (select public.agent_current_admin_id())::text
    and (select public.agent_is_workspace_admin())
  );
comment on policy trin_agent_catalog_admin_update on storage.objects is
  'Permite ao admin alterar somente imagens de catálogo dentro da própria pasta de tenant.';

drop policy if exists trin_agent_catalog_admin_delete on storage.objects;
create policy trin_agent_catalog_admin_delete
  on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'trin-agent-catalog'
    and (storage.foldername(name))[1] = (select public.agent_current_admin_id())::text
    and (select public.agent_is_workspace_admin())
  );
comment on policy trin_agent_catalog_admin_delete on storage.objects is
  'Permite ao admin remover somente imagens de catálogo dentro da própria pasta de tenant.';

drop policy if exists trin_agent_customer_avatars_admin_read on storage.objects;
create policy trin_agent_customer_avatars_admin_read
  on storage.objects
  for select to authenticated
  using (
    bucket_id = 'trin-agent-customer-avatars'
    and (storage.foldername(name))[1] = (select public.agent_current_admin_id())::text
    and (select public.agent_is_workspace_admin())
  );
comment on policy trin_agent_customer_avatars_admin_read on storage.objects is
  'Permite ao admin ler avatares de clientes somente do próprio tenant.';

drop policy if exists trin_agent_customer_avatars_admin_insert on storage.objects;
create policy trin_agent_customer_avatars_admin_insert
  on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'trin-agent-customer-avatars'
    and (storage.foldername(name))[1] = (select public.agent_current_admin_id())::text
    and (select public.agent_is_workspace_admin())
  );
comment on policy trin_agent_customer_avatars_admin_insert on storage.objects is
  'Permite ao admin enviar avatares privados somente para a pasta do próprio tenant.';

drop policy if exists trin_agent_customer_avatars_admin_update on storage.objects;
create policy trin_agent_customer_avatars_admin_update
  on storage.objects
  for update to authenticated
  using (
    bucket_id = 'trin-agent-customer-avatars'
    and (storage.foldername(name))[1] = (select public.agent_current_admin_id())::text
    and (select public.agent_is_workspace_admin())
  )
  with check (
    bucket_id = 'trin-agent-customer-avatars'
    and (storage.foldername(name))[1] = (select public.agent_current_admin_id())::text
    and (select public.agent_is_workspace_admin())
  );
comment on policy trin_agent_customer_avatars_admin_update on storage.objects is
  'Permite ao admin alterar avatares privados somente dentro da própria pasta de tenant.';

drop policy if exists trin_agent_customer_avatars_admin_delete on storage.objects;
create policy trin_agent_customer_avatars_admin_delete
  on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'trin-agent-customer-avatars'
    and (storage.foldername(name))[1] = (select public.agent_current_admin_id())::text
    and (select public.agent_is_workspace_admin())
  );
comment on policy trin_agent_customer_avatars_admin_delete on storage.objects is
  'Permite ao admin remover avatares privados somente dentro da própria pasta de tenant.';

-- ============================================================================
-- FIM: Execute em ambiente de teste antes de aplicar em produção.
-- ============================================================================