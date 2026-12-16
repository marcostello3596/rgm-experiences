import type { UserRole } from '@/types';
import { accountApi, sessionApi, type SessionStatus } from '@/services/live/api';

/**
 * ACCESO AL PANEL
 *
 * - Administrador: PIN de 6 dígitos verificado en el servidor (api/admin/session.js).
 * - Socios (dueños de departamentos): correo y contraseña. Se registran solos y quedan pendientes hasta que el
 *   administrador los habilita y les asigna departamentos en la sección Socios. Sólo ven esos departamentos y no
 *   pueden modificar nada: el servidor filtra los datos y rechaza las escrituras (server/partner.js).
 * - La sesión es una cookie HttpOnly firmada; cada pedido de datos la valida en el servidor.
 * - En la demostración (`npm run dev`) no hay inicio de sesión: los datos son ficticios y viven en el navegador.
 */

export interface Session {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  /** false mientras no exista autenticación real. La interfaz lo avisa. */
  secured: boolean;
  /** Socios: sólo lectura. */
  readOnly: boolean;
  /** Socios: ids de propiedad de Beds24 asignados. */
  propertyIds?: string[];
}

export interface AuthProvider {
  getSession(): Promise<Session | null>;
  /** Inicia sesión con el PIN. Lanza un error con el mensaje para mostrar si no se pudo. */
  signIn?(password: string): Promise<Session>;
  /** Inicia sesión de un socio con correo y contraseña. */
  signInWithEmail?(email: string, password: string): Promise<Session>;
  /** Crea una cuenta de socio pendiente. Devuelve el mensaje para mostrar. */
  register?(name: string, email: string, password: string): Promise<string>;
  /** Socios: cambia su contraseña. */
  changePassword?(current: string, next: string): Promise<void>;
  signOut(): Promise<void>;
}

/** Sesión abierta de demostración: no protege nada. */
export const demoAuthProvider: AuthProvider = {
  getSession: async () => ({ userId: 'usr_demo', name: 'Administrador demo', email: 'admin@ejemplo.com', role: 'admin', secured: false, readOnly: false }),
  signOut: async () => undefined,
};

const ADMIN_SESSION: Session = { userId: 'usr_admin', name: 'Administrador', email: '', role: 'admin', secured: true, readOnly: false };

function sessionFrom(st: Pick<SessionStatus, 'authenticated' | 'role' | 'user'>): Session | null {
  if (!st.authenticated) return null;
  if (st.role === 'partner' && st.user) {
    return { userId: st.user.id, name: st.user.name || st.user.email, email: st.user.email, role: 'partner', secured: true, readOnly: true, propertyIds: st.user.propertyIds };
  }
  return ADMIN_SESSION;
}

/** Sesiones reales contra las funciones del servidor. */
export const passwordAuthProvider: AuthProvider = {
  getSession: async () => sessionFrom(await sessionApi.status()),
  signIn: async (password: string) => {
    await sessionApi.signIn(password);
    return ADMIN_SESSION;
  },
  signInWithEmail: async (email: string, password: string) => {
    const r = await sessionApi.signInWithEmail(email, password);
    return sessionFrom({ authenticated: true, role: 'partner', user: r.user }) ?? ADMIN_SESSION;
  },
  register: async (name: string, email: string, password: string) => (await accountApi.register(name, email, password)).message,
  changePassword: async (current: string, next: string) => { await accountApi.changePassword(current, next); },
  signOut: async () => { await sessionApi.signOut(); },
};

export const authProvider: AuthProvider = import.meta.env.VITE_DATA_SOURCE === 'beds24' ? passwordAuthProvider : demoAuthProvider;

export type Section = 'dashboard' | 'calendario' | 'reservas' | 'departamentos' | 'huespedes' | 'tarifas' | 'experiencias' | 'convenios' | 'finanzas' | 'tareas' | 'mensajes' | 'estadisticas' | 'canales' | 'socios' | 'configuracion';

/** Qué secciones ve cada rol. Los socios, además, sólo leen y sólo sus departamentos (lo exige el servidor). */
const ACCESS: Record<UserRole, Section[] | 'all'> = {
  admin: 'all',
  operator: ['dashboard', 'calendario', 'reservas', 'departamentos', 'huespedes', 'experiencias', 'convenios', 'tareas', 'mensajes'],
  cleaning: ['tareas'],
  partner: ['dashboard', 'calendario', 'reservas', 'departamentos', 'finanzas', 'estadisticas'],
};

/** Primera sección del rol: adonde se lo lleva si abre una que no puede ver. */
export const homeFor = (role: UserRole): string => {
  const a = ACCESS[role];
  const first = a === 'all' ? 'dashboard' : a[0];
  return first === 'dashboard' ? '/' : `/${first}`;
};

export const canAccess = (role: UserRole, section: Section): boolean => {
  const a = ACCESS[role];
  return a === 'all' || a.includes(section);
};
