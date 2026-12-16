import { useState, type FormEvent } from 'react';
import { AlertCircle, Copy, ExternalLink, Globe, MapPin, Pencil, Plus, QrCode, Store, Ticket, Trash2 } from 'lucide-react';
import type { Benefit, BenefitCategory } from '@/types';
import { BENEFIT_CATEGORIES } from '@/types';
import { useStore } from '@/store/useStore';
import { useAccess } from '@/store/hooks';
import { services } from '@/services';
import { SITE_URL } from '@/domain/benefits';
import { BENEFIT_CAT } from '@/lib/labels';
import { plural } from '@/lib/format';
import { Badge, Button, Card, CardHeader, EmptyState, Field, IconButton, Input, LinkButton, Notice, NumberInput, PageHeader, Select, Textarea, Toggle } from '@/ui/primitives';
import { confirm, Modal } from '@/ui/overlays';

/** Texto para mandarle a cada comercio: cómo validar el pase. */
const MERCHANT_HOWTO = `¡Hola! Así se valida el Pase RGM de nuestros huéspedes:
1. El huésped les muestra su pase con un código QR.
2. Escanéenlo con la cámara del celular: se abre una página de RGM que dice si el pase está VIGENTE (en verde), con el nombre del huésped, el departamento y las fechas de la estadía.
3. Si no pueden escanear, entren a ${SITE_URL.replace('https://', '')}/pase y escriban el código que figura debajo del QR.
Si el pase dice VIGENTE, corresponde el beneficio. ¡Gracias por sumarse!`;

const sortBenefits = (list: Benefit[]) => [...list].sort((a, b) => Number(b.active) - Number(a.active) || (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name, 'es'));

