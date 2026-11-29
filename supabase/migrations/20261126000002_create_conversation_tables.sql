-- ============================================================================
-- MIGRATION: Conversation Memory & Human Handoff (Future Persistence)
-- Data: 2026-11-26
-- Descrição: Tabelas para persistência opcional de histórico de conversas
--            e estado de pausa de transferência humana.
--            Inicialmente usa Redis (Upstash) com TTLs definidos.
--            Estas tabelas servem para auditoria/retenção futura se necessário.
-- ============================================================================

-- ============================================================================
-- 01. MEMÓRIA DE CONVERSA (Persistência Opcional)
-- ============================================================================
-- TTL no Redis: 23 horas (conforme plano)
-- Esta tabela é para auditoria/retenção de longo prazo se necessário.
create table if not exists public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  instance_name text not null, -- Nome da instância Evolution (ex: trx_{adminId})
  conversation_id text not null, -- ID da conversa no WhatsApp (telefone E.164 do cliente)
  contact_phone_e164 text not null
    check (contact_phone_e164 ~ '^\+[1-9][0-9]{9,14}$'),
  contact_name text,
  direction text not null
    check (direction in ('inbound', 'outbound')),
  message_type text not null
    check (message_type in ('text', 'image', 'audio', 'video', 'document', 'location', 'contacts', 'sticker', 'reaction', 'system')),
  content text, -- Texto da mensagem ou descrição para mídia
  media_url text, -- URL da mídia no Supabase Storage/Evolution
  evolution_message_id text, -- ID único da mensagem na Evolution (para deduplicação)
  msg_id text, -- ID de idempotência gerado pelo sistema (hash: instance+conversation+evolution_id)
  metadata jsonb not null default '{}'::jsonb, -- Dados extras (ex: reply_to, quoted_msg)
  ai_generated boolean not null default false, -- Se foi resposta da IA
  ai_model text, -- Modelo usado (ex: gemini-1.5-flash)
  ai_prompt_tokens integer,
  ai_completion_tokens integer,
  created_at timestamptz not null default now()
);

comment on table public.conversation_messages is
  'Histórico de mensagens para auditoria/retenção. Fonte primária é Redis (TTL 23h).';
comment on column public.conversation_messages.instance_name is
  'Nome da instância Evolution (determinístico: trx_{adminId}).';
comment on column public.conversation_messages.conversation_id is
  'Identificador da conversa (telefone E.164 do contato).';
comment on column public.conversation_messages.evolution_message_id is
  'ID da mensagem na Evolution API para deduplicação.';
comment on column public.conversation_messages.msg_id is
  'Chave de idempotência: hash(instance+conversation+evolution_message_id).';
comment on column public.conversation_messages.ai_generated is
  'True se a mensagem foi gerada pelo agente IA.';

create index if not exists conversation_messages_admin_id_idx on public.conversation_messages (admin_id);
create index if not exists conversation_messages_instance_idx on public.conversation_messages (instance_name);
create index if not exists conversation_messages_conversation_idx on public.conversation_messages (conversation_id);
create index if not exists conversation_messages_msg_id_idx on public.conversation_messages (msg_id) where msg_id is not null;
create index if not exists conversation_messages_created_at_idx on public.conversation_messages (created_at desc);
create index if not exists conversation_messages_ai_generated_idx on public.conversation_messages (ai_generated);

alter table public.conversation_messages enable row level security;

drop policy if exists "Workspace members can read conversation messages" on public.conversation_messages;
create policy "Workspace members can read conversation messages"
  on public.conversation_messages
  for select
  to authenticated
  using (
    admin_id = coalesce(
      (select profile.admin_id from public.profiles as profile where profile.id = (select auth.uid())),
      (select auth.uid())
    )
  );

drop policy if exists "Service role can insert conversation messages" on public.conversation_messages;
create policy "Service role can insert conversation messages"
  on public.conversation_messages
  for insert
  to service_role
  with check (true);

revoke all on table public.conversation_messages from anon, authenticated;
grant select on table public.conversation_messages to authenticated;
grant insert, select on table public.conversation_messages to service_role;

-- ============================================================================
-- 02. ESTADO DE PAUSA / TRANSFERÊNCIA HUMANA (Persistência Opcional)
-- ============================================================================
-- TTL no Redis: 1 hora (conforme plano)
-- Esta tabela registra quando uma conversa foi transferida para humano.
create table if not exists public.conversation_handoffs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete cascade,
  instance_name text not null,
  conversation_id text not null,
  contact_phone_e164 text not null
    check (contact_phone_e164 ~ '^\+[1-9][0-9]{9,14}$'),
  reason text, -- Motivo da transferência (ex: "cliente pediu humano", "IA não soube responder")
  initiated_by text not null default 'ai'
    check (initiated_by in ('ai', 'admin', 'customer')),
  admin_user_id uuid references public.profiles (id) on delete set null, -- Se admin iniciou
  paused_until timestamptz not null, -- Quando a pausa expira (1 hora após criação)
  is_active boolean not null default true,
  resumed_at timestamptz, -- Quando foi retomada (antes do tempo se admin assumiu)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.conversation_handoffs is
  'Registro de transferências para atendimento humano. Pausa respostas automáticas por 1h.';
