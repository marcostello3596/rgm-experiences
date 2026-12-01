import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, Lock } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Button, Notice } from '@/ui/primitives';
import { Logo } from './Sidebar';

const LENGTH = 6;

/** Ingreso con el PIN de 6 dígitos del panel (se verifica en el servidor). */
export function LoginPage() {
  const signIn = useStore((s) => s.signIn);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const send = async (value: string) => {
    if (busy || value.length !== LENGTH) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(value);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo ingresar.');
      setPin('');
    } finally {
      setBusy(false);
    }
  };

  // Al terminar de enviar (bien o mal) el foco vuelve al campo para seguir tecleando.
  useEffect(() => { if (!busy) input.current?.focus(); }, [busy]);

  const onChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, LENGTH);
    setPin(digits);
    if (error && digits) setError(null);
    if (digits.length === LENGTH) void send(digits);
  };

  const submit = (e: FormEvent) => { e.preventDefault(); void send(pin); };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm animate-up">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <form onSubmit={submit} className="rounded-2xl border border-line bg-surface p-6 shadow-card">
          <h1 className="text-lg font-semibold text-ink">Ingresar al panel</h1>
          <p className="mt-1 mb-5 text-[13px] text-muted">Escribí el PIN de 6 dígitos.</p>
          <label className="relative block cursor-text" onClick={() => input.current?.focus()}>
            <span className="sr-only">PIN</span>
            <input
              ref={input}
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={LENGTH}
              autoComplete="current-password"
              autoFocus
              value={pin}
              disabled={busy}
              onChange={(e) => onChange(e.target.value)}
              aria-invalid={Boolean(error)}
              className="peer absolute inset-0 h-full w-full cursor-text opacity-0"
            />
            <span className="grid grid-cols-6 gap-2" aria-hidden="true">
              {Array.from({ length: LENGTH }, (_, i) => {
                const filled = i < pin.length;
                const current = i === pin.length;
                return (
                  <span
                    key={i}
                    className={[
                      'flex aspect-square items-center justify-center rounded-xl border bg-bg transition-colors',
                      error ? 'border-red-400' : current ? 'border-ink peer-focus:border-ink' : 'border-line',
                    ].join(' ')}
                  >
                    {filled && <span className="h-2.5 w-2.5 rounded-full bg-ink" />}
                  </span>
                );
              })}
            </span>
          </label>
          {error && <Notice tone="red" icon={AlertCircle} className="mt-3">{error}</Notice>}
          <Button variant="primary" type="submit" icon={Lock} loading={busy} disabled={pin.length !== LENGTH} className="mt-5 w-full">Ingresar</Button>
        </form>
        <p className="mt-4 text-center text-xs text-muted"><a href="/" className="hover:text-ink hover:underline">Volver al sitio</a></p>
      </div>
    </div>
  );
}
