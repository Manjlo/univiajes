-- ════════════════════════════════════════════════════════════════════
-- UniViajes · Esquema de base de datos para Supabase (PostgreSQL)
-- Ejecuta este archivo completo en Supabase → SQL Editor → New query.
-- Luego ejecuta seed.sql para cargar los conductores de demostración.
-- ════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ─────────────── Estudiantes (pasajeros y conductores) ───────────────
create table if not exists public.estudiantes (
  id                 uuid primary key default gen_random_uuid(),
  nombre             text not null check (char_length(nombre) between 3 and 120),
  codigo             text check (codigo ~ '^[0-9]{9}$'),
  correo             text unique check (correo ~* '^[^@\s]+@correounivalle\.edu\.co$'),
  programa           text not null,
  semestre           smallint not null check (semestre between 1 and 12),
  residencia         text not null default 'Palmira',
  barrio             text,
  telefono           text,
  rating             numeric(2,1) not null default 5.0 check (rating between 0 and 5),
  viajes_realizados  integer not null default 0,
  color              text not null default '#C8102E',
  bio                text,
  carnet_verificado  boolean not null default false,
  es_demo            boolean not null default false,
  created_at         timestamptz not null default now()
);

-- ─────────────── Viajes publicados ───────────────
-- Un viaje es recurrente (dias: 1 = lunes … 6 = sábado) o de una fecha puntual (fecha).
create table if not exists public.viajes (
  id               uuid primary key default gen_random_uuid(),
  conductor_id     uuid not null references public.estudiantes(id) on delete cascade,
  origen           text not null default 'Palmira',
  destino          text not null default 'Univalle — Sede Meléndez',
  fecha            date,
  dias             smallint[],
  hora             time not null,
  punto            text not null,
  punto_detalle    text,
  vehiculo_marca   text not null,
  vehiculo_modelo  text not null,
  vehiculo_color   text,
  vehiculo_placa   text,
  puestos_total    smallint not null check (puestos_total between 1 and 4),
  puestos          smallint not null,
  aporte           integer not null check (aporte between 0 and 50000),
  comentarios      text,
  created_at       timestamptz not null default now(),
  constraint viajes_fecha_o_dias check (fecha is not null or dias is not null),
  constraint viajes_puestos check (puestos between 0 and puestos_total)
);
create index if not exists viajes_conductor_idx on public.viajes (conductor_id);
create index if not exists viajes_fecha_idx on public.viajes (fecha);

-- ─────────────── Solicitudes de puesto ───────────────
create table if not exists public.solicitudes (
  id           uuid primary key default gen_random_uuid(),
  viaje_id     uuid not null references public.viajes(id) on delete cascade,
  pasajero_id  uuid not null references public.estudiantes(id) on delete cascade,
  fecha        date not null,
  puestos      smallint not null check (puestos between 1 and 4),
  mensaje      text check (char_length(mensaje) <= 500),
  estado       text not null default 'pendiente' check (estado in ('pendiente', 'aceptada', 'rechazada')),
  created_at   timestamptz not null default now(),
  constraint solicitudes_unica unique (viaje_id, pasajero_id, fecha)
);
create index if not exists solicitudes_viaje_fecha_idx on public.solicitudes (viaje_id, fecha);
create index if not exists solicitudes_pasajero_idx on public.solicitudes (pasajero_id);

-- ─────────────── Regla: no vender más puestos de los que hay ───────────────
create or replace function public.validar_cupos()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  ofrecidos smallint;
  usados    integer;
begin
  select puestos into ofrecidos from public.viajes where id = new.viaje_id for update;
  select coalesce(sum(puestos), 0) into usados
    from public.solicitudes
   where viaje_id = new.viaje_id and fecha = new.fecha and estado <> 'rechazada'
     and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);
  if usados + new.puestos > ofrecidos then
    raise exception 'CUPOS_INSUFICIENTES';
  end if;
  return new;
end;
$$;

drop trigger if exists solicitudes_validar_cupos on public.solicitudes;
create trigger solicitudes_validar_cupos
  before insert or update of puestos, estado on public.solicitudes
  for each row execute function public.validar_cupos();

-- ─────────────── Seguridad (Row Level Security) ───────────────
-- MODO DEMOSTRACIÓN: la app no usa autenticación real, así que la clave pública (anon)
-- puede leer y escribir. Sirve para el prototipo académico, NO para producción:
-- cualquiera con la URL podría ver correos y teléfonos o modificar datos.
-- Para producción: activar Supabase Auth y cambiar estas políticas por auth.uid().
alter table public.estudiantes enable row level security;
alter table public.viajes      enable row level security;
alter table public.solicitudes enable row level security;

drop policy if exists "demo_leer_estudiantes" on public.estudiantes;
drop policy if exists "demo_crear_estudiantes" on public.estudiantes;
drop policy if exists "demo_editar_estudiantes" on public.estudiantes;
create policy "demo_leer_estudiantes"  on public.estudiantes for select to anon, authenticated using (true);
create policy "demo_crear_estudiantes" on public.estudiantes for insert to anon, authenticated with check (es_demo = false);
create policy "demo_editar_estudiantes" on public.estudiantes for update to anon, authenticated using (es_demo = false) with check (es_demo = false);

drop policy if exists "demo_leer_viajes" on public.viajes;
drop policy if exists "demo_crear_viajes" on public.viajes;
drop policy if exists "demo_borrar_viajes" on public.viajes;
create policy "demo_leer_viajes"   on public.viajes for select to anon, authenticated using (true);
create policy "demo_crear_viajes"  on public.viajes for insert to anon, authenticated with check (fecha is not null and fecha >= (now() at time zone 'America/Bogota')::date);
create policy "demo_borrar_viajes" on public.viajes for delete to anon, authenticated
  using (not exists (select 1 from public.estudiantes e where e.id = conductor_id and e.es_demo));

drop policy if exists "demo_leer_solicitudes" on public.solicitudes;
drop policy if exists "demo_crear_solicitudes" on public.solicitudes;
drop policy if exists "demo_editar_solicitudes" on public.solicitudes;
drop policy if exists "demo_borrar_solicitudes" on public.solicitudes;
create policy "demo_leer_solicitudes"   on public.solicitudes for select to anon, authenticated using (true);
create policy "demo_crear_solicitudes"  on public.solicitudes for insert to anon, authenticated with check (estado = 'pendiente');
create policy "demo_editar_solicitudes" on public.solicitudes for update to anon, authenticated using (true) with check (true);
create policy "demo_borrar_solicitudes" on public.solicitudes for delete to anon, authenticated using (true);

-- ─────────────── Tiempo real (la app se actualiza sola en todos los celulares) ───────────────
do $$
begin
  begin alter publication supabase_realtime add table public.estudiantes; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.viajes;      exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.solicitudes; exception when duplicate_object then null; end;
end $$;