comment on column public.conversation_handoffs.paused_until is
  'Timestamp até quando as respostas automáticas ficam pausadas (created_at + 1 hora).';
comment on column public.conversation_handoffs.resumed_at is
  'Se preenchido, a pausa foi encerrada antes do tempo (admin assumiu).';

create index if not exists conversation_handoffs_admin_id_idx on public.conversation_handoffs (admin_id);
create index if not exists conversation_handoffs_instance_idx on public.conversation_handoffs (instance_name);
create index if not exists conversation_handoffs_conversation_idx on public.conversation_handoffs (conversation_id);
create index if not exists conversation_handoffs_is_active_idx on public.conversation_handoffs (is_active) where is_active = true;
create index if not exists conversation_handoffs_paused_until_idx on public.conversation_handoffs (paused_until);

alter table public.conversation_handoffs enable row level security;

drop policy if exists "Workspace members can read handoffs" on public.conversation_handoffs;
create policy "Workspace members can read handoffs"
  on public.conversation_handoffs
  for select
  to authenticated
  using (
    admin_id = coalesce(
      (select profile.admin_id from public.profiles as profile where profile.id = (select auth.uid())),
      (select auth.uid())
    )
  );

drop policy if exists "Service role can manage handoffs" on public.conversation_handoffs;
create policy "Service role can manage handoffs"
  on public.conversation_handoffs
  for all
  to service_role
  with check (true);

revoke all on table public.conversation_handoffs from anon, authenticated;
grant select on table public.conversation_handoffs to authenticated;
grant all on table public.conversation_handoffs to service_role;

drop trigger if exists set_conversation_handoffs_updated_at on public.conversation_handoffs;
create trigger set_conversation_handoffs_updated_at
  before update on public.conversation_handoffs
  for each row
  execute function public.set_profiles_updated_at();

-- ============================================================================
-- 03. FUNÇÃO PARA VERIFICAR SE CONVERSA ESTÁ EM PAUSA
-- ============================================================================
create or replace function public.is_conversation_paused(
  p_admin_id uuid,
  p_instance_name text,
  p_conversation_id text
)
returns boolean
language plpgsql
set search_path = ''
as $function$
declare
  v_paused boolean := false;
begin
  select exists (
    select 1 from public.conversation_handoffs
    where admin_id = p_admin_id
      and instance_name = p_instance_name
      and conversation_id = p_conversation_id
      and is_active = true
      and paused_until > now()
  ) into v_paused;
  return v_paused;
end;
$function$;

comment on function public.is_conversation_paused(uuid, text, text) is
  'Verifica se uma conversa está em pausa de transferência humana (ativa e dentro do TTL de 1h).';

revoke all on function public.is_conversation_paused(uuid, text, text) from public, anon, authenticated;
grant execute on function public.is_conversation_paused(uuid, text, text) to service_role, authenticated;

-- ============================================================================
-- 04. FUNÇÃO PARA CRIAR PAUSA DE TRANSFERÊNCIA
-- ============================================================================
create or replace function public.create_handoff_pause(
  p_admin_id uuid,
  p_instance_name text,
  p_conversation_id text,
  p_contact_phone_e164 text,
  p_reason text,
  p_initiated_by text default 'ai',
  p_admin_user_id uuid default null
)
returns uuid
language plpgsql
set search_path = ''
as $function$
declare
  v_handoff_id uuid;
begin
  insert into public.conversation_handoffs (
    admin_id,
    instance_name,
    conversation_id,
    contact_phone_e164,
    reason,
    initiated_by,
    admin_user_id,
    paused_until
  ) values (
    p_admin_id,
    p_instance_name,
    p_conversation_id,
    p_contact_phone_e164,
    p_reason,
    p_initiated_by,
    p_admin_user_id,
    now() + interval '1 hour'
  )
  on conflict do nothing
  returning id into v_handoff_id;

  return v_handoff_id;
end;
$function$;

comment on function public.create_handoff_pause(uuid, text, text, text, text, text, uuid) is
  'Cria registro de pausa de transferência humana (1 hora). Retorna ID do handoff.';

revoke all on function public.create_handoff_pause(uuid, text, text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.create_handoff_pause(uuid, text, text, text, text, text, uuid) to service_role;

-- ============================================================================
-- 05. FUNÇÃO PARA RETOMAR CONVERSA (ADMIN ASSUMIU)
-- ============================================================================
create or replace function public.resume_conversation(
  p_admin_id uuid,
  p_instance_name text,
  p_conversation_id text
)
returns boolean
language plpgsql
set search_path = ''
as $function$
declare
  v_updated integer;
begin
  update public.conversation_handoffs
  set is_active = false,
      resumed_at = now(),
      updated_at = now()
  where admin_id = p_admin_id
    and instance_name = p_instance_name
    and conversation_id = p_conversation_id
    and is_active = true;

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$function$;

comment on function public.resume_conversation(uuid, text, text) is
  'Marca handoff como inativo (admin assumiu a conversa). Retorna true se atualizou.';

revoke all on function public.resume_conversation(uuid, text, text) from public, anon, authenticated;
grant execute on function public.resume_conversation(uuid, text, text) to service_role;

-- ============================================================================
-- FIM DA MIGRATION
-- ============================================================================