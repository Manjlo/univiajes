// Capa de datos de UniViajes.
// Con VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY usa Supabase (datos compartidos entre usuarios).
// Sin esas variables funciona en "modo local": guarda todo en el navegador con los datos de demostración.
import { createClient } from '@supabase/supabase-js';
import { CONDUCTORES, VIAJES_BASE, puntoDetalle } from './data.jsx';

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const remote = Boolean(URL && KEY);
const sb = remote ? createClient(URL, KEY) : null;

/* ───────────── Sesión (solo identifica al estudiante en este dispositivo) ───────────── */

const SESSION_KEY = 'univiajes-session-v2';
export const session = {
  get() { try { return localStorage.getItem(SESSION_KEY); } catch (e) { return null; } },
  set(id) { try { localStorage.setItem(SESSION_KEY, id); } catch (e) { /* */ } },
  clear() { try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* */ } },
};

/* ───────────── Conversión entre la app (camelCase) y la base (snake_case) ───────────── */

const fromStudent = (r) => ({
  id: r.id, nombre: r.nombre, codigo: r.codigo || '', correo: r.correo || '', programa: r.programa,
  semestre: Number(r.semestre), residencia: r.residencia, barrio: r.barrio || '', telefono: r.telefono || '',
  rating: Number(r.rating), viajes: r.viajes_realizados, color: r.color, bio: r.bio || '',
  carnetVerificado: r.carnet_verificado, esDemo: r.es_demo,
});
const toStudent = (s) => ({
  nombre: s.nombre, codigo: s.codigo || null, correo: s.correo || null, programa: s.programa,
  semestre: Number(s.semestre), residencia: s.residencia, barrio: s.barrio || null, telefono: s.telefono || null,
  carnet_verificado: Boolean(s.carnetVerificado),
});

const fromTrip = (r) => ({
  id: r.id, driverId: r.conductor_id, origen: r.origen, date: r.fecha || undefined, days: r.dias || undefined,
  hora: String(r.hora).slice(0, 5), punto: r.punto, puntoDetalle: r.punto_detalle || '',
  vehiculo: { marca: r.vehiculo_marca, modelo: r.vehiculo_modelo, color: r.vehiculo_color || '', placa: r.vehiculo_placa || '' },
  puestosTotal: r.puestos_total, puestos: r.puestos, aporte: r.aporte, comentarios: r.comentarios || '',
  createdAt: new Date(r.created_at).getTime(),
});
const toTrip = (t) => ({
  conductor_id: t.driverId, origen: t.origen || 'Palmira', fecha: t.date || null, dias: t.days || null,
  hora: t.hora, punto: t.punto, punto_detalle: t.puntoDetalle || puntoDetalle(t.punto) || null,
  vehiculo_marca: t.vehiculo.marca, vehiculo_modelo: t.vehiculo.modelo, vehiculo_color: t.vehiculo.color || null, vehiculo_placa: t.vehiculo.placa || null,
  puestos_total: t.puestosTotal, puestos: t.puestos, aporte: Number(t.aporte), comentarios: t.comentarios || null,
});

const fromReq = (r) => ({
  id: r.id, tripId: r.viaje_id, pasajeroId: r.pasajero_id, date: r.fecha, seats: r.puestos,
  message: r.mensaje || '', status: r.estado, createdAt: new Date(r.created_at).getTime(),
});
const toReq = (s) => ({ viaje_id: s.tripId, pasajero_id: s.pasajeroId, fecha: s.date, puestos: s.seats, mensaje: s.message || null, estado: s.status || 'pendiente' });

// Mensajes de error comprensibles
function explain(error) {
  const m = error?.message || '';
  if (m.includes('CUPOS_INSUFICIENTES')) return 'Ya no quedan puestos suficientes en este viaje.';
  if (error?.code === '23505') return 'Ya tienes una solicitud para este viaje en esa fecha.';
  if (m.includes('Failed to fetch')) return 'No hay conexión con el servidor. Revisa tu internet.';
  return 'No se pudo guardar. Intenta de nuevo.';
}
async function run(q) {
  const { data, error } = await q;
  if (error) { console.error(error); throw new Error(explain(error)); }
  return data;
}

/* ───────────── Supabase ───────────── */

