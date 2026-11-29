-- ============================================================================
-- MIGRATION: Supabase Storage Buckets & Policies for Product Images
-- Data: 2026-11-26
-- Descrição: Buckets e políticas RLS para armazenamento de imagens de produtos
--            isoladas por tenant (admin_id).
-- ============================================================================

-- ============================================================================
-- 01. BUCKET PARA IMAGENS DE PRODUTOS
-- ============================================================================
-- Nota: Buckets são criados via Dashboard ou CLI. Este SQL configura as políticas.
-- Execute no Supabase Dashboard > Storage > Buckets > Create bucket:
--   Name: product-images
--   Public: false (privado, acesso via signed URLs)
--   File size limit: 5MB
--   Allowed MIME types: image/webp, image/jpeg, image/png, image/gif

-- ============================================================================
-- 02. POLÍTICAS RLS PARA STORAGE.OBJECTS (product-images)
-- ============================================================================
-- As políticas usam o caminho do arquivo para isolar por tenant:
-- products/{admin_id}/{uuid}.webp

-- Política: Usuários autenticados podem ver imagens do próprio tenant
drop policy if exists "Workspace members can read product images" on storage.objects;
create policy "Workspace members can read product images"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'products'
    and (storage.foldername(name))[2] = coalesce(
      (select profile.admin_id::text from public.profiles as profile where profile.id = (select auth.uid())),
      (select auth.uid())::text
    )
  );

-- Política: Admins do workspace podem fazer upload de imagens
drop policy if exists "Workspace admins can upload product images" on storage.objects;
create policy "Workspace admins can upload product images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'products'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );

-- Política: Admins podem atualizar (substituir) imagens do próprio tenant
drop policy if exists "Workspace admins can update product images" on storage.objects;
create policy "Workspace admins can update product images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'products'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  )
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'products'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );

-- Política: Admins podem deletar imagens do próprio tenant
drop policy if exists "Workspace admins can delete product images" on storage.objects;
create policy "Workspace admins can delete product images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'products'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );

-- ============================================================================
-- 03. BUCKET PARA AVATARS DE CLIENTES (OPCIONAL)
-- ============================================================================
-- Execute no Dashboard:
--   Name: customer-avatars
--   Public: false
--   File size limit: 2MB
--   Allowed MIME types: image/webp, image/jpeg, image/png

-- Políticas similares para customer-avatars
drop policy if exists "Workspace members can read customer avatars" on storage.objects;
create policy "Workspace members can read customer avatars"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'customer-avatars'
    and (storage.foldername(name))[1] = 'avatars'
    and (storage.foldername(name))[2] = coalesce(
      (select profile.admin_id::text from public.profiles as profile where profile.id = (select auth.uid())),
      (select auth.uid())::text
    )
  );

drop policy if exists "Workspace admins can manage customer avatars" on storage.objects;
create policy "Workspace admins can manage customer avatars"
  on storage.objects
  for all
  to authenticated
  using (
    bucket_id = 'customer-avatars'
    and (storage.foldername(name))[1] = 'avatars'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  )
  with check (
    bucket_id = 'customer-avatars'
    and (storage.foldername(name))[1] = 'avatars'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and exists (
      select 1 from public.profiles as profile
      where profile.id = (select auth.uid())
        and profile.role = 'admin'
        and coalesce(profile.admin_id, profile.id) = profile.id
    )
  );

-- ============================================================================
-- 04. FUNÇÃO HELPER PARA GERAR CAMINHO DE IMAGEM DE PRODUTO
-- ============================================================================
create or replace function public.generate_product_image_path(
  p_admin_id uuid,
  p_product_id uuid,
  p_extension text default 'webp'
)
returns text
language sql
set search_path = ''
as $function$
  select 'products/' || p_admin_id::text || '/' || p_product_id::text || '.' || p_extension;
$function$;

comment on function public.generate_product_image_path(uuid, uuid, text) is
  'Gera caminho padronizado para imagem de produto no Storage: products/{admin_id}/{product_id}.webp';

revoke all on function public.generate_product_image_path(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.generate_product_image_path(uuid, uuid, text) to service_role, authenticated;

-- ============================================================================
-- 05. FUNÇÃO HELPER PARA GERAR SIGNED URL DE IMAGEM
-- ============================================================================
create or replace function public.get_product_image_signed_url(
  p_admin_id uuid,
  p_product_id uuid,
  p_expires_in_seconds integer default 3600
)
returns text
language plpgsql
set search_path = ''
as $function$
declare
  v_path text;
  v_url text;
begin
  v_path := public.generate_product_image_path(p_admin_id, p_product_id);
  
  select signed_url into v_url
  from storage.create_signed_url('product-images', v_path, p_expires_in_seconds);
  
  return v_url;
end;
$function$;

comment on function public.get_product_image_signed_url(uuid, uuid, integer) is
  'Retorna signed URL temporária para acessar imagem privada do produto.';

revoke all on function public.get_product_image_signed_url(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.get_product_image_signed_url(uuid, uuid, integer) to service_role, authenticated;

-- ============================================================================
-- FIM DA MIGRATION
-- ============================================================================