import { useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, CircleDollarSign, Compass, Download, HandCoins, Pencil, Plus, Scale, Sparkles, Trash2, TrendingUp, Users, X } from 'lucide-react';
import type { Currency, Experience, ExperienceCategory, ExperienceOption, ExperienceSale, ExperienceSaleStatus, ExperienceUnit } from '@/types';
import { CURRENCIES, EXPERIENCE_CATEGORIES } from '@/types';
import { useStore } from '@/store/useStore';
import { useLookup, useMoneyView, useToday } from '@/store/hooks';
import { services } from '@/services';
import { balanceOfSale, experienceMetrics, profitOf, seedCatalog } from '@/domain/experiences';
import { fmtView, toView, viewCaption } from '@/domain/money';
import { fmtDate } from '@/lib/dates';
import { money, plural, SYMBOL } from '@/lib/format';
import { uid } from '@/lib/cn';
import { downloadCSV } from '@/lib/csv';
import { EXP_CAT, EXP_STATUS, EXP_UNIT, PAY_METHOD } from '@/lib/labels';
import { Badge, Button, Card, CardHeader, EmptyState, Field, IconButton, Input, Kpi, Notice, NumberInput, PageHeader, Segmented, Select, Tabs, Textarea, Toggle } from '@/ui/primitives';
import { BarList } from '@/ui/charts';
import { DataTable, type Column } from '@/ui/DataTable';
import { confirm, Modal } from '@/ui/overlays';
import { PeriodPicker, presetRange, type PeriodValue } from '@/ui/domain';
import { ExperienceSaleModal } from '@/features/ExperienceSaleModal';

