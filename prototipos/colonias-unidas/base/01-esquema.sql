-- Velitas de Colonias Unidas: base compartida (Supabase).
-- Se pega entero en el SQL Editor de un proyecto NUEVO. Se puede correr más de una vez.
--
-- Idea de seguridad: las tablas viven en el esquema privado "velitas", que la API no
-- publica. Desde la página solo se puede llamar a las funciones de abajo, y cada una
-- devuelve lo mínimo. El contacto nunca sale salvo para quien modera.

create schema if not exists velitas;
revoke all on schema velitas from public, anon, authenticated;

create table if not exists velitas.casas (id text primary key);

create table if not exists velitas.registros (
  id          uuid primary key default gen_random_uuid(),
  casa        text not null references velitas.casas(id),
  familia     text not null check (char_length(familia) between 1 and 40),
  deseo       text not null default '' check (char_length(deseo) <= 90),
  contacto    text check (char_length(contacto) <= 80),
  estado      text not null default 'pendiente' check (estado in ('pendiente','aprobado','rechazado')),
  llave       bytea not null,                       -- sha256 de la llave que queda en el celular del vecino
  acepto_en   timestamptz not null default now(),
  revisado_en timestamptz,
  revisado_por uuid
);
create unique index if not exists una_familia_por_casa on velitas.registros (casa) where estado = 'aprobado';
create index if not exists por_estado on velitas.registros (estado, acepto_en);

create table if not exists velitas.moderadores (usuario uuid primary key, nombre text not null);
create table if not exists velitas.intentos (origen bytea not null, cuando timestamptz not null default now());
create index if not exists por_origen on velitas.intentos (origen, cuando);
create table if not exists velitas.mapa (uno boolean primary key default true check (uno), version bigint not null default 1);
insert into velitas.mapa default values on conflict do nothing;

alter table velitas.casas enable row level security;
alter table velitas.registros enable row level security;
alter table velitas.moderadores enable row level security;
alter table velitas.intentos enable row level security;
alter table velitas.mapa enable row level security;

-- La versión sube solo cuando cambia algo que se ve en el mapa.
create or replace function velitas.subir_version() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (tg_op <> 'INSERT' and old.estado = 'aprobado') or (tg_op <> 'DELETE' and new.estado = 'aprobado') then
    update velitas.mapa set version = version + 1 where uno;
  end if;
  return null;
end $$;
drop trigger if exists cambia_mapa on velitas.registros;
create trigger cambia_mapa after insert or update or delete on velitas.registros for each row execute function velitas.subir_version();

create or replace function velitas.limpiar(t text) returns text language sql immutable set search_path = '' as
$$ select btrim(regexp_replace(regexp_replace(coalesce(t, ''), '[[:cntrl:]<>]', ' ', 'g'), '\s+', ' ', 'g')) $$;

create or replace function velitas.exigir_moderador() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from velitas.moderadores where usuario = (select auth.uid())) then
    raise exception 'Esta cuenta no puede aprobar casas.' using errcode = '42501';
  end if;
end $$;

------------------------------------------------------------------ para cualquiera
create or replace function public.version_mapa() returns bigint language sql stable security definer set search_path = '' as
$$ select version from velitas.mapa $$;

create or replace function public.velitas_mapa() returns jsonb language sql stable security definer set search_path = '' as
$$ select jsonb_build_object('version', (select version from velitas.mapa),
     'velitas', coalesce((select jsonb_agg(jsonb_build_array(casa, familia, deseo) order by revisado_en) from velitas.registros where estado = 'aprobado'), '[]'::jsonb)) $$;

