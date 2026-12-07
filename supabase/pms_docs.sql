-- Base de datos propia del PMS de RGM (lo que Beds24 no guarda).
-- Una tabla de documentos: colección + id + datos en JSON. Sólo la usa el servidor con la clave de servicio:
-- RLS activado y sin políticas = nadie más puede leerla ni escribirla.
create table if not exists public.pms_docs (
  collection text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);
alter table public.pms_docs enable row level security;
revoke all on public.pms_docs from anon, authenticated;