export default function ExperiencesPage() {
  const { experiences, experienceSales, reservations, propertyFilter, settings, run } = useStore();
  const look = useLookup();
  const today = useToday();
  const [tab, setTab] = useState<'sales' | 'catalog'>('sales');
  const [currency, setCurrency] = useState<Currency>(settings.currency.reporting);
  const view = useMoneyView(currency);
  const [period, setPeriod] = useState<PeriodValue>(() => ({ preset: 'this_month', range: presetRange('this_month', today) }));
  const [editing, setEditing] = useState<ExperienceSale | 'new' | null>(null);
  const [editingExp, setEditingExp] = useState<Experience | 'new' | null>(null);
  const [status, setStatus] = useState<ExperienceSaleStatus | 'all' | 'owed'>('all');
  const [cat, setCat] = useState<ExperienceCategory | 'all'>('all');

  const src = useMemo(() => ({ experiences, experienceSales, reservations }), [experiences, experienceSales, reservations]);
  const m = useMemo(() => experienceMetrics(src, { range: period.range, propertyId: propertyFilter }, view), [src, period.range, propertyFilter, view]);
  const fmt = (v: number) => fmtView(v, view);
  const expOf = (s: ExperienceSale) => experiences.find((e) => e.id === s.experienceId);
  const resOf = (s: ExperienceSale) => (s.reservationId ? reservations.find((r) => r.id === s.reservationId) : undefined);
  const customer = (s: ExperienceSale) => {
    const r = resOf(s);
    return r ? `${look.guestName(r.guestId)} · ${r.code}` : s.customerName || '—';
  };

  const rows = useMemo(() => experienceSales.filter((s) => {
    if (s.date < period.range.start || s.date >= period.range.end) return false;
    if (propertyFilter !== 'all') { const r = s.reservationId ? reservations.find((x) => x.id === s.reservationId) : undefined; if (r?.propertyId !== propertyFilter) return false; }
    if (status === 'owed') { if (balanceOfSale(s) <= 0.005) return false; } else if (status !== 'all' && s.status !== status) return false;
    if (cat !== 'all' && experiences.find((e) => e.id === s.experienceId)?.category !== cat) return false;
    return true;
  }), [experienceSales, period.range, propertyFilter, status, cat, reservations, experiences]);

  const removeSale = async (s: ExperienceSale) => {
    if (await confirm({ title: 'Eliminar venta', message: `${s.label} · ${fmtDate(s.date)} · ${money(s.total, s.currency)}`, confirmLabel: 'Eliminar' })) await run(() => services.experiences.removeSale(s.id), { success: 'Venta eliminada.' });
  };

  const columns: Column<ExperienceSale>[] = [
    { key: 'date', header: 'Fecha', cell: (s) => <span className="tnum">{fmtDate(s.date)}</span>, sort: (s) => s.date },
    { key: 'exp', header: 'Experiencia', mobile: 'title', cell: (s) => { const e = expOf(s); return <span className="flex items-center gap-2"><span className="size-2 shrink-0 rounded-sm" style={{ background: e ? EXP_CAT[e.category].color : '#999' }} /><span className="font-medium text-ink">{s.label}</span></span>; }, sort: (s) => s.label },
    { key: 'cust', header: 'Cliente', cell: (s) => <span>{customer(s)}{!s.reservationId && <Badge tone="violet" className="ml-1.5">Externo</Badge>}</span>, sort: customer },
    { key: 'qty', header: 'Cant.', align: 'right', cell: (s) => <span className="tnum">{s.quantity}</span>, sort: (s) => s.quantity },
    { key: 'total', header: 'Total', align: 'right', cell: (s) => <span className="font-medium whitespace-nowrap text-ink tnum">{money(s.total, s.currency)}</span>, sort: (s) => s.total },
    { key: 'cost', header: 'Costo', align: 'right', cell: (s) => <span className="whitespace-nowrap tnum text-muted">{money(s.cost, s.currency)}</span>, sort: (s) => s.cost },
    { key: 'profit', header: 'Ganancia', align: 'right', cell: (s) => <span className={`font-medium whitespace-nowrap tnum ${profitOf(s) >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{money(profitOf(s), s.currency)}</span>, sort: profitOf },
    { key: 'paid', header: 'Cobro', cell: (s) => { const b = balanceOfSale(s); return s.status === 'cancelled' ? <span className="text-muted">—</span> : b > 0.005 ? <Badge tone={s.paid > 0 ? 'amber' : 'red'}>Falta {money(b, s.currency)}</Badge> : <Badge tone="green">Cobrada</Badge>; }, sort: balanceOfSale },
    { key: 'status', header: 'Estado', cell: (s) => <Badge tone={EXP_STATUS[s.status].tone} dot>{EXP_STATUS[s.status].label}</Badge>, sort: (s) => s.status },
    { key: 'actions', header: '', align: 'right', mobile: 'hide', cell: (s) => <span className="flex justify-end" onClick={(ev) => ev.stopPropagation()}><IconButton icon={Pencil} label="Editar" tipPos="top" onClick={() => setEditing(s)} /><IconButton icon={Trash2} label="Eliminar" tipPos="left" onClick={() => void removeSale(s)} /></span> },
  ];

  const exportCSV = () => downloadCSV('ventas-experiencias.csv',
    ['Fecha', 'Experiencia', 'Cliente', 'Teléfono', 'Cantidad', 'Moneda', 'Precio unitario', 'Total', 'Costo', 'Ganancia', 'Cobrado', 'Medio', 'Estado', 'Notas'],
    [...rows].sort((a, b) => a.date.localeCompare(b.date)).map((s) => [fmtDate(s.date), s.label, customer(s), s.customerPhone, s.quantity, s.currency, s.unitPrice, s.total, s.cost, profitOf(s), s.paid, PAY_METHOD[s.paymentMethod], EXP_STATUS[s.status].label, s.notes]));

  const loadCatalog = async () => {
    const missing = seedCatalog().filter((e) => !experiences.some((x) => x.id === e.id));
    if (!missing.length) return;
    await run(async () => { for (const e of missing) await services.experiences.save(e); }, { success: `Se cargaron ${plural(missing.length, 'experiencia', 'experiencias')} del catálogo 2026–2027.` });
  };

  return (
    <>
      <PageHeader
        title="Experiencias"
        description={`Excursiones, actividades y servicios vendidos aparte del alojamiento · ${viewCaption(view)}`}
        actions={<>
          <Segmented value={currency} onChange={setCurrency} options={CURRENCIES.map((c) => ({ value: c, label: c }))} />
          {tab === 'sales' && <PeriodPicker value={period} onChange={setPeriod} today={today} presets={['this_month', 'last_month', 'next_30', 'last_30', 'last_90', 'year', 'last_12']} />}
          {tab === 'sales' && <Button icon={Download} onClick={exportCSV}>Exportar</Button>}
          {tab === 'sales' ? <Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>Registrar venta</Button> : <Button variant="primary" icon={Plus} onClick={() => setEditingExp('new')}>Nueva experiencia</Button>}
        </>}
      />
      {services.policy.storeNotice && <Notice tone="amber" icon={AlertCircle} className="mb-4">{services.policy.storeNotice}</Notice>}
      <Tabs className="mb-4" value={tab} onChange={setTab} tabs={[{ value: 'sales', label: 'Ventas', count: experienceSales.length }, { value: 'catalog', label: 'Catálogo y precios', count: experiences.filter((e) => e.active).length }]} />

      {tab === 'sales' ? (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
            <Kpi label="Ventas" value={m.sales} icon={Compass} hint={`${plural(m.quantity, 'persona/servicio', 'personas/servicios')}${m.pending ? ` · ${m.pending} pendientes` : ''}`} />
            <Kpi label="Ingresos" value={fmt(m.revenue)} icon={CircleDollarSign} hint="Confirmadas y realizadas" />
            <Kpi label="Costos" value={fmt(m.cost)} icon={HandCoins} hint="Cargados en cada venta" />
            <Kpi label="Ganancia" value={fmt(m.profit)} icon={TrendingUp} tone={m.profit >= 0 ? 'green' : 'red'} hint={m.revenue > 0 ? `Margen ${Math.round(m.margin * 100)} %` : 'Ingresos − costos'} />
            <Kpi label="Ticket promedio" value={fmt(m.sales ? m.revenue / m.sales : 0)} icon={Users} hint="Ingreso por venta" />
            <Kpi label="Por cobrar" value={fmt(m.receivable)} icon={Scale} tone={m.receivable > 0.005 ? 'amber' : undefined} hint="Del período elegido" />
          </div>
          {m.excludedByCurrency > 0 && <Notice tone="blue" className="mb-4">Quedaron afuera {plural(m.excludedByCurrency, 'venta', 'ventas')} en {currency === 'USD' ? 'ARS' : 'USD'}. Cambiá la moneda o activá la conversión en Finanzas.</Notice>}

          <div className="mb-4 grid gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader title="Ganancia por experiencia" hint="Ingresos − costos en el período" />
              {m.byExperience.length ? <div className="scroll-thin max-h-72 overflow-y-auto pr-1"><BarList items={m.byExperience.map((r) => ({ label: r.name, value: Math.round(r.profit) }))} format={fmt} /></div>
                : <EmptyState icon={Sparkles} title="Sin ventas en este período" description="Registrá una venta o cambiá el período." />}
            </Card>
            <Card padded={false}>
              <CardHeader className="mb-0 px-5 pt-5 pb-3" title="Resumen por experiencia" hint="Ventas confirmadas y realizadas" />
              <div className="scroll-thin max-h-80 overflow-auto border-t border-line">
                <table className="w-full text-[13px]">
                  <thead className="text-left text-[11px] uppercase tracking-wide text-muted"><tr><th className="px-5 py-2 font-medium">Experiencia</th><th className="px-2 py-2 text-right font-medium">Cant.</th><th className="px-2 py-2 text-right font-medium">Ingresos</th><th className="px-2 py-2 text-right font-medium">Costo</th><th className="px-2 py-2 text-right font-medium">Ganancia</th><th className="px-5 py-2 text-right font-medium">Margen</th></tr></thead>
                  <tbody>
                    {m.byExperience.map((r) => (
                      <tr key={r.experienceId} className="border-t border-line">
                        <td className="px-5 py-2 font-medium text-ink">{r.name}<span className="ml-1.5 text-xs font-normal text-muted">{plural(r.sales, 'venta', 'ventas')}</span></td>
                        <td className="px-2 py-2 text-right whitespace-nowrap tnum">{r.quantity}</td>
                        <td className="px-2 py-2 text-right whitespace-nowrap tnum">{fmt(r.revenue)}</td>
                        <td className="px-2 py-2 text-right whitespace-nowrap tnum text-muted">{fmt(r.cost)}</td>
                        <td className={`px-2 py-2 text-right font-medium whitespace-nowrap tnum ${r.profit >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{fmt(r.profit)}</td>
                        <td className="px-5 py-2 text-right tnum text-muted">{r.revenue > 0 ? `${Math.round((r.profit / r.revenue) * 100)} %` : '—'}</td>
                      </tr>
                    ))}
                    {!m.byExperience.length && <tr><td colSpan={6} className="px-5 py-6 text-center text-muted">Sin ventas confirmadas en el período.</td></tr>}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <Card padded={false}>
            <CardHeader className="mb-0 flex-wrap px-5 pt-5 pb-4" title="Ventas" hint={`${plural(rows.length, 'venta', 'ventas')} en el período`}
              action={<>
                <Select aria-label="Categoría" value={cat} onChange={(e) => setCat(e.target.value as typeof cat)} className="h-8 w-44 text-[13px]"><option value="all">Todas las categorías</option>{EXPERIENCE_CATEGORIES.map((c) => <option key={c} value={c}>{EXP_CAT[c].label}</option>)}</Select>
                <Select aria-label="Estado" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="h-8 w-40 text-[13px]"><option value="all">Todos los estados</option>{(Object.keys(EXP_STATUS) as ExperienceSaleStatus[]).map((s) => <option key={s} value={s}>{EXP_STATUS[s].label}</option>)}<option value="owed">Con saldo por cobrar</option></Select>
              </>} />
            <div className="border-t border-line">
              <DataTable rows={rows} columns={columns} rowKey={(s) => s.id} onRowClick={setEditing} initialSort={{ key: 'date', dir: 'desc' }} pageSize={15} dense
                empty={<EmptyState icon={Compass} title="Sin ventas en este período" description="Cambiá el período o los filtros, o registrá una venta." action={<Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>Registrar venta</Button>} />} />
            </div>
          </Card>
        </>
      ) : (
        <Catalog onEdit={setEditingExp} onLoadCatalog={() => void loadCatalog()} view={view} />
      )}
      {editing && <ExperienceSaleModal sale={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {editingExp && <ExperienceModal experience={editingExp === 'new' ? null : editingExp} onClose={() => setEditingExp(null)} />}
    </>
  );
}