create or replace function public.registrar_casa(p_casa text, p_familia text, p_deseo text, p_contacto text, p_acepto boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  cab jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  org bytea := sha256(convert_to('velitas:' || coalesce(cab->>'cf-connecting-ip', split_part(cab->>'x-forwarded-for', ',', 1), 'sin-origen'), 'UTF8'));
  llave text := gen_random_uuid()::text || gen_random_uuid()::text;
  f text := velitas.limpiar(p_familia); nuevo uuid;
begin
  if p_acepto is not true then raise exception 'Falta aceptar que el apellido se vea en el mapa.' using errcode = 'P0001'; end if;
  if f = '' or char_length(f) > 40 then raise exception 'Escribí un apellido de hasta 40 letras.' using errcode = 'P0001'; end if;
  if char_length(velitas.limpiar(p_deseo)) > 90 then raise exception 'El deseo puede tener hasta 90 letras.' using errcode = 'P0001'; end if;
  if char_length(velitas.limpiar(p_contacto)) > 80 then raise exception 'El contacto puede tener hasta 80 letras.' using errcode = 'P0001'; end if;
  if p_casa is null or not exists (select 1 from velitas.casas where id = p_casa) then raise exception 'No encontramos esa casa.' using errcode = 'P0001'; end if;
  perform 1 from velitas.casas where id = p_casa for update;      -- de a uno por casa
  if exists (select 1 from velitas.registros where casa = p_casa and estado = 'aprobado') then raise exception 'Esa casa ya tiene familia. Si es un error, avisale a quien organiza.' using errcode = 'P0001'; end if;
  if (select count(*) from velitas.registros where casa = p_casa and estado = 'pendiente') >= 3 then raise exception 'Esa casa ya tiene varios pedidos esperando aprobación.' using errcode = 'P0001'; end if;
  -- Límite por conexión. Es amplio porque en el pueblo muchos celulares comparten la misma.
  delete from velitas.intentos where cuando < now() - interval '1 hour';
  perform pg_advisory_xact_lock(hashtext(encode(org, 'hex')));
  if (select count(*) from velitas.intentos where origen = org) >= 30 then raise exception 'Hubo muchos pedidos desde esta conexión. Probá de nuevo en una hora.' using errcode = 'P0001'; end if;
  insert into velitas.intentos (origen) values (org);
  insert into velitas.registros (casa, familia, deseo, contacto, llave)
    values (p_casa, f, velitas.limpiar(p_deseo), nullif(velitas.limpiar(p_contacto), ''), sha256(convert_to(llave, 'UTF8'))) returning id into nuevo;
  return jsonb_build_object('id', nuevo, 'llave', llave, 'estado', 'pendiente');
end $$;

-- El vecino consulta o borra lo suyo con la llave guardada en su celular.
create or replace function public.mi_casa(p_id uuid, p_llave text) returns text language sql stable security definer set search_path = '' as
$$ select estado from velitas.registros where id = p_id and llave = sha256(convert_to(p_llave, 'UTF8')) $$;

create or replace function public.borrar_mi_casa(p_id uuid, p_llave text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from velitas.registros where id = p_id and llave = sha256(convert_to(p_llave, 'UTF8'));
  return found;
end $$;

------------------------------------------------------------------ solo para quien modera
create or replace function public.casas_para_revisar() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform velitas.exigir_moderador();
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'casa', casa, 'familia', familia, 'deseo', deseo, 'contacto', contacto, 'estado', estado, 'fecha', acepto_en) order by acepto_en)
    from velitas.registros where estado in ('pendiente', 'aprobado')), '[]'::jsonb);
end $$;

create or replace function public.revisar_casa(p_id uuid, p_decision text) returns text language plpgsql security definer set search_path = '' as $$
declare r velitas.registros;
begin
  perform velitas.exigir_moderador();
  if p_decision is null or p_decision not in ('aprobar', 'rechazar', 'borrar') then raise exception 'Decisión desconocida.' using errcode = 'P0001'; end if;
  select * into r from velitas.registros where id = p_id for update;
  if not found then raise exception 'Ese pedido ya no existe.' using errcode = 'P0001'; end if;
  if p_decision = 'borrar' then delete from velitas.registros where id = p_id; return 'borrado'; end if;
  -- El contacto era solo para confirmar: se borra apenas hay una decisión.
  update velitas.registros set estado = case p_decision when 'aprobar' then 'aprobado' else 'rechazado' end, contacto = null, revisado_en = now(), revisado_por = (select auth.uid()) where id = p_id;
  return case p_decision when 'aprobar' then 'aprobado' else 'rechazado' end;
exception when unique_violation then raise exception 'Esa casa ya tiene una familia aprobada. Borrá la otra primero.' using errcode = 'P0001';
end $$;

------------------------------------------------------------------ permisos
revoke all on all tables in schema velitas from public, anon, authenticated;
revoke all on all functions in schema velitas from public, anon, authenticated;
revoke all on function public.version_mapa(), public.velitas_mapa(), public.registrar_casa(text, text, text, text, boolean), public.mi_casa(uuid, text), public.borrar_mi_casa(uuid, text), public.casas_para_revisar(), public.revisar_casa(uuid, text) from public, anon, authenticated;
grant execute on function public.version_mapa(), public.velitas_mapa(), public.registrar_casa(text, text, text, text, boolean), public.mi_casa(uuid, text), public.borrar_mi_casa(uuid, text) to anon, authenticated;
grant execute on function public.casas_para_revisar(), public.revisar_casa(uuid, text) to authenticated;
