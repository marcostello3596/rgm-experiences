/**
 * Modelos del PMS.
 *
 * Criterios:
 * - Los `id` son identificadores internos estables (no cambian aunque se conecte Beds24).
 * - Los identificadores externos (Beds24, Airbnb, Booking.com) son siempre opcionales y viven en `external`.
 * - Las fechas de estadía son cadenas `YYYY-MM-DD` sin hora. `checkOut` y `end` son EXCLUSIVOS:
 *   la noche del día de salida no está ocupada.
 * - Cuando se conecte Beds24, será la fuente de verdad de reservas y disponibilidad.
 */

export type ID = string;
/** Fecha sin hora, `YYYY-MM-DD`. */
export type ISODate = string;
/** Fecha y hora ISO 8601. */
export type ISODateTime = string;

export type Currency = 'USD' | 'ARS';
export const CURRENCIES: Currency[] = ['USD', 'ARS'];

export type ChannelId = 'airbnb' | 'booking' | 'web' | 'manual';
export const CHANNEL_IDS: ChannelId[] = ['airbnb', 'booking', 'web', 'manual'];

/** Identificadores de sistemas externos. Ninguno es obligatorio en esta etapa. */
/**
 * A qué canales está conectado un departamento (la conexión se hace en Beds24; acá se anota para verla en el
 * panel). Un documento por departamento en la base propia: id = id del departamento.
 */
export interface ChannelLink {
  id: ID;
  /** ID del alojamiento en Booking.com (el número que se ve en la extranet, ej. 17829716). */
  bookingPropertyId?: string;
  /** Número del aviso de Airbnb (airbnb.com/rooms/…). */
  airbnbListingId?: string;
  updatedAt?: string;
}

export interface ExternalIds {
  beds24PropertyId?: string;
  beds24RoomId?: string;
  beds24UnitId?: string;
  airbnbListingId?: string;
  bookingPropertyId?: string;
  bookingRoomId?: string;
  roomTypeId?: string;
  ratePlanId?: string;
  beds24BookingId?: string;
  channelReference?: string;
}

/** Unidad vendible dentro de una propiedad. Hoy cada departamento tiene una sola unidad. */
export interface Unit {
  id: ID;
  propertyId: ID;
  name: string;
  external: ExternalIds;
}

export interface Property {
  id: ID;
  internalName: string;
  publicName: string;
  description: string;
  address: string;
  city: string;
  capacity: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  photos: string[];
  amenities: string[];
  checkInTime: string;
  checkOutTime: string;
  currency: Currency;
  basePrice: number;
  /** Precio de viernes y sábado. Si falta se usa el precio base. */
  weekendPrice?: number;
  cleaningFee: number;
  minStay: number;
  maxStay: number;
  /** Descuento en % para estadías de 7 noches o más. */
  weeklyDiscount: number;
  /** Descuento en % para estadías de 28 noches o más. */
  monthlyDiscount: number;
  active: boolean;
  units: Unit[];
  external: ExternalIds;
  /** true cuando el departamento es inventado para la demo. */
  demo?: boolean;
}

export interface Guest {
  id: ID;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  document?: string;
  preferences: string[];
  notes: string;
  createdAt: ISODateTime;
  external?: ExternalIds;
}

export type ReservationStatus = 'confirmed' | 'pending' | 'cancelled' | 'completed';
export const RESERVATION_STATUSES: ReservationStatus[] = ['confirmed', 'pending', 'completed', 'cancelled'];
export type PaymentStatus = 'paid' | 'partial' | 'unpaid';

export interface PriceBreakdown {
  accommodation: number;
  cleaning: number;
  discount: number;
  taxes: number;
  /** Suma de los extras de la estadía (check-out tardío, check-in temprano…). Suman al total, no a la tarifa (ADR). */
  extras?: number;
  /** Comisión del canal. En la demo es un valor ficticio. */
  channelFee: number;
}

export type ExtraKind = 'late_checkout' | 'early_checkin' | 'other';

/**
 * Cargo extra de una reserva que no cambia sus fechas: por ejemplo, un huésped que se queda hasta la tarde.
 * La noche siguiente sigue a la venta en todos los canales.
 */
export interface ReservationExtra {
  id: ID;
  kind: ExtraKind;
  /** "Check-out tardío", "Check-in temprano" o el concepto que se escriba. */
  label: string;
  /** Hora (HH:MM): hasta cuándo se queda o desde cuándo entra. */
  time?: string;
  date: ISODate;
  amount: number;
}

export interface Note {
  id: ID;
  at: ISODateTime;
  author: string;
  text: string;
}

export interface HistoryEntry {
  id: ID;
  at: ISODateTime;
  action: string;
  detail?: string;
}