export default function BenefitsPage() {
  const { benefits, run, toast } = useStore();
  const { canEdit } = useAccess();
  const [editing, setEditing] = useState<Benefit | 'new' | null>(null);
  const active = benefits.filter((b) => b.active).length;

  const copyHowto = async () => {
    try { await navigator.clipboard.writeText(MERCHANT_HOWTO); toast('Instrucciones copiadas: pegalas en el chat con el comercio.', 'success'); } catch { toast('No se pudo copiar.', 'error'); }
  };
  const remove = async (b: Benefit) => {
    if (await confirm({ title: 'Eliminar convenio', message: `${b.name} deja de aparecer en la web. Si es algo temporal, desactivalo en lugar de borrarlo.`, confirmLabel: 'Eliminar' })) await run(() => services.benefits.remove(b.id), { success: 'Convenio eliminado.' });
  };

  return (
    <>
      <PageHeader
        title="Convenios"
        description="Comercios con beneficios para los huéspedes de RGM. Los activos se publican en rgmexperiences.com/beneficios."
        actions={<>
          <LinkButton icon={ExternalLink} href={`${SITE_URL}/beneficios/`}>Ver la página</LinkButton>
          {canEdit && <Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>Nuevo convenio</Button>}
        </>}
      />
      {services.policy.storeNotice && <Notice tone="amber" icon={AlertCircle} className="mb-4">{services.policy.storeNotice}</Notice>}

      <Card className="mb-4">
        <CardHeader title="Cómo funciona" action={<Button size="sm" icon={Copy} onClick={() => void copyHowto()}>Copiar instrucciones para el comercio</Button>} />
        <ol className="grid gap-3 md:grid-cols-3">
          {[
            { icon: Store, title: '1. Cargás el convenio', text: 'Comercio, beneficio y condiciones. Los activos aparecen en la web; mientras no haya ninguno, la página dice «Próximamente».' },
            { icon: Ticket, title: '2. El huésped recibe su Pase RGM', text: 'Desde la reserva (Pase RGM → Crear pase) o con la plantilla de mensaje «Pase RGM». Es un link con QR que vale del check-in al check-out.' },
            { icon: QrCode, title: '3. El comercio lo valida', text: 'Escanea el QR, o entra a rgmexperiences.com/pase y escribe el código, y ve en verde si está vigente, con el nombre y las fechas.' },
          ].map((s) => (
            <li key={s.title} className="flex gap-3 rounded-xl border border-line p-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent"><s.icon className="size-4" /></span>
              <span><span className="block text-sm font-medium text-ink">{s.title}</span><span className="mt-0.5 block text-xs leading-relaxed text-muted">{s.text}</span></span>
            </li>
          ))}
        </ol>
      </Card>

      <Card padded={false}>
        <CardHeader className="mb-0 px-5 pt-5 pb-3" title="Comercios" hint={benefits.length ? `${plural(active, 'activo', 'activos')} en la web${benefits.length > active ? ` · ${benefits.length - active} sin publicar` : ''}` : 'La web muestra «Próximamente» hasta que haya uno activo'} />
        {benefits.length === 0 ? (
          <EmptyState className="border-t border-line" icon={Ticket} title="Todavía no hay convenios" description="Cuando cargues el primero y lo dejes activo, aparece en la página de beneficios de la web."
            action={canEdit && <Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>Nuevo convenio</Button>} />
        ) : (
          <ul className="border-t border-line">
            {sortBenefits(benefits).map((b) => (
              <li key={b.id} className="flex cursor-pointer items-start gap-4 border-b border-line px-5 py-3.5 last:border-0 hover:bg-black/[0.02]" onClick={() => canEdit && setEditing(b)}>
                <Logo benefit={b} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5 font-medium text-ink">{b.name}<Badge tone="gray">{BENEFIT_CAT[b.category]}</Badge>{!b.active && <Badge tone="amber">No se publica</Badge>}</p>
                  <p className="mt-0.5 text-sm font-medium text-accent">{b.benefit}</p>
                  {b.conditions && <p className="mt-0.5 text-xs text-muted">{b.conditions}</p>}
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
                    {b.address && <span className="inline-flex items-center gap-1"><MapPin className="size-3" />{b.address}</span>}
                    {b.link && <span className="inline-flex items-center gap-1"><Globe className="size-3" />{b.link.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')}</span>}
                    {(b.benefitEn || b.benefitPt) && <span>Traducido: {[b.benefitEn && 'inglés', b.benefitPt && 'portugués'].filter(Boolean).join(' y ')}</span>}
                  </p>
                </div>
                {canEdit && (
                  <span onClick={(ev) => ev.stopPropagation()} className="flex">
                    <IconButton icon={Pencil} label="Editar" tipPos="left" onClick={() => setEditing(b)} />
                    <IconButton icon={Trash2} label="Eliminar" tipPos="left" onClick={() => void remove(b)} />
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
      {editing && <BenefitModal benefit={editing === 'new' ? null : editing} nextOrder={benefits.reduce((m, b) => Math.max(m, b.order ?? 0), 0) + 1} onClose={() => setEditing(null)} />}
    </>
  );
}

function Logo({ benefit: b }: { benefit: Benefit }) {
  const [broken, setBroken] = useState(false);
  if (b.logo && !broken) return <img src={b.logo} alt="" referrerPolicy="no-referrer" loading="lazy" onError={() => setBroken(true)} className="size-11 shrink-0 rounded-lg border border-line bg-white object-contain" />;
  return <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-base font-semibold text-accent">{b.name.trim().charAt(0).toUpperCase() || '·'}</span>;
}

type Form = Omit<Benefit, 'id' | 'order' | 'updatedAt'> & { order: number | '' };

function BenefitModal({ benefit, nextOrder, onClose }: { benefit: Benefit | null; nextOrder: number; onClose: () => void }) {
  const { run } = useStore();
  const [f, setF] = useState<Form>(() => ({
    name: '', category: 'gastro', benefit: '', conditions: '', address: '', mapsUrl: '', link: '', logo: '',
    benefitEn: '', conditionsEn: '', benefitPt: '', conditionsPt: '', active: true,
    ...benefit, order: benefit?.order ?? nextOrder,
  }));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [translate, setTranslate] = useState(Boolean(benefit?.benefitEn || benefit?.benefitPt || benefit?.conditionsEn || benefit?.conditionsPt));
  const set = (patch: Partial<Form>) => setF((x) => ({ ...x, ...patch }));
  const t = (v: string | undefined) => (v ?? '').trim();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await run(() => services.benefits.save({
        ...f, id: benefit?.id, name: t(f.name), benefit: t(f.benefit), conditions: t(f.conditions), address: t(f.address),
        mapsUrl: t(f.mapsUrl), link: t(f.link), logo: t(f.logo),
        benefitEn: t(f.benefitEn), conditionsEn: t(f.conditionsEn), benefitPt: t(f.benefitPt), conditionsPt: t(f.conditionsPt),
        order: f.order === '' ? undefined : f.order,
      }), { rethrow: true, success: benefit ? 'Convenio actualizado.' : 'Convenio creado.' });
      onClose();
    } catch (err) { setError(err instanceof Error ? err.message : 'No se pudo guardar.'); } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} size="md" title={benefit ? 'Editar convenio' : 'Nuevo convenio'} footer={<><Button onClick={onClose}>Cancelar</Button><Button variant="primary" type="submit" form="benefit-form" loading={saving}>Guardar</Button></>}>
      <form id="benefit-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
          <Field label="Comercio"><Input value={f.name} onChange={(e) => set({ name: e.target.value })} required autoFocus maxLength={80} placeholder="Ej.: Café Mendoza" /></Field>
          <Field label="Rubro"><Select value={f.category} onChange={(e) => set({ category: e.target.value as BenefitCategory })}>{BENEFIT_CATEGORIES.map((c) => <option key={c} value={c}>{BENEFIT_CAT[c]}</option>)}</Select></Field>
        </div>
        <Field label="Beneficio" hint="Corto: es lo que se ve grande en la web."><Input value={f.benefit} onChange={(e) => set({ benefit: e.target.value })} required maxLength={80} placeholder="Ej.: 15 % de descuento · Copa de bienvenida" /></Field>
        <Field label="Condiciones" optional><Textarea value={f.conditions} onChange={(e) => set({ conditions: e.target.value })} rows={2} maxLength={400} placeholder="Ej.: De lunes a jueves, hasta 4 personas. No acumulable con otras promociones." /></Field>
        <Field label="Dirección" optional><Input value={f.address} onChange={(e) => set({ address: e.target.value })} maxLength={140} placeholder="Ej.: Av. Arístides Villanueva 350, Mendoza" /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Link de Google Maps" optional><Input value={f.mapsUrl} onChange={(e) => set({ mapsUrl: e.target.value })} inputMode="url" placeholder="https://maps.app.goo.gl/…" /></Field>
          <Field label="Web o Instagram" optional><Input value={f.link} onChange={(e) => set({ link: e.target.value })} inputMode="url" placeholder="https://instagram.com/…" /></Field>
          <Field label="Logo (link a la imagen)" optional><Input value={f.logo} onChange={(e) => set({ logo: e.target.value })} inputMode="url" placeholder="https://…/logo.png" /></Field>
          <Field label="Orden en la página" hint="Menor primero"><NumberInput value={f.order} onChange={(v) => set({ order: v })} min={0} step="1" /></Field>
        </div>
        {translate ? (
          <div className="space-y-3 rounded-xl border border-line p-3">
            <p className="text-[13px] font-medium text-ink">Traducciones <span className="font-normal text-muted">(si quedan vacías, la web muestra el texto en español)</span></p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Beneficio en inglés" optional><Input value={f.benefitEn} onChange={(e) => set({ benefitEn: e.target.value })} maxLength={80} placeholder="15% off" /></Field>
              <Field label="Beneficio en portugués" optional><Input value={f.benefitPt} onChange={(e) => set({ benefitPt: e.target.value })} maxLength={80} placeholder="15% de desconto" /></Field>
              <Field label="Condiciones en inglés" optional><Textarea value={f.conditionsEn} onChange={(e) => set({ conditionsEn: e.target.value })} rows={2} maxLength={400} /></Field>
              <Field label="Condiciones en portugués" optional><Textarea value={f.conditionsPt} onChange={(e) => set({ conditionsPt: e.target.value })} rows={2} maxLength={400} /></Field>
            </div>
          </div>
        ) : (
          <Button size="sm" variant="ghost" icon={Globe} onClick={() => setTranslate(true)}>Agregar inglés y portugués</Button>
        )}
        <Toggle checked={f.active} onChange={(v) => set({ active: v })} label="Publicar en la web" description="Si lo apagás, el convenio queda guardado pero no se muestra." />
        {error && <Notice tone="red" icon={AlertCircle}>{error}</Notice>}
      </form>
    </Modal>
  );
}
