import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Handshake, Lock, LogIn, ShieldCheck, UserPlus, type LucideIcon } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { authProvider } from '@/auth/session';
import { cn } from '@/lib/cn';
import { Button, Field, Input, Notice } from '@/ui/primitives';
import { Logo } from './Sidebar';

const LENGTH = 6;
const MIN_PASSWORD = 8;
const MODE_KEY = 'rgm-pms-login';
type Mode = 'admin' | 'partner' | 'register';

/** Ingreso: administración con el PIN de 6 dígitos, o socios con correo y contraseña (también pueden crear su cuenta). */
export function LoginPage() {
  const [mode, setModeState] = useState<Mode>(() => {
    try { return localStorage.getItem(MODE_KEY) === 'partner' ? 'partner' : 'admin'; } catch { return 'admin'; }
  });
  const setMode = (m: Mode) => {
    setModeState(m);
    try { localStorage.setItem(MODE_KEY, m === 'admin' ? 'admin' : 'partner'); } catch { /* preferencia opcional */ }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg px-4 py-8">
      <div className="w-full max-w-sm animate-up">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          <RoleTabs value={mode === 'register' ? 'partner' : mode} onChange={setMode} />
          <div className="p-6">
            {mode === 'admin' && <PinForm />}
            {mode === 'partner' && <PartnerForm onRegister={() => setMode('register')} />}
            {mode === 'register' && <RegisterForm onBack={() => setMode('partner')} />}
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-muted"><a href="/" className="hover:text-ink hover:underline">Volver al sitio</a></p>
      </div>
    </div>
  );
}

type Role = 'admin' | 'partner';
const ROLES: { value: Role; label: string; icon: LucideIcon }[] = [
  { value: 'admin', label: 'Administración', icon: ShieldCheck },
  { value: 'partner', label: 'Soy socio', icon: Handshake },
];

/** Pestañas a todo el ancho de la tarjeta, con una línea que se desliza bajo la elegida. Las flechas ← → también cambian. */
function RoleTabs({ value, onChange }: { value: Role; onChange: (v: Role) => void }) {
  const index = Math.max(0, ROLES.findIndex((r) => r.value === value));
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = ROLES[(index + (e.key === 'ArrowRight' ? 1 : ROLES.length - 1)) % ROLES.length];
    onChange(next.value); // el formulario nuevo toma el foco en su primer campo
  };
  return (
    <div role="tablist" aria-label="Tipo de ingreso" onKeyDown={onKeyDown} className="relative grid grid-cols-2 border-b border-line">
      {ROLES.map((r) => {
        const active = r.value === value;
        return (
          <button
            key={r.value}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(r.value)}
            className={cn('flex h-13 items-center justify-center gap-2 text-[13.5px] font-medium transition-colors', active ? 'text-ink' : 'text-muted hover:bg-subtle hover:text-ink')}
          >
            <r.icon className={cn('size-4 transition-colors', active ? 'text-accent' : 'text-soft')} />
            {r.label}
          </button>
        );
      })}
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px left-0 h-0.5 w-1/2 transition-transform duration-300 ease-out" style={{ transform: `translateX(${index * 100}%)` }}>
        <span className="mx-6 block h-full rounded-full bg-accent" />
      </span>
    </div>
  );
}

function PinForm() {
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

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); void send(pin); }}>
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
  );
}

function PasswordInput({ value, onChange, autoComplete, autoFocus, invalid }: { value: string; onChange: (v: string) => void; autoComplete: string; autoFocus?: boolean; invalid?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} autoFocus={autoFocus} invalid={invalid} className="pr-10" />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-ink">
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

function PartnerForm({ onRegister }: { onRegister: () => void }) {
  const signInWithEmail = useStore((s) => s.signInWithEmail);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !email.trim() || !password) return;
    setBusy(true);
    setError(null);
    try {
      await signInWithEmail(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo ingresar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-ink">Ingreso de socios</h1>
        <p className="mt-1 text-[13px] text-muted">Vas a ver las estadísticas y reservas de tus departamentos.</p>
      </div>
      <Field label="Correo"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus /></Field>
      <Field label="Contraseña"><PasswordInput value={password} onChange={setPassword} autoComplete="current-password" invalid={Boolean(error)} /></Field>
      {error && <Notice tone="red" icon={AlertCircle}>{error}</Notice>}
      <Button variant="primary" type="submit" icon={LogIn} loading={busy} disabled={!email.trim() || !password} className="w-full">Ingresar</Button>
      <div className="space-y-1.5 border-t border-line pt-4 text-center text-[13px]">
        <p className="text-muted">¿No tenés cuenta? <button type="button" onClick={onRegister} className="font-medium text-accent hover:underline">Creala acá</button></p>
        <p className="text-xs text-soft">¿Te olvidaste la contraseña? Pedile al administrador una contraseña temporal.</p>
      </div>
    </form>
  );
}

function RegisterForm({ onBack }: { onBack: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !authProvider.register) return;
    if (name.trim().length < 2) { setError('Escribí tu nombre y apellido.'); return; }
    if (!email.includes('@')) { setError('El correo no parece válido.'); return; }
    if (password.length < MIN_PASSWORD) { setError(`La contraseña tiene que tener al menos ${MIN_PASSWORD} caracteres.`); return; }
    if (password !== repeat) { setError('Las contraseñas no coinciden.'); return; }
    setBusy(true);
    setError(null);
    try {
      setDone(await authProvider.register(name.trim(), email.trim(), password));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="space-y-4">
        <Notice tone="green" icon={CheckCircle2}>{done}</Notice>
        <Button variant="primary" onClick={onBack} className="w-full">Ir a ingresar</Button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-ink">Crear cuenta de socio</h1>
        <p className="mt-1 text-[13px] text-muted">Queda pendiente hasta que el administrador de RGM la habilite y te asigne tus departamentos.</p>
      </div>
      <Field label="Nombre y apellido"><Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" autoFocus maxLength={80} /></Field>
      <Field label="Correo"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={254} /></Field>
      <Field label="Contraseña" hint={`Al menos ${MIN_PASSWORD} caracteres.`}><PasswordInput value={password} onChange={setPassword} autoComplete="new-password" /></Field>
      <Field label="Repetí la contraseña"><PasswordInput value={repeat} onChange={setRepeat} autoComplete="new-password" invalid={Boolean(repeat) && repeat !== password} /></Field>
      {error && <Notice tone="red" icon={AlertCircle}>{error}</Notice>}
      <Button variant="primary" type="submit" icon={UserPlus} loading={busy} disabled={!name.trim() || !email.trim() || !password || !repeat} className="w-full">Crear cuenta</Button>
      <p className="border-t border-line pt-4 text-center text-[13px] text-muted">¿Ya tenés cuenta? <button type="button" onClick={onBack} className="font-medium text-accent hover:underline">Ingresá</button></p>
    </form>
  );
}