export interface Reservation {
  id: ID;
  code: string;
  propertyId: ID;
  unitId?: ID;
  guestId: ID;
  channel: ChannelId;
  checkIn: ISODate;
  /** Exclusivo: ese día puede entrar otra reserva. */
  checkOut: ISODate;
  adults: number;
  children: number;
  status: ReservationStatus;
  currency: Currency;
  breakdown: PriceBreakdown;
  /** Extras cargados a la reserva (ver ReservationExtra). Su suma está en breakdown.extras. */
  extras?: ReservationExtra[];
  /** Código del Pase RGM (beneficios con comercios). Lo crea el panel; en Beds24 es el info item PASE. */
  passCode?: string;
  observations: string;
  notes: Note[];
  history: HistoryEntry[];
  createdAt: ISODateTime;
  cancelledAt?: ISODateTime;
  external?: ExternalIds;
}

export type PaymentMethod = 'transfer' | 'cash' | 'card' | 'channel' | 'other';

export interface Payment {
  id: ID;
  reservationId: ID;
  date: ISODate;
  amount: number;
  currency: Currency;
  method: PaymentMethod;
  note: string;
}

export type BenefitCategory = 'gastro' | 'wine' | 'cafe' | 'bar' | 'tours' | 'transport' | 'wellness' | 'shopping' | 'other';
export const BENEFIT_CATEGORIES: BenefitCategory[] = ['gastro', 'wine', 'cafe', 'bar', 'tours', 'transport', 'wellness', 'shopping', 'other'];

/** Convenio con un comercio: un beneficio para los huéspedes de RGM. Se muestra en rgmexperiences.com/beneficios. */
export interface Benefit {
  id: ID;
  name: string;
  category: BenefitCategory;
  /** Lo que obtiene el huésped, corto: "15 % de descuento", "Copa de bienvenida". */
  benefit: string;
  benefitEn?: string;
  benefitPt?: string;
  /** Días, horarios, límites ("De lunes a jueves, hasta 4 personas"). */
  conditions: string;
  conditionsEn?: string;
  conditionsPt?: string;
  address: string;
  /** Links públicos (https): Google Maps, web o Instagram, logo. */
  mapsUrl?: string;
  link?: string;
  logo?: string;
  active: boolean;
  /** Orden en la página (menor primero). */
  order?: number;
  updatedAt?: string;
}

export type ExpenseCategory = 'cleaning' | 'laundry' | 'maintenance' | 'utilities' | 'supplies' | 'other';
export const EXPENSE_CATEGORIES: ExpenseCategory[] = ['cleaning', 'laundry', 'maintenance', 'utilities', 'supplies', 'other'];

export interface Expense {
  id: ID;
  /** null = gasto general, no asignado a un departamento. */
  propertyId: ID | null;
  date: ISODate;
  category: ExpenseCategory;
  description: string;
  amount: number;
  currency: Currency;
  paid: boolean;
}

/* ---------- Experiencias (excursiones, actividades y servicios que se venden aparte del alojamiento) ---------- */

export type ExperienceCategory = 'wine' | 'mountain' | 'adventure' | 'service';
export const EXPERIENCE_CATEGORIES: ExperienceCategory[] = ['wine', 'mountain', 'adventure', 'service'];
/** Cómo se cobra: por persona, por grupo/salida (traslados) o por día (autos). */
export type ExperienceUnit = 'person' | 'group' | 'day';

/** Variante con precio propio (ej.: Cacheuta con entrada, con almuerzo o día de hotel). */
export interface ExperienceOption { id: ID; name: string; price: number }

/** Producto del catálogo. El precio es de lista; en cada venta se puede ajustar. 0 = a convenir. */
export interface Experience {
  id: ID;
  name: string;
  category: ExperienceCategory;
  description: string;
  unit: ExperienceUnit;
  currency: Currency;
  price: number;
  options: ExperienceOption[];
  active: boolean;
}

/** Pendiente = todavía no confirmada (no suma ingresos). Confirmada y Realizada suman; en Dashboard y Finanzas sólo Realizada. */
export type ExperienceSaleStatus = 'pending' | 'confirmed' | 'done' | 'cancelled';

export interface ExperienceSale {
  id: ID;
  experienceId: ID;
  optionId: ID | null;
  /** Nombre de la experiencia (y variante) al momento de la venta, por si después cambia el catálogo. */
  label: string;
  /** Fecha de la salida. Define en qué mes cuenta el ingreso. */
  date: ISODate;
  /** Personas, salidas o días, según la unidad. */
  quantity: number;
  unitPrice: number;
  total: number;
  currency: Currency;
  /** Lo que costó esta venta (bodega, guía, chofer, entradas…). La ganancia es total − costo. */
  cost: number;
  status: ExperienceSaleStatus;
  /** Venta a un huésped: reserva de alojamiento vinculada. */
  reservationId: ID | null;
  /** Venta a alguien que no se aloja con nosotros. */
  customerName: string;
  customerPhone: string;
  /** Cuánto se cobró hasta ahora. */
  paid: number;
  paymentMethod: PaymentMethod;
  notes: string;
  createdAt: ISODateTime;
}

