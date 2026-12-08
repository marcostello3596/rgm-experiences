import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Handshake, KeyRound, Link2, RefreshCw, Save, Trash2, UserCheck, UserX } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { services } from '@/services';
import { usersApi, type PartnerAccount } from '@/services/live/api';
import { usePartners, pendingCount } from '@/features/partners-store';
import { fmtDateTime } from '@/lib/dates';
import { plural } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, Notice, PageHeader, PageSkeleton } from '@/ui/primitives';
import { confirm, Modal } from '@/ui/overlays';

const STATUS: Record<PartnerAccount['status'], { label: string; tone: 'amber' | 'green' | 'gray' }> = {
  pending: { label: 'Pendiente', tone: 'amber' },
  active: { label: 'Habilitada', tone: 'green' },
  disabled: { label: 'Deshabilitada', tone: 'gray' },
};
const ORDER: Record<PartnerAccount['status'], number> = { pending: 0, active: 1, disabled: 2 };

interface Option { id: string; name: string }

/** Cuentas de socios: el administrador las habilita y elige qué departamentos ve cada una. */
export default function PartnersPage() {
  const properties = useStore((s) => s.properties);
  const { accounts, error, load, set } = usePartners();
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (services.mode === 'live') void load(); }, [load]);

  // Un socio se asigna por propiedad de Beds24.
  const options = useMemo<Option[]>(() => {
    const m = new Map<string, string>();
    for (const p of properties) {
      const id = p.external.beds24PropertyId;
      if (id && !m.has(id)) m.set(id, p.internalName);
    }
    return [...m].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [properties]);

  const sorted = useMemo(() => [...(accounts ?? [])].sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.createdAt.localeCompare(a.createdAt)), [accounts]);
  const link = `${window.location.origin}/admin`;
  const pending = pendingCount(accounts);

  if (services.mode !== 'live') {
    return <EmptyState icon={Handshake} title="Las cuentas de socios funcionan con Beds24" description="En la demostración no hay inicio de sesión. En el panel publicado, los socios se registran con su correo y acá les asignás sus departamentos." />;
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* el enlace queda a la vista */ }
  };
  const replace = (u: PartnerAccount) => set((accounts ?? []).map((a) => (a.id === u.id ? u : a)));
  const drop = (id: string) => set((accounts ?? []).filter((a) => a.id !== id));

  return (
    <>
      <PageHeader
        title="Socios"
        description="Dueños de departamentos. Cada uno ve sólo las estadísticas, finanzas, calendario y reservas de los departamentos que le asignes, sin poder modificar nada."
        actions={<Button icon={RefreshCw} onClick={() => void load()}>Actualizar</Button>}
      />

      <Card className="mb-4">
        <CardHeader title="Cómo se suma un socio" />
        <ol className="space-y-2.5 text-sm text-body">
          <li className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-ink">1.</span> Pasale el enlace del panel:
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-2.5 py-1 font-mono text-[13px] text-ink"><Link2 className="size-3.5 text-muted" />{link}</span>
            <Button size="sm" icon={copied ? Check : Copy} onClick={() => void copy()}>{copied ? 'Copiado' : 'Copiar'}</Button>
          </li>
          <li><span className="font-semibold text-ink">2.</span> Entra en <strong>Soy socio → Crear cuenta</strong> con su correo y una contraseña.</li>
          <li><span className="font-semibold text-ink">3.</span> Su cuenta aparece acá como <strong>pendiente</strong>: marcá sus departamentos y tocá <strong>Habilitar</strong>.</li>
        </ol>
      </Card>

      {error && <Notice tone="red" className="mb-4">{error}</Notice>}
      {pending > 0 && <Notice tone="amber" icon={UserCheck} className="mb-4">{plural(pending, 'cuenta espera', 'cuentas esperan')} que la habilites.</Notice>}

      {accounts === null && !error ? (
        <PageSkeleton />
      ) : sorted.length === 0 ? (
        <Card><EmptyState icon={Handshake} title="Todavía no hay socios registrados" description="Cuando un socio cree su cuenta con el enlace de arriba, aparece acá para que la habilites." /></Card>
      ) : (
        <div className="space-y-3">
          {sorted.map((a) => <AccountCard key={a.id} account={a} options={options} onSaved={replace} onRemoved={drop} />)}
        </div>
      )}
    </>
  );
}