const supabaseApi = {
  async loadAll() {
    const [e, v, s] = await Promise.all([
      run(sb.from('estudiantes').select('*')),
      run(sb.from('viajes').select('*').order('hora')),
      run(sb.from('solicitudes').select('*')),
    ]);
    return { estudiantes: e.map(fromStudent), viajes: v.map(fromTrip), solicitudes: s.map(fromReq) };
  },
  async addStudent(s) {
    // Sin autenticación real: el correo identifica al estudiante, así puede volver a entrar desde otro dispositivo.
    const row = await run(sb.from('estudiantes').upsert(toStudent(s), { onConflict: 'correo' }).select().single());
    return fromStudent(row);
  },
  async addTrip(t) { return fromTrip(await run(sb.from('viajes').insert(toTrip(t)).select().single())); },
  async deleteTrip(id) { await run(sb.from('viajes').delete().eq('id', id)); },
  async addRequest(r) { return fromReq(await run(sb.from('solicitudes').insert(toReq(r)).select().single())); },
  async updateRequest(id, patch) { await run(sb.from('solicitudes').update({ estado: patch.status }).eq('id', id)); },
  async deleteRequest(id) { await run(sb.from('solicitudes').delete().eq('id', id)); },
  subscribe(onChange) {
    const ch = sb.channel('univiajes-cambios')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'viajes' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'solicitudes' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'estudiantes' }, onChange)
      .subscribe();
    return () => { sb.removeChannel(ch); };
  },
  async resetLocal() { /* en modo Supabase solo se cierra la sesión */ },
};

/* ───────────── Modo local (navegador) ───────────── */

const LOCAL_KEY = 'univiajes-local-db-v2';
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2));
function seed() {
  return {
    estudiantes: CONDUCTORES.map((d) => ({ ...d, residencia: 'Palmira', carnetVerificado: true, esDemo: true })),
    viajes: VIAJES_BASE.map((t) => ({ ...t, origen: 'Palmira', createdAt: 0 })),
    solicitudes: [],
  };
}
function readLocal() {
  try { const raw = localStorage.getItem(LOCAL_KEY); if (raw) return JSON.parse(raw); } catch (e) { /* */ }
  return seed();
}
function writeLocal(db) { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(db)); } catch (e) { /* */ } }
function mutate(fn) { const db = readLocal(); const out = fn(db); writeLocal(db); return out; }

const localApi = {
  async loadAll() { return readLocal(); },
  async addStudent(s) {
    return mutate((db) => {
      const found = s.correo && db.estudiantes.find((x) => x.correo === s.correo);
      const base = { rating: 5.0, viajes: 0, color: '#C8102E', bio: 'Conductor nuevo en UniViajes.', esDemo: false };
      if (found) { Object.assign(found, s); return found; }
      const row = { ...base, ...s, id: uid() };
      db.estudiantes.push(row);
      return row;
    });
  },
  async addTrip(t) { return mutate((db) => { const row = { ...t, id: uid(), createdAt: Date.now() }; db.viajes.push(row); return row; }); },
  async deleteTrip(id) {
    mutate((db) => { db.viajes = db.viajes.filter((t) => t.id !== id); db.solicitudes = db.solicitudes.filter((s) => s.tripId !== id); });
  },
  async addRequest(r) {
    return mutate((db) => {
      if (db.solicitudes.some((s) => s.tripId === r.tripId && s.pasajeroId === r.pasajeroId && s.date === r.date)) throw new Error('Ya tienes una solicitud para este viaje en esa fecha.');
      const trip = db.viajes.find((t) => t.id === r.tripId);
      const usados = db.solicitudes.filter((s) => s.tripId === r.tripId && s.date === r.date && s.status !== 'rechazada').reduce((a, s) => a + s.seats, 0);
      if (!trip || usados + r.seats > trip.puestos) throw new Error('Ya no quedan puestos suficientes en este viaje.');
      const row = { ...r, id: uid(), status: 'pendiente', createdAt: Date.now() };
      db.solicitudes.push(row);
      return row;
    });
  },
  async updateRequest(id, patch) { mutate((db) => { const s = db.solicitudes.find((x) => x.id === id); if (s) Object.assign(s, patch); }); },
  async deleteRequest(id) { mutate((db) => { db.solicitudes = db.solicitudes.filter((s) => s.id !== id); }); },
  subscribe(onChange) {
    const h = (e) => { if (e.key === LOCAL_KEY) onChange(); };
    window.addEventListener('storage', h);
    return () => window.removeEventListener('storage', h);
  },
  async resetLocal() { try { localStorage.removeItem(LOCAL_KEY); } catch (e) { /* */ } },
};

export const api = remote ? supabaseApi : localApi;
