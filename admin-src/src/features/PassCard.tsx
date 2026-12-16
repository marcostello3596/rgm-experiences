import { useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, Ticket } from 'lucide-react';
import type { Reservation } from '@/types';
import { useStore } from '@/store/useStore';
import { useAccess, useLookup } from '@/store/hooks';
import { services } from '@/services';
import { passMessage, passTypedCode, passUrl } from '@/domain/benefits';
import { fmtDate } from '@/lib/dates';
import { Button, Card, CardHeader, LinkButton, Notice } from '@/ui/primitives';

/**
 * Pase RGM de una reserva: el link con QR que el huésped muestra en los comercios con convenio.
 * El comercio lo escanea (o escribe el código en rgmexperiences.com/pase) y la web le dice si está vigente.
 */
export function PassCard({ reservation: r, className }: { reservation: Reservation; className?: string }) {
  const { run, toast } = useStore();
  const look = useLookup();
  const { canEdit } = useAccess();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = passUrl(r);
  const guest = look.guest(r.guestId);

  const create = async () => {
    setBusy(true);
    try { await run(() => services.reservations.createPass(r.id), { success: 'Pase RGM creado. Mandáselo al huésped.' }); } finally { setBusy(false); }
  };
  const copy = async () => {
    if (!url) return;
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { toast('No se pudo copiar: seleccioná el link y copialo a mano.', 'error'); }
  };
  const whatsapp = url ? `https://wa.me/${(guest?.phone ?? '').replace(/\D/g, '')}?text=${encodeURIComponent(passMessage(guest?.firstName ?? '', url))}` : '';

  return (
    <Card className={className}>
      <CardHeader title={<span className="flex items-center gap-2"><Ticket className="size-4 text-accent" />Pase RGM</span>} hint="Beneficios en comercios con convenio" />
      {!url ? (
        r.status === 'cancelled' ? <p className="text-sm text-muted">La reserva está cancelada: no lleva pase.</p> : (
          <>
            <p className="text-sm text-body">Un link con código QR que el huésped muestra en los comercios con convenio para usar sus beneficios. Vale del check-in al check-out.</p>
            {canEdit && <Button className="mt-3" variant="primary" icon={Ticket} loading={busy} onClick={() => void create()}>Crear pase</Button>}
          </>
        )
      ) : (
        <>
          {r.status === 'cancelled' && <Notice tone="red" className="mb-3">Reserva cancelada: el pase ya no es válido.</Notice>}
          <div className="rounded-xl border border-line bg-subtle px-3.5 py-3">
            <p className="text-[11px] font-medium tracking-wide text-muted uppercase">Código del pase</p>
            <p className="mt-0.5 font-mono text-lg font-semibold tracking-wider text-ink select-all">{passTypedCode(r)}</p>
            <p className="mt-1 text-xs text-muted">Vale del {fmtDate(r.checkIn)} al {fmtDate(r.checkOut)}, con la reserva confirmada.</p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" icon={copied ? Check : Copy} onClick={() => void copy()}>{copied ? 'Copiado' : 'Copiar link'}</Button>
            {canEdit && <LinkButton size="sm" icon={MessageCircle} href={whatsapp}>Enviar por WhatsApp</LinkButton>}
            <LinkButton size="sm" variant="ghost" icon={ExternalLink} href={url}>Ver pase</LinkButton>
          </div>
          <p className="mt-3 text-xs text-muted">El comercio escanea el QR del pase, o entra a rgmexperiences.com/pase y escribe el código, y ve si está vigente. En los mensajes podés usar la variable {'{pase}'}.</p>
        </>
      )}
    </Card>
  );
}