export type BlockType = 'maintenance' | 'owner' | 'other';

export interface CalendarBlock {
  id: ID;
  propertyId: ID;
  start: ISODate;
  /** Exclusivo. */
  end: ISODate;
  type: BlockType;
  reason: string;
}

/** Excepción de tarifa para una fecha puntual. Lo que no esté definido se hereda de la propiedad. */
export interface Rate {
  propertyId: ID;
  date: ISODate;
  price?: number;
  minStay?: number;
  /** Cerrado para la venta en Beds24 (0 unidades): esa noche no se reserva ni en la web ni en los canales. */
  closed?: boolean;
}

export interface Season {
  id: ID;
  name: string;
  type: 'high' | 'low';
  start: ISODate;
  /** Exclusivo. */
  end: ISODate;
  /** Ajuste en % sobre el precio base (positivo o negativo). */
  adjustPct: number;
}

export type TaskType = 'cleaning' | 'maintenance';
export type TaskStatus = 'pending' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'normal' | 'high';

export interface Task {
  id: ID;
  propertyId: ID;
  type: TaskType;
  date: ISODate;
  assignee: string;
  status: TaskStatus;
  priority: TaskPriority;
  comments: string;
  /** Reserva cuyo check-out generó la limpieza. */
  reservationId?: ID;
}

export type ChannelStatus = 'pending_integration' | 'pending_config' | 'demo' | 'active' | 'connected' | 'error';

export interface Channel {
  id: ChannelId | 'beds24';
  name: string;
  description: string;
  status: ChannelStatus;
  /** Sólo existe cuando hay una conexión real. */
  lastSyncAt?: ISODateTime;
}

export interface SyncLogEntry {
  id: ID;
  at: ISODateTime;
  scope: 'reservations' | 'availability' | 'rates' | 'messages';
  result: 'ok' | 'error';
  detail: string;
}

export interface SyncStatus {
  channelId: Channel['id'];
  state: 'never' | 'idle' | 'syncing' | 'error';
  lastSyncAt?: ISODateTime;
  log: SyncLogEntry[];
  errors: SyncLogEntry[];
}

export interface Message {
  id: ID;
  at: ISODateTime;
  from: 'guest' | 'host';
  text: string;
  /** true = respuesta guardada sólo en este navegador; no se envió a ningún canal. */
  simulated?: boolean;
}

export interface Conversation {
  id: ID;
  guestId: ID;
  propertyId: ID;
  reservationId?: ID;
  channel: ChannelId;
  unread: boolean;
  messages: Message[];
}

export interface MessageTemplate {
  id: ID;
  name: string;
  text: string;
}

export type UserRole = 'admin' | 'operator' | 'cleaning' | 'partner';

export interface AdminUser {
  id: ID;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
}

export interface Settings {
  business: { name: string; legalName: string; email: string; phone: string; address: string; website: string };
  general: { language: 'es-AR'; dateFormat: 'dd/MM/yyyy'; weekStart: 'monday' | 'sunday'; defaultCalendarDays: 7 | 14 | 30 };
  currency: {
    /** Moneda en la que se muestran los indicadores. */
    reporting: Currency;
    /** Si es true, los importes en la otra moneda se convierten con `demoRate`. Si es false, se excluyen. */
    convert: boolean;
    /** Tipo de cambio FICTICIO: cuántos ARS equivalen a 1 USD. */
    demoRate: number;
  };
  timezone: string;
  notifications: { newReservation: boolean; cancellation: boolean; pendingPayment: boolean; checkInToday: boolean; cleaningPending: boolean; newMessage: boolean };
  policies: { depositPct: number; cancellationDays: number; checkInTime: string; checkOutTime: string; houseRules: string };
  /** Comisiones FICTICIAS por canal (en %), sólo para que la demo tenga números. */
  demoChannelFees: Record<ChannelId, number>;
  users: AdminUser[];
  staff: string[];
}

/** Estado completo de la demo (lo que se guarda en el navegador). */
export interface Dataset {
  properties: Property[];
  guests: Guest[];
  reservations: Reservation[];
  payments: Payment[];
  expenses: Expense[];
  blocks: CalendarBlock[];
  rates: Rate[];
  seasons: Season[];
  tasks: Task[];
  conversations: Conversation[];
  templates: MessageTemplate[];
  channels: Channel[];
  sync: SyncStatus[];
  settings: Settings;
  experiences: Experience[];
  experienceSales: ExperienceSale[];
  benefits: Benefit[];
}