function AccountCard({ account, options, onSaved, onRemoved }: { account: PartnerAccount; options: Option[]; onSaved: (u: PartnerAccount) => void; onRemoved: (id: string) => void }) {
  const toast = useStore((s) => s.toast);
  const tz = useStore((s) => s.settings.timezone);
  const assignedKey = [...account.propertyIds].sort().join(',');
  const [sel, setSel] = useState<string[]>(account.propertyIds);
  useEffect(() => { setSel(assignedKey ? assignedKey.split(',') : []); }, [assignedKey]);
  const [busy, setBusy] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  const dirty = [...sel].sort().join(',') !== assignedKey;
  const known = new Set(options.map((o) => o.id));
  const missing = sel.filter((id) => !known.has(id));
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const act = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try { await fn(); } catch (e) { toast(e instanceof Error ? e.message : 'No se pudo guardar.', 'error'); } finally { setBusy(null); }
  };
  const save = (key: string, patch: Parameters<typeof usersApi.update>[1], success: string) => act(key, async () => { onSaved(await usersApi.update(account.id, patch)); toast(success, 'success'); });

  const enable = async () => {
    if (!sel.length && !(await confirm({ title: 'Habilitar sin departamentos', message: `${account.name} va a poder entrar, pero no va a ver nada hasta que le asignes al menos un departamento.`, confirmLabel: 'Habilitar igual' }))) return;
    await save('enable', { status: 'active', propertyIds: sel }, sel.length ? `Cuenta habilitada con ${plural(sel.length, 'departamento', 'departamentos')}.` : 'Cuenta habilitada.');
  };
  const disable = async () => {
    if (await confirm({ title: `Deshabilitar a ${account.name}`, message: 'Se cierra su sesión y no puede volver a entrar hasta que la habilites de nuevo. Sus departamentos asignados se conservan.', confirmLabel: 'Deshabilitar' })) {
      await save('disable', { status: 'disabled' }, 'Cuenta deshabilitada.');
    }
  };
  const reset = async () => {
    if (!(await confirm({ title: 'Generar una contraseña temporal', message: `Se reemplaza la contraseña de ${account.email} y se cierran sus sesiones abiertas. Vas a ver la contraseña nueva una sola vez para pasársela.`, confirmLabel: 'Generar' }))) return;
    await act('reset', async () => setTempPassword(await usersApi.resetPassword(account.id)));
  };
  const remove = async () => {
    if (!(await confirm({ title: `Eliminar la cuenta de ${account.name}`, message: 'Se borra la cuenta. Si después quiere volver, tiene que registrarse de nuevo.', confirmLabel: 'Eliminar', danger: true }))) return;
    await act('remove', async () => { await usersApi.remove(account.id); onRemoved(account.id); toast('Cuenta eliminada.', 'success'); });
  };

  const st = STATUS[account.status];
  return (
    <Card className={cn(account.status === 'pending' && 'border-warn/40')}>
      <div className="flex flex-wrap items-start gap-3">
        <Avatar name={account.name || account.email} size={40} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-ink">{account.name || 'Sin nombre'}<Badge tone={st.tone} dot>{st.label}</Badge></p>
          <p className="truncate text-[13px] text-muted">{account.email}</p>
          <p className="mt-0.5 text-xs text-soft">Se registró el {fmtDateTime(account.createdAt, tz)}{account.lastLoginAt ? ` · último ingreso ${fmtDateTime(account.lastLoginAt, tz)}` : ' · todavía no entró'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {account.status !== 'active'
            ? <Button variant="primary" icon={UserCheck} loading={busy === 'enable'} onClick={() => void enable()}>Habilitar</Button>
            : <Button variant="primary" icon={Save} loading={busy === 'save'} disabled={!dirty} onClick={() => void save('save', { propertyIds: sel }, 'Departamentos actualizados.')}>Guardar departamentos</Button>}
          {account.status === 'active' && <Button icon={UserX} loading={busy === 'disable'} onClick={() => void disable()}>Deshabilitar</Button>}
          <Button icon={KeyRound} loading={busy === 'reset'} onClick={() => void reset()}>Contraseña temporal</Button>
          <Button variant="ghost" icon={Trash2} className="text-bad" loading={busy === 'remove'} onClick={() => void remove()}>Eliminar</Button>
        </div>
      </div>

      <div className="mt-4 border-t border-line pt-4">
        <p className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Departamentos que ve · {sel.length ? plural(sel.length, 'seleccionado', 'seleccionados') : 'ninguno'}</p>
        {options.length === 0 ? (
          <p className="text-[13px] text-muted">No hay departamentos cargados todavía.</p>
        ) : (
          <div className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
            {options.map((o) => {
              const on = sel.includes(o.id);
              return (
                <label key={o.id} className={cn('flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors', on ? 'border-accent/40 bg-accent-soft text-ink' : 'border-line text-body hover:border-line-strong')}>
                  <input type="checkbox" checked={on} onChange={() => toggle(o.id)} className="size-4 accent-[#3d1a22]" />
                  <span className="truncate">{o.name}</span>
                </label>
              );
            })}
          </div>
        )}
        {missing.length > 0 && <p className="mt-2 text-xs text-warn">Tiene asignadas {plural(missing.length, 'propiedad que ya no está', 'propiedades que ya no están')} en Beds24 ({missing.join(', ')}). Guardá para quitarlas.</p>}
        {account.status === 'active' && dirty && <p className="mt-2 text-xs text-muted">Hay cambios sin guardar.</p>}
      </div>

      {tempPassword && (
        <Modal open onClose={() => setTempPassword(null)} size="sm" title="Contraseña temporal" description={`Para ${account.email}`} footer={<Button variant="primary" onClick={() => setTempPassword(null)}>Listo</Button>}>
          <p className="mb-3 text-sm text-body">Pasásela al socio (por ejemplo, por WhatsApp). Con ella entra en <strong>Soy socio</strong>, y después la puede cambiar desde su perfil. No se vuelve a mostrar.</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 rounded-lg border border-line bg-subtle px-3 py-2 text-center font-mono text-lg tracking-wider text-ink select-all">{tempPassword}</code>
            <Button icon={Copy} onClick={() => { void navigator.clipboard?.writeText(tempPassword).then(() => toast('Contraseña copiada.', 'success')).catch(() => undefined); }}>Copiar</Button>
          </div>
        </Modal>
      )}
    </Card>
  );
}