function Catalog({ onEdit, onLoadCatalog, view }: { onEdit: (e: Experience) => void; onLoadCatalog: () => void; view: ReturnType<typeof useMoneyView> }) {
  const { experiences, experienceSales, run } = useStore();
  const missing = seedCatalog().filter((e) => !experiences.some((x) => x.id === e.id)).length;
  const priceOf = (e: Experience) => (e.options.length ? `${money(Math.min(...e.options.map((o) => o.price)), e.currency)} – ${money(Math.max(...e.options.map((o) => o.price)), e.currency)}` : e.price > 0 ? money(e.price, e.currency) : 'A convenir');
  const stats = (e: Experience) => {
    const list = experienceSales.filter((s) => s.experienceId === e.id && (s.status === 'confirmed' || s.status === 'done'));
    const rev = list.reduce((a, s) => a + (toView(s.total, s.currency, view) ?? 0), 0);
    const prof = list.reduce((a, s) => a + (toView(profitOf(s), s.currency, view) ?? 0), 0);
    return { n: list.length, margin: rev > 0 ? Math.round((prof / rev) * 100) : null };
  };
  return (
    <div className="space-y-4">
      {missing > 0 && (
        <Notice tone="blue" icon={Sparkles}>
          <span className="flex flex-wrap items-center gap-3">Faltan {plural(missing, 'experiencia', 'experiencias')} de la lista de la temporada 2026–2027.<Button size="sm" onClick={onLoadCatalog}>Cargar las que faltan</Button></span>
        </Notice>
      )}
      {EXPERIENCE_CATEGORIES.map((c) => {
        const items = experiences.filter((e) => e.category === c).sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
        if (!items.length) return null;
        return (
          <Card key={c} padded={false}>
            <CardHeader className="mb-0 px-5 pt-5 pb-3" title={<span className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: EXP_CAT[c].color }} />{EXP_CAT[c].label}</span>} />
            <ul className="border-t border-line">
              {items.map((e) => {
                const st = stats(e);
                return (
                  <li key={e.id} className="flex cursor-pointer items-center gap-4 border-b border-line px-5 py-3 last:border-0 hover:bg-black/[0.02]" onClick={() => onEdit(e)}>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink">{e.name} {!e.active && <Badge tone="gray" className="ml-1">Inactiva</Badge>}</p>
                      <p className="truncate text-xs text-muted">{e.description || '—'}</p>
                      {e.options.length > 0 && <p className="mt-0.5 text-xs text-muted">{e.options.map((o) => `${o.name}: ${money(o.price, e.currency)}`).join(' · ')}</p>}
                    </div>
                    <div className="hidden text-right text-xs text-muted sm:block">{plural(st.n, 'venta', 'ventas')}{st.margin != null && <><br />margen {st.margin} %</>}</div>
                    <div className="w-36 text-right"><p className="font-semibold text-ink tnum">{priceOf(e)}</p><p className="text-xs text-muted">{EXP_UNIT[e.unit].per}</p></div>
                    <span onClick={(ev) => ev.stopPropagation()} className="flex">
                      <IconButton icon={Pencil} label="Editar" tipPos="left" onClick={() => onEdit(e)} />
                      <IconButton icon={Trash2} label="Eliminar" tipPos="left" onClick={() => void (async () => {
                        if (await confirm({ title: 'Eliminar experiencia', message: e.name, confirmLabel: 'Eliminar' })) await run(() => services.experiences.remove(e.id), { success: 'Experiencia eliminada.' });
                      })()} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
      {!experiences.length && <EmptyState icon={Compass} title="Todavía no hay experiencias" description="Cargá la lista de la temporada o creá una." action={<Button variant="primary" onClick={onLoadCatalog}>Cargar catálogo 2026–2027</Button>} />}
    </div>
  );
}

function ExperienceModal({ experience, onClose }: { experience: Experience | null; onClose: () => void }) {
  const { run } = useStore();
  const [f, setF] = useState<Omit<Experience, 'id' | 'price'> & { price: number | '' }>(experience ?? { name: '', category: 'wine', description: '', unit: 'person', currency: 'USD', price: '', options: [], active: true });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const setOpt = (i: number, patch: Partial<ExperienceOption>) => setF({ ...f, options: f.options.map((o, k) => (k === i ? { ...o, ...patch } : o)) });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const options = f.options.map((o) => ({ ...o, name: o.name.trim(), price: Number(o.price || 0) }));
      await run(() => services.experiences.save({ ...f, id: experience?.id, price: options.length ? Math.min(...options.map((o) => o.price)) : Number(f.price || 0), options, description: f.description.trim() }),
        { rethrow: true, success: experience ? 'Experiencia actualizada.' : 'Experiencia creada.' });
      onClose();
    } catch (err) { setError(err instanceof Error ? err.message : 'No se pudo guardar.'); } finally { setSaving(false); }
  };
  return (
    <Modal open onClose={onClose} size="md" title={experience ? 'Editar experiencia' : 'Nueva experiencia'} footer={<><Button onClick={onClose}>Cancelar</Button><Button variant="primary" type="submit" form="exp-form" loading={saving}>Guardar</Button></>}>
      <form id="exp-form" onSubmit={submit} className="space-y-4">
        <Field label="Nombre"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required autoFocus maxLength={80} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Categoría"><Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as ExperienceCategory })}>{EXPERIENCE_CATEGORIES.map((c) => <option key={c} value={c}>{EXP_CAT[c].label}</option>)}</Select></Field>
          <Field label="Se cobra"><Select value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value as ExperienceUnit })}>{(Object.keys(EXP_UNIT) as ExperienceUnit[]).map((u) => <option key={u} value={u}>{EXP_UNIT[u].label}</option>)}</Select></Field>
          <Field label="Moneda"><Select value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value as Currency })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          {!f.options.length && <Field label="Precio de lista" hint="0 = a convenir"><NumberInput value={f.price} onChange={(v) => setF({ ...f, price: v })} min={0} step="0.01" prefix={SYMBOL[f.currency]} /></Field>}
        </div>
        <Field label="Descripción" optional><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} rows={2} maxLength={400} placeholder="Paradas, qué incluye…" /></Field>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink">Variantes con precio propio <span className="font-normal text-muted">(opcional)</span></p>
          <div className="space-y-2">
            {f.options.map((o, i) => (
              <div key={o.id} className="flex items-center gap-2">
                <Input value={o.name} onChange={(e) => setOpt(i, { name: e.target.value })} placeholder="Ej.: con almuerzo buffet" className="flex-1" maxLength={80} />
                <NumberInput value={o.price} onChange={(v) => setOpt(i, { price: v === '' ? 0 : v })} min={0} step="0.01" prefix={SYMBOL[f.currency]} className="w-32" />
                <IconButton icon={X} label="Quitar" onClick={() => setF({ ...f, options: f.options.filter((_, k) => k !== i) })} />
              </div>
            ))}
            <Button size="sm" icon={Plus} onClick={() => setF({ ...f, options: [...f.options, { id: uid('opt'), name: '', price: Number(f.price || 0) }] })}>Agregar variante</Button>
          </div>
        </div>
        <Toggle checked={f.active} onChange={(v) => setF({ ...f, active: v })} label="Activa" description="Las inactivas no aparecen al registrar ventas, pero sus ventas se conservan." />
        <p className="text-xs text-muted">El precio de lista es una sugerencia: en cada venta podés ajustar el precio y cargar el costo real.</p>
        {error && <Notice tone="red" icon={AlertCircle}>{error}</Notice>}
      </form>
    </Modal>
  );
}

