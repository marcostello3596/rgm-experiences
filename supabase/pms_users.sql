-- Cuentas de socios del PMS de RGM (dueños de departamentos que sólo ven los suyos).
-- El administrador entra con el PIN; los socios se registran con correo y contraseña y quedan pendientes
-- hasta que el administrador los habilita y les asigna departamentos (ids de propiedad de Beds24).
-- Sólo la usa el servidor con la clave de servicio: RLS activado y sin políticas = nadie más puede leerla.
create table if not exists public.pms_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) <= 254),
  name text not null default '' check (length(name) <= 80),
  -- scrypt$N$r$p$sal$hash (nunca la contraseña).
  password_hash text not null,
  role text not null default 'partner' check (role in ('partner')),
  status text not null default 'pending' check (status in ('pending', 'active', 'disabled')),
  -- Ids de propiedad de Beds24 que puede ver.
  property_ids text[] not null default '{}',
  -- Se incrementa al cambiar la contraseña o deshabilitar la cuenta: invalida las sesiones abiertas.
  session_version integer not null default 1,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  last_login_at timestamptz
);
alter table public.pms_users enable row level security;
revoke all on public.pms_users from anon, authenticated;
