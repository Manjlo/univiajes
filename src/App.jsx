import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, Plus, Home, User, Car, ArrowRight, ArrowLeft, ShieldCheck, Users, Wallet, Clock, Calendar,
  MapPin, Check, BadgeCheck, Loader2, Mail, GraduationCap, Phone, Minus, SlidersHorizontal, Send,
  MessageCircle, RotateCcw, Sparkles, Route, CalendarClock, Hourglass, ChevronRight, X, Info, Flag, IdCard, Camera, ScanLine, LogOut, WifiOff,
} from 'lucide-react';
import {
  PUNTOS, PROGRAMAS, ORIGENES, DEMO_USER, DESTINO, DESTINO_DETALLE,
  fmtCOP, fmtHora, toMin, fmtFecha, fmtFechaCorta, parseISO, isoDate, nextSchoolDay, puntoNombre, puntoDetalle, coincidencia, DIAS,
} from './data.jsx';
import { Logo, Avatar, Rating, DemoTag, Toast, Modal, RouteLine, SeatDots, MatchBadge, TripCard, EmptyState, HeroArt } from './ui.jsx';
import { api, remote, session } from './db.js';

/* ───────────────────────── Rutas ───────────────────────── */

const VIEWS = ['inicio', 'registro', 'panel', 'buscar', 'publicar', 'perfil'];
const PRIVATE = ['panel', 'publicar', 'perfil'];

function readHash() {
  const h = (location.hash || '').replace('#', '');
  if (h.startsWith('viaje-')) return h;
  return VIEWS.includes(h) ? h : 'inicio';
}

/* ───────────────────────── App ───────────────────────── */

const EMPTY = { estudiantes: [], viajes: [], solicitudes: [] };

export default function App() {
  const [data, setData] = useState(EMPTY);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [userId, setUserId] = useState(session.get);
  const [view, setView] = useState(readHash);
  const [toast, setToast] = useState(null);
  const [intent, setIntent] = useState(null);
  const [search, setSearch] = useState({ date: nextSchoolDay(), hora: '06:30', puestos: 1, searched: false, highlight: null });

  const notify = useCallback((title, body) => setToast({ id: Date.now(), title, body }), []);

  const refresh = useCallback(async () => {
    try { setData(await api.loadAll()); setStatus('ready'); } catch (e) { setStatus((s) => (s === 'ready' ? s : 'error')); }
  }, []);

  useEffect(() => { refresh(); return api.subscribe(() => refresh()); }, [refresh]);

  useEffect(() => {
    const onHash = () => { setView(readHash()); window.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const user = useMemo(() => (userId ? data.estudiantes.find((e) => e.id === userId) || null : null), [userId, data.estudiantes]);
  // Si la sesión apunta a un estudiante que ya no existe en la base, se cierra
  useEffect(() => { if (status === 'ready' && userId && !user) { session.clear(); setUserId(null); } }, [status, userId, user]);

  const misViajes = useMemo(() => (user ? data.viajes.filter((t) => t.driverId === user.id && t.date) : []), [data.viajes, user]);
  const misSolicitudes = useMemo(() => (user ? data.solicitudes.filter((s) => s.pasajeroId === user.id) : []), [data.solicitudes, user]);
  const state = { user, misViajes, solicitudes: misSolicitudes };

  const go = useCallback((v) => {
    if (PRIVATE.includes(v) && !user) { setIntent(v); v = 'registro'; }
    if (location.hash === '#' + v) { setView(v); window.scrollTo({ top: 0 }); } else location.hash = v;
  }, [user]);

  // Si alguien entra directo a una vista privada sin registro
  useEffect(() => { if (status === 'ready' && PRIVATE.includes(view) && !user) { setIntent(view); location.hash = 'registro'; } }, [status, view, user]);

  const allTrips = data.viajes;
  const driverOf = useCallback((t) => data.estudiantes.find((d) => d.id === t.driverId) || { nombre: 'Estudiante', programa: '', semestre: 1, rating: 5, viajes: 0, color: '#8A8A8A', barrio: '', bio: '' }, [data.estudiantes]);
  const libresDe = useCallback((t, date) => {
    const reservados = data.solicitudes.filter((s) => s.tripId === t.id && s.date === date && s.status !== 'rechazada').reduce((a, s) => a + s.seats, 0);
    return Math.max(0, t.puestos - reservados);
  }, [data.solicitudes]);

  // Acciones: escriben en la base y luego recargan los datos
  const actions = useMemo(() => {
    const wrap = (fn) => async (...args) => {
      try { const r = await fn(...args); await refresh(); return r; } catch (e) { notify('No se pudo completar', e.message); throw e; }
    };
    return {
      register: async (f) => {
        try {
          const st = await api.addStudent(f);
          await refresh(); // primero cargar al estudiante, luego abrir la sesión
          session.set(st.id); setUserId(st.id);
          return st;
        } catch (e) { notify('No se pudo completar', e.message); throw e; }
      },
      publishTrip: wrap((t) => api.addTrip(t)),
      removeTrip: wrap((id) => api.deleteTrip(id)),
      requestSeat: wrap((r) => api.addRequest(r)),
      cancelRequest: wrap((id) => api.deleteRequest(id)),
      acceptRequest: wrap((id) => api.updateRequest(id, { status: 'aceptada' })),
      logout: async () => { await api.resetLocal(); session.clear(); setUserId(null); await refresh(); location.hash = 'inicio'; },
    };
  }, [refresh, notify]);

  // Aceptación simulada: el conductor de demostración "responde" a los pocos segundos
  const timers = useRef({});
  useEffect(() => {
    misSolicitudes.filter((s) => s.status === 'pendiente' && !timers.current[s.id]).forEach((s) => {
      const t = allTrips.find((x) => x.id === s.tripId);
      const d = t && driverOf(t);
      if (!d || !d.esDemo) return; // los conductores reales responden por sí mismos
      const wait = Math.max(800, 6000 - (Date.now() - s.createdAt));
      timers.current[s.id] = setTimeout(async () => {
        try { await actions.acceptRequest(s.id); notify(`${d.nombre.split(' ')[0]} aceptó tu solicitud`, 'Respuesta simulada para la demostración.'); } catch (e) { /* */ }
      }, wait);
    });
  }, [misSolicitudes, allTrips, driverOf, notify, actions]);

  if (status !== 'ready') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface px-6 text-center">
        <Logo />
        {status === 'loading' ? (
          <p className="flex items-center gap-2 text-sm text-ink-500"><Loader2 size={17} className="animate-spin text-brand" /> Cargando viajes…</p>
        ) : (
          <>
            <p className="flex items-center gap-2 text-sm text-ink-700"><WifiOff size={17} className="text-brand" /> No pudimos conectar con el servidor.</p>
            <button onClick={() => { setStatus('loading'); refresh(); }} className="btn-primary !py-2.5 text-sm">Reintentar</button>
          </>
        )}
      </div>
    );
  }

  const ctx = { state, actions, go, notify, search, setSearch, allTrips, driverOf, libresDe, intent, setIntent, estudiantes: data.estudiantes, totalSolicitudes: data.solicitudes.length };

  let screen;
  if (view.startsWith('viaje-')) screen = <TripDetail ctx={ctx} id={view.slice(6)} />;
  else if (view === 'registro') screen = <Register ctx={ctx} />;
  else if (view === 'panel' && user) screen = <Dashboard ctx={ctx} />;
  else if (view === 'buscar') screen = <SearchScreen ctx={ctx} />;
  else if (view === 'publicar' && user) screen = <Publish ctx={ctx} />;
  else if (view === 'perfil' && user) screen = <Profile ctx={ctx} />;
  else screen = <Welcome ctx={ctx} />;

  const base = view.startsWith('viaje-') ? 'buscar' : view;

  return (
    <div className="min-h-screen bg-surface pb-28 md:pb-12">
      <Header ctx={ctx} active={base} />
      <main key={view} className="mx-auto max-w-6xl animate-fadeUp gutter">{screen}</main>
      <BottomNav ctx={ctx} active={base} />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

/* ───────────────────────── Navegación ───────────────────────── */

const NAV = [
  { id: 'panel', label: 'Inicio', icon: Home },
  { id: 'buscar', label: 'Buscar', icon: Search },
  { id: 'publicar', label: 'Publicar', icon: Plus },
  { id: 'perfil', label: 'Perfil', icon: User },
];

function Header({ ctx, active }) {
  const { state, go } = ctx;
  return (
    <header className="sticky z-30 border-b border-line/70 bg-white/85 backdrop-blur-md" style={{ top: 'env(safe-area-inset-top, 0px)' }}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 gutter">
        <button onClick={() => go(state.user ? 'panel' : 'inicio')} aria-label="Ir al inicio"><Logo /></button>
        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <button key={n.id} onClick={() => go(n.id)} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${active === n.id ? 'bg-mint-200 text-brand' : 'text-ink-500 hover:bg-surface hover:text-ink'}`}>
              <n.icon size={16} /> {n.label}
            </button>
          ))}
        </nav>
        {state.user ? (
          <button onClick={() => go('perfil')} className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-1 transition hover:bg-surface md:pr-3" aria-label="Mi perfil">
            <Avatar name={state.user.nombre} color="#C8102E" size={36} />
            <span className="hidden text-sm font-bold text-ink lg:block">{state.user.nombre.split(' ')[0]}</span>
          </button>
        ) : (
          <button onClick={() => go('registro')} className="btn-primary !px-4 !py-2.5 text-sm">Registrarme</button>
        )}
      </div>
    </header>
  );
}

function BottomNav({ ctx, active }) {
  if (!ctx.state.user) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur-md md:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <div className="mx-auto grid max-w-md grid-cols-4 gutter">
        {NAV.map((n) => (
          <button key={n.id} onClick={() => ctx.go(n.id)} className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold transition ${active === n.id ? 'text-brand' : 'text-ink-400'}`}>
            <span className={`flex h-8 w-12 items-center justify-center rounded-full transition ${active === n.id ? 'bg-mint-200' : ''}`}><n.icon size={19} /></span>
            {n.label}
          </button>
        ))}
      </div>
    </nav>
  );
}

function BackButton({ onClick, label = 'Volver' }) {
  return (
    <button onClick={onClick} className="mb-4 inline-flex items-center gap-1.5 rounded-full py-1.5 pr-3 text-sm font-bold text-ink-500 transition hover:text-brand">
      <ArrowLeft size={17} /> {label}
    </button>
  );
}

/* ───────────────────────── A. Bienvenida ───────────────────────── */

function Welcome({ ctx }) {
  const { go, state, allTrips } = ctx;
  const conductores = [...new Map(allTrips.map((t) => [t.driverId, ctx.driverOf(t)])).values()];
  const horas = allTrips.map((t) => t.hora).sort();
  const benefits = [
    { icon: GraduationCap, t: 'Comunidad universitaria', d: 'Solo estudiantes de Univalle con correo institucional. Sabes con quién viajas: programa, semestre y reputación.' },
    { icon: Route, t: 'Viajes compartidos', d: 'Encuentra quién sale de Palmira a tu misma hora y evita el transbordo entre el intermunicipal y el MIO.' },
    { icon: Wallet, t: 'Ahorro en gastos', d: 'Cada pasajero aporta para gasolina y peajes. El conductor recupera costos y tú viajas sentado.' },
  ];
  return (
    <div className="flex flex-col gap-14 pt-6 sm:gap-20 sm:pt-12">
      <section className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[12px] font-bold text-brand shadow-card">
            <span className="h-2 w-2 rounded-full bg-brand-600" /> Palmira → Univalle Meléndez
          </span>
          <h1 className="mt-5 font-display text-[40px] font-extrabold leading-[1.02] tracking-tight text-brand sm:text-[58px]">
            Tu camino a la universidad, en compañía
          </h1>
          <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-ink-700">
            Conecta con estudiantes que realizan tu misma ruta y comparte el viaje hasta Univalle.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button onClick={() => go('buscar')} className="btn-primary"><Search size={18} /> Buscar un viaje</button>
            <button onClick={() => go('publicar')} className="btn-ghost"><Car size={18} /> Publicar mi vehículo</button>
          </div>
          <div className="mt-8 flex items-center gap-3">
            <div className="flex -space-x-2.5">
              {conductores.slice(0, 5).map((d) => <Avatar key={d.id} name={d.nombre} color={d.color} size={34} ring />)}
            </div>
            <p className="text-[13px] text-ink-500"><span className="font-bold text-ink">{conductores.length} {conductores.length === 1 ? 'conductor' : 'conductores'}</span> {horas.length ? <>salen de Palmira entre las {fmtHora(horas[0])} y las {fmtHora(horas[horas.length - 1])}</> : 'comparten viajes desde Palmira'}</p>
          </div>
        </div>
        <div className="relative min-w-0">
          <div className="overflow-hidden rounded-[28px] shadow-lift"><HeroArt /></div>
          <div className="absolute -bottom-6 left-4 right-4 mx-auto max-w-[330px] rounded-2xl bg-white p-3.5 shadow-lift sm:left-auto sm:right-6">
            <div className="flex items-center gap-3">
              <Avatar name="Laura Martínez" color="#2B2B2B" size={38} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">Laura · Ing. de Sistemas</p>
                <p className="text-[12px] text-ink-500">Parque Bolívar · 6:30 a. m.</p>
              </div>
              <span className="rounded-full bg-mint-200 px-2 py-1 text-[11px] font-bold text-brand">3 puestos</span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {benefits.map((b) => (
          <div key={b.t} className="card p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint-200 text-brand"><b.icon size={22} /></span>
            <h3 className="mt-4 font-display text-lg font-bold">{b.t}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{b.d}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-8 rounded-[28px] bg-brand-950 p-6 text-white sm:p-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="font-display text-3xl font-extrabold leading-tight">Así funciona</h2>
          <p className="mt-3 max-w-sm text-white/70">Tres pasos para dejar de viajar de pie en la ruta Palmira–Cali.</p>
          <button onClick={() => go(state.user ? 'buscar' : 'registro')} className="btn mt-6 bg-white text-brand hover:bg-mint-100">
            {state.user ? 'Buscar viajes' : 'Crear mi cuenta'} <ArrowRight size={18} />
          </button>
        </div>
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            ['Regístrate', 'Con tu correo @correounivalle.edu.co, programa y semestre.'],
            ['Busca tu horario', 'Elige fecha y hora de salida. Te mostramos quién coincide.'],
            ['Solicita tu puesto', 'El conductor confirma y acuerdan el punto de encuentro.'],
          ].map(([t, d], i) => (
            <li key={t} className="rounded-2xl bg-white/[.07] p-5 ring-1 ring-white/10">
              <span className="font-display text-sm font-bold text-brand-600">Paso {i + 1}</span>
              <p className="mt-2 font-display text-lg font-bold">{t}</p>
              <p className="mt-1 text-sm text-white/65">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="flex flex-col items-start justify-between gap-3 border-t border-line pt-6 text-[13px] text-ink-500 sm:flex-row sm:items-center">
        <span className="flex items-center gap-2"><ShieldCheck size={16} className="text-brand" /> Pensado para la comunidad de la Universidad del Valle.</span>
        <span>Prototipo académico de innovación · Datos ficticios</span>
      </footer>
    </div>
  );
}

/* ───────────────────────── B. Registro ───────────────────────── */

function Register({ ctx }) {
  const { state, actions, go, notify, intent, setIntent } = ctx;
  const [f, setF] = useState({ nombre: '', codigo: '', correo: '', programa: '', semestre: '', residencia: 'Palmira', barrio: '', telefono: '' });
  const [errors, setErrors] = useState({});
  const [phase, setPhase] = useState('carnet'); // carnet | form | verifying | done
  const [carnet, setCarnet] = useState(null); // { img, leidos: [campos] }

  if (state.user && phase === 'carnet') {
    return (
      <div className="mx-auto max-w-md pt-10">
        <EmptyState icon={BadgeCheck} title={`Ya estás registrado, ${state.user.nombre.split(' ')[0]}`} body="Tu cuenta está activa en este dispositivo.">
          <button onClick={() => go('panel')} className="btn-primary">Ir a mi panel</button>
        </EmptyState>
      </div>
    );
  }

  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); if (errors[k]) setErrors({ ...errors, [k]: null }); };

  const validate = () => {
    const e = {};
    if (!/^\d{9}$/.test(f.codigo.replace(/\s/g, ''))) e.codigo = 'El código estudiantil tiene 9 dígitos, por ejemplo 202410457.';
    if (f.nombre.trim().split(/\s+/).length < 2) e.nombre = 'Escribe tu nombre y al menos un apellido.';
    if (!/^[^\s@]+@correounivalle\.edu\.co$/i.test(f.correo.trim())) e.correo = 'Usa tu correo institucional, que termina en @correounivalle.edu.co.';
    if (!f.programa) e.programa = 'Elige tu programa académico.';
    if (!f.semestre) e.semestre = 'Elige tu semestre.';
    if (!f.residencia) e.residencia = 'Indica dónde vives.';
    if (f.telefono.replace(/\D/g, '').length < 10) e.telefono = 'El número debe tener 10 dígitos.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setPhase('verifying');
    const espera = new Promise((r) => setTimeout(r, 2200));
    const datos = { ...f, codigo: f.codigo.replace(/\s/g, ''), nombre: f.nombre.trim(), correo: f.correo.trim().toLowerCase(), carnetVerificado: Boolean(carnet) };
    Promise.all([actions.register(datos), espera]).then(() => setPhase('done')).catch(() => setPhase('form'));
  };

  const finish = () => {
    notify('Cuenta creada', `Bienvenida a UniViajes, ${f.nombre.trim().split(' ')[0]}.`);
    const dest = intent || 'panel';
    setIntent(null);
    setTimeout(() => { location.hash = dest; }, 0);
  };

  if (phase === 'carnet') {
    return (
      <CarnetStep intent={intent} onBack={() => go('inicio')}
        onDone={(c) => { setCarnet(c); setF((x) => ({ ...x, ...c.datos })); setPhase('form'); window.scrollTo({ top: 0 }); }} />
    );
  }

  if (phase !== 'form') {
    return (
      <div className="mx-auto max-w-md pt-10">
        <div className="card flex flex-col items-center px-6 py-10 text-center">
          {phase === 'verifying' ? (
            <>
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-mint-100 text-brand"><Loader2 size={30} className="animate-spin" /></span>
              <p className="mt-5 font-display text-xl font-bold">Verificando correo institucional</p>
              <p className="mt-1.5 text-sm text-ink-500">{f.correo}</p>
              <div className="mt-6 w-full max-w-xs space-y-2.5 text-left text-sm">
                <p className="flex items-center gap-2 text-ink-700"><Check size={16} className="text-brand-600" /> Dominio @correounivalle.edu.co</p>
                <p className="flex items-center gap-2 text-ink-700"><Check size={16} className="text-brand-600" /> Carnet estudiantil vigente</p>
                <p className="flex items-center gap-2 text-ink-700"><Check size={16} className="text-brand-600" /> Programa de pregrado</p>
                <p className="flex items-center gap-2 text-ink-400"><Loader2 size={16} className="animate-spin" /> Comunidad Palmira–Meléndez</p>
              </div>
            </>
          ) : (
            <>
              <span className="flex h-16 w-16 animate-pop items-center justify-center rounded-full bg-brand text-white"><BadgeCheck size={32} /></span>
              <p className="mt-5 font-display text-2xl font-bold">¡Estudiante verificado!</p>
              <p className="mt-1.5 max-w-xs text-sm text-ink-500">Tu perfil ya muestra la insignia de comunidad Univalle.</p>
              <p className="mt-4 rounded-xl bg-surface px-3 py-2 text-[12px] text-ink-500">Verificación simulada: no se envió ningún código ni se consultó ningún sistema.</p>
              <button onClick={finish} className="btn-primary mt-6 w-full">Continuar <ArrowRight size={18} /></button>
            </>
          )}
        </div>
      </div>
    );
  }

  const Err = ({ k }) => (errors[k] ? <p className="mt-1.5 text-[12px] font-semibold text-red-700">{errors[k]}</p> : null);

  return (
    <div className="grid gap-8 pt-6 sm:pt-10 lg:grid-cols-[1fr_1.25fr]">
      <aside className="min-w-0">
        <BackButton onClick={() => setPhase('carnet')} label="Cambiar foto del carnet" />
        <StepTag n={2} />
        <h1 className="font-display text-[34px] font-extrabold leading-tight text-brand">Únete a la comunidad</h1>
        <p className="mt-3 max-w-md text-ink-700">UniViajes es exclusivo para estudiantes de pregrado de la Universidad del Valle. Tu perfil ayuda a que los demás sepan con quién comparten el viaje.</p>
        {intent && (
          <p className="mt-5 flex items-start gap-2 rounded-2xl bg-mint-100 p-4 text-sm text-brand">
            <Info size={17} className="mt-0.5 shrink-0" /> Regístrate para {intent === 'publicar' ? 'publicar tu vehículo' : intent === 'perfil' ? 'ver tu perfil' : intent.startsWith('viaje-') ? 'solicitar tu puesto' : 'continuar'}. Te llevamos allá al terminar.
          </p>
        )}
        <ul className="mt-6 space-y-3 text-sm text-ink-700">
          <li className="flex gap-3"><ShieldCheck size={19} className="shrink-0 text-brand-600" /> Verificación con carnet y correo institucional (simulada en este prototipo).</li>
          <li className="flex gap-3"><Users size={19} className="shrink-0 text-brand-600" /> Perfiles con programa, semestre y reputación.</li>
          <li className="flex gap-3"><Phone size={19} className="shrink-0 text-brand-600" /> Tu número solo se comparte con viajes confirmados.</li>
        </ul>
      </aside>

      <form onSubmit={submit} noValidate className="card min-w-0 p-5 sm:p-8">
        {carnet && (
          <div className="mb-6 flex items-center gap-4 rounded-2xl border border-mint-300 bg-mint-50 p-3.5">
            <img src={carnet.img} alt="Foto del carnet estudiantil" className="h-14 w-[88px] shrink-0 rounded-lg object-cover ring-1 ring-line" />
            <div className="min-w-0 text-sm">
              <p className="flex items-center gap-1.5 font-bold text-brand"><BadgeCheck size={16} /> Datos leídos del carnet</p>
              <p className="text-[12px] text-ink-500">Revisa los campos marcados y corrige lo que no coincida.</p>
            </div>
          </div>
        )}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Datos del estudiante</h2>
          <button type="button" onClick={() => { setF({ ...DEMO_USER, ...f, correo: DEMO_USER.correo, semestre: f.semestre || DEMO_USER.semestre, barrio: DEMO_USER.barrio, telefono: DEMO_USER.telefono }); setErrors({}); }} className="chip border-mint-300 bg-mint-50 text-brand hover:bg-mint-200">
            <Sparkles size={14} /> Autocompletar ejemplo
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="r-nombre">Nombre completo <FromCard on={carnet} k="nombre" /></label>
            <input id="r-nombre" className="field" placeholder="Ej. Mariana López Cárdenas" value={f.nombre} onChange={set('nombre')} autoComplete="off" />
            <Err k="nombre" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="r-codigo">Código estudiantil <FromCard on={carnet} k="codigo" /></label>
            <input id="r-codigo" inputMode="numeric" className="field tnum" placeholder="202410457" value={f.codigo} onChange={set('codigo')} />
            <Err k="codigo" />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="r-correo">Correo institucional</label>
            <div className="relative">
              <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
              <input id="r-correo" type="email" className="field pl-10" placeholder="nombre.apellido@correounivalle.edu.co" value={f.correo} onChange={set('correo')} autoComplete="off" />
            </div>
            <Err k="correo" />
          </div>
          <div>
            <label className="label" htmlFor="r-programa">Programa académico <FromCard on={carnet} k="programa" /></label>
            <select id="r-programa" className="field" value={f.programa} onChange={set('programa')}>
              <option value="">Selecciona…</option>
              {PROGRAMAS.map((p) => <option key={p}>{p}</option>)}
            </select>
            <Err k="programa" />
          </div>
          <div>
            <label className="label" htmlFor="r-semestre">Semestre</label>
            <select id="r-semestre" className="field" value={f.semestre} onChange={set('semestre')}>
              <option value="">Selecciona…</option>
              {Array.from({ length: 10 }).map((_, i) => <option key={i} value={i + 1}>{i + 1}.º semestre</option>)}
            </select>
            <Err k="semestre" />
          </div>
          <div>
            <label className="label" htmlFor="r-residencia">Lugar de residencia</label>
            <select id="r-residencia" className="field" value={f.residencia} onChange={set('residencia')}>
              {ORIGENES.map((o) => <option key={o}>{o}</option>)}
            </select>
            <Err k="residencia" />
          </div>
          <div>
            <label className="label" htmlFor="r-barrio">Barrio <span className="font-normal text-ink-400">(opcional)</span></label>
            <input id="r-barrio" className="field" placeholder="Ej. Barrio Versalles" value={f.barrio} onChange={set('barrio')} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="r-telefono">Número de contacto</label>
            <input id="r-telefono" inputMode="numeric" className="field" placeholder="300 000 0000" value={f.telefono} onChange={set('telefono')} />
            <p className="mt-1.5 text-[12px] text-ink-400">Usa un número ficticio: es una demostración.</p>
            <Err k="telefono" />
          </div>
        </div>
        <p className="mt-6 flex items-start gap-2 rounded-xl bg-surface p-3 text-[12px] text-ink-500">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-brand-600" /> No pedimos contraseña. La verificación institucional es una simulación visual y tus datos solo se guardan en este navegador.
        </p>
        <button type="submit" className="btn-primary mt-5 w-full">Verificar y crear cuenta <ArrowRight size={18} /></button>
      </form>
    </div>
  );
}

function StepTag({ n }) {
  return <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-ink-400">Paso {n} de 2 · {n === 1 ? 'Carnet estudiantil' : 'Datos y contacto'}</p>;
}

function FromCard({ on, k }) {
  if (!on || !on.leidos.includes(k)) return null;
  return <span className="ml-1 rounded-full bg-mint-200 px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-brand">Del carnet</span>;
}

// Reduce la foto para guardarla en el navegador sin ocupar mucho espacio
function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const w = Math.min(560, img.naturalWidth); const h = Math.round(img.naturalHeight * (w / img.naturalWidth));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.75));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('img')); };
    img.src = url;
  });
}

// Carnet de ejemplo genérico (no reproduce el diseño real del carnet)
const SAMPLE_CARNET = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="560" height="350" viewBox="0 0 560 350"><rect width="560" height="350" rx="22" fill="#fff"/><rect width="560" height="78" rx="22" fill="#C8102E"/><rect y="56" width="560" height="22" fill="#C8102E"/><text x="28" y="48" font-family="Arial" font-weight="700" font-size="22" fill="#fff">CARNET ESTUDIANTIL</text><text x="532" y="124" text-anchor="end" font-family="Arial" font-weight="700" font-size="13" fill="#C8102E" letter-spacing="2">EJEMPLO</text><rect x="28" y="104" width="130" height="160" rx="12" fill="#EFEFEF"/><circle cx="93" cy="160" r="30" fill="#BDBDBD"/><path d="M48 252c6-38 28-52 45-52s39 14 45 52z" fill="#BDBDBD"/><text x="184" y="124" font-family="Arial" font-size="13" fill="#8A8A8A">NOMBRE</text><text x="184" y="150" font-family="Arial" font-weight="700" font-size="22" fill="#111">MARIANA LÓPEZ CÁRDENAS</text><text x="184" y="186" font-family="Arial" font-size="13" fill="#8A8A8A">CÓDIGO</text><text x="184" y="210" font-family="Arial" font-weight="700" font-size="22" fill="#111">202410457</text><text x="184" y="246" font-family="Arial" font-size="13" fill="#8A8A8A">PROGRAMA</text><text x="184" y="270" font-family="Arial" font-weight="700" font-size="18" fill="#111">INGENIERÍA TOPOGRÁFICA</text><rect x="28" y="292" width="504" height="34" rx="6" fill="#141414"/><g fill="#fff">${Array.from({ length: 60 }).map((_, i) => `<rect x="${40 + i * 8}" y="298" width="${i % 3 ? 2 : 4}" height="22"/>`).join('')}</g></svg>`);

const CARNET_DATOS = { nombre: 'Mariana López Cárdenas', codigo: '202410457', programa: 'Ingeniería Topográfica' };

function CarnetStep({ intent, onBack, onDone }) {
  const [img, setImg] = useState(null);
  const [stage, setStage] = useState('idle'); // idle | reading | read
  const [error, setError] = useState('');
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  const load = async (file) => {
    setError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Sube una imagen (JPG o PNG) del frente de tu carnet.'); return; }
    if (file.size > 12 * 1024 * 1024) { setError('La foto pesa más de 12 MB. Prueba con una foto más liviana.'); return; }
    try { setImg(await shrinkImage(file)); setStage('idle'); } catch (e) { setError('No pudimos abrir esa imagen. Prueba con otra foto.'); }
  };

  const read = () => { setStage('reading'); setTimeout(() => setStage('read'), 2300); };

  const campos = [['Nombre', CARNET_DATOS.nombre], ['Código estudiantil', CARNET_DATOS.codigo], ['Programa', CARNET_DATOS.programa]];

  return (
    <div className="grid gap-8 pt-6 sm:pt-10 lg:grid-cols-[1fr_1.25fr]">
      <aside className="min-w-0">
        <BackButton onClick={onBack} />
        <StepTag n={1} />
        <h1 className="font-display text-[34px] font-extrabold leading-tight text-brand">Verifica que eres estudiante</h1>
        <p className="mt-3 max-w-md text-ink-700">Sube una foto del frente de tu carnet estudiantil de Univalle. Leemos tu nombre, código y programa para llenar el registro por ti.</p>
        {intent && (
          <p className="mt-5 flex items-start gap-2 rounded-2xl bg-mint-100 p-4 text-sm text-brand">
            <Info size={17} className="mt-0.5 shrink-0" /> Para {intent === 'publicar' ? 'publicar tu vehículo' : intent.startsWith('viaje-') ? 'solicitar un puesto' : 'continuar'} necesitas registrarte con tu carnet.
          </p>
        )}
        <ul className="mt-6 space-y-3 text-sm text-ink-700">
          <li className="flex gap-3"><Check size={19} className="shrink-0 text-brand-600" /> Buena luz y sin reflejos sobre el plástico.</li>
          <li className="flex gap-3"><Check size={19} className="shrink-0 text-brand-600" /> El carnet completo dentro de la foto, de frente.</li>
          <li className="flex gap-3"><ShieldCheck size={19} className="shrink-0 text-brand-600" /> Solo los conductores con viaje confirmado ven tu nombre y programa, nunca la foto del carnet.</li>
        </ul>
      </aside>

      <div className="card min-w-0 p-5 sm:p-8">
        <input ref={inputRef} id="r-carnet" type="file" accept="image/*" className="sr-only" onChange={(e) => { load(e.target.files?.[0]); e.target.value = ''; }} />
        {!img ? (
          <>
            <label htmlFor="r-carnet"
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); load(e.dataTransfer.files?.[0]); }}
              className={`flex aspect-[16/10] max-w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 text-center transition ${drag ? 'border-brand bg-mint-50' : 'border-ink-300 bg-surface hover:border-brand hover:bg-mint-50'}`}>
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-brand shadow-card"><IdCard size={28} /></span>
              <p className="mt-4 font-display text-lg font-bold">Sube la foto de tu carnet</p>
              <p className="mt-1 text-sm text-ink-500">Toca para tomar una foto o elegirla de tu galería, o arrástrala aquí</p>
              <span className="btn-primary mt-5 !py-2.5 text-sm"><Camera size={16} /> Elegir foto</span>
            </label>
            {error && <p className="mt-3 text-[13px] font-semibold text-red-700">{error}</p>}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <p className="text-[13px] text-ink-500">¿Estás presentando la demo sin carnet a la mano?</p>
              <button type="button" onClick={() => { setImg(SAMPLE_CARNET); setStage('idle'); setError(''); }} className="chip border-mint-300 bg-mint-50 text-brand hover:bg-mint-200"><Sparkles size={14} /> Usar carnet de ejemplo</button>
            </div>
          </>
        ) : (
          <>
            <div className="relative overflow-hidden rounded-2xl bg-ink">
              <img src={img} alt="Carnet estudiantil cargado" className="aspect-[16/10] w-full object-contain" />
              {stage === 'reading' && (
                <div className="pointer-events-none absolute inset-0 bg-brand/10">
                  <div className="absolute inset-x-0 h-16 animate-scan bg-gradient-to-b from-transparent via-brand-600/50 to-transparent" />
                  <span className="absolute inset-3 rounded-xl border-2 border-white/80" />
                </div>
              )}
              {stage === 'read' && <span className="absolute right-3 top-3 inline-flex animate-pop items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[12px] font-bold text-brand shadow-card"><Check size={13} strokeWidth={3} /> Leído</span>}
            </div>

            {stage === 'idle' && (
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button type="button" onClick={read} className="btn-primary flex-1"><ScanLine size={18} /> Leer datos del carnet</button>
                <button type="button" onClick={() => inputRef.current?.click()} className="btn-ghost"><RotateCcw size={16} /> Cambiar foto</button>
              </div>
            )}

            {stage === 'reading' && (
              <div className="mt-5 space-y-2.5" aria-live="polite">
                <p className="flex items-center gap-2 text-sm font-bold"><Loader2 size={17} className="animate-spin text-brand" /> Leyendo el carnet…</p>
                {campos.map(([k]) => <div key={k} className="h-11 animate-pulse rounded-xl bg-surface" />)}
              </div>
            )}

            {stage === 'read' && (
              <div className="mt-5 animate-fadeUp">
                <p className="mb-3 font-display text-lg font-bold">Encontramos estos datos</p>
                <dl className="divide-y divide-line rounded-2xl border border-line">
                  {campos.map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-3 px-4 py-3">
                      <dt className="text-[13px] text-ink-500">{k}</dt>
                      <dd className="flex min-w-0 items-center gap-2 text-right text-sm font-bold"><span className="truncate">{v}</span><Check size={15} className="shrink-0 text-brand-600" /></dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 rounded-xl bg-surface px-3 py-2 text-[12px] text-ink-500">Lectura simulada: el prototipo siempre muestra estos datos de ejemplo. Podrás corregirlos en el siguiente paso.</p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button type="button" onClick={() => onDone({ img, datos: CARNET_DATOS, leidos: ['nombre', 'codigo', 'programa'] })} className="btn-primary flex-1">Usar estos datos <ArrowRight size={18} /></button>
                  <button type="button" onClick={() => inputRef.current?.click()} className="btn-ghost"><RotateCcw size={16} /> Otra foto</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ───────────────────────── C. Panel principal ───────────────────────── */

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

function nextRunDate(trip, fromISO) {
  if (trip.date) return trip.date;
  const d = parseISO(fromISO);
  for (let i = 0; i < 8; i++) { if (trip.days.includes(d.getDay())) return isoDate(d); d.setDate(d.getDate() + 1); }
  return fromISO;
}

function tripsOn(allTrips, date) {
  const dow = parseISO(date).getDay();
  return allTrips.filter((t) => (t.date ? t.date === date : t.days.includes(dow)));
}

function Dashboard({ ctx }) {
  const { state, go, allTrips, driverOf, libresDe, setSearch, estudiantes } = ctx;
  const allReqs = ctx.totalSolicitudes || 0;
  const user = state.user;
  const hoy = isoDate(new Date());
  const day = nextSchoolDay();
  const disponibles = tripsOn(allTrips, day).filter((t) => t.driverId !== state.user.id).sort((a, b) => toMin(a.hora) - toMin(b.hora));
  const puestosHoy = disponibles.reduce((a, t) => a + libresDe(t, day), 0);

  const proximos = [
    ...state.solicitudes.filter((s) => s.date >= hoy).map((s) => ({ kind: 'sol', s, trip: allTrips.find((t) => t.id === s.tripId), date: s.date })),
    ...state.misViajes.filter((t) => t.date >= hoy).map((t) => ({ kind: 'pub', trip: t, date: t.date })),
  ].filter((x) => x.trip).sort((a, b) => (a.date + a.trip.hora).localeCompare(b.date + b.trip.hora));

  // Distribución de salidas por franja de 15 min (calculada con los viajes publicados)
  const slots = ['06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45'];
  const counts = slots.map((s) => allTrips.filter((t) => t.hora === s).length);
  const maxC = Math.max(1, ...counts);

  const openTrip = (t, date) => { setSearch((s) => ({ ...s, date })); go('viaje-' + t.id); };

  return (
    <div className="flex flex-col gap-8 pt-6 sm:pt-10">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ink-500">{greeting()},</p>
          <h1 className="font-display text-[32px] font-extrabold leading-tight text-brand sm:text-[40px]">{user.nombre.split(' ')[0]}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-500"><BadgeCheck size={16} className="text-brand-600" /> {user.programa} · {user.semestre}.º semestre · {user.residencia}</p>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <button onClick={() => go('buscar')} className="group flex items-center gap-4 rounded-3xl bg-brand p-5 text-left text-white shadow-lift transition hover:bg-brand-800 sm:p-6">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10"><Search size={24} /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-xl font-bold">Buscar un viaje</span>
            <span className="block text-sm text-white/70">{puestosHoy} puestos libres para el {fmtFecha(day)}</span>
          </span>
          <ArrowRight className="shrink-0 transition group-hover:translate-x-1" />
        </button>
        <button onClick={() => go('publicar')} className="group flex items-center gap-4 rounded-3xl bg-white p-5 text-left shadow-card transition hover:shadow-lift sm:p-6">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-mint-200 text-brand"><Car size={24} /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-xl font-bold text-ink">Publicar un recorrido</span>
            <span className="block text-sm text-ink-500">¿Tienes carro? Comparte tus puestos libres</span>
          </span>
          <ArrowRight className="shrink-0 text-brand transition group-hover:translate-x-1" />
        </button>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="flex min-w-0 flex-col gap-8">
          <section>
            <h2 className="mb-3 font-display text-xl font-bold">Tus próximos viajes</h2>
            {proximos.length === 0 ? (
              <EmptyState icon={CalendarClock} title="Aún no tienes viajes programados" body="Cuando solicites un puesto o publiques un recorrido, aparecerá aquí.">
                <button onClick={() => go('buscar')} className="btn-primary !py-2.5 text-sm">Buscar viajes</button>
              </EmptyState>
            ) : (
              <div className="flex flex-col gap-3">
                {proximos.slice(0, 4).map((x) => {
                  const d = driverOf(x.trip);
                  return (
                    <button key={(x.s?.id || x.trip.id)} onClick={() => openTrip(x.trip, x.date)} className="card flex items-center gap-4 p-4 text-left transition hover:shadow-lift">
                      <div className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-mint-100 py-2 text-brand">
                        <span className="text-[11px] font-bold uppercase">{fmtFechaCorta(x.date).split(' ')[0]}</span>
                        <span className="font-display text-xl font-extrabold leading-none tnum">{parseISO(x.date).getDate()}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold">{x.kind === 'pub' ? 'Conduces tú' : `Con ${d.nombre}`}</p>
                        <p className="truncate text-[13px] text-ink-500">{fmtHora(x.trip.hora)} · {puntoNombre(x.trip.punto)} → Meléndez</p>
                      </div>
                      {x.kind === 'pub'
                        ? <span className="rounded-full bg-brand px-2.5 py-1 text-[11px] font-bold text-white">Publicado</span>
                        : <StatusPill status={x.s.status} />}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold">Disponibles desde Palmira</h2>
                <p className="text-sm text-ink-500">Para el {fmtFecha(day)}</p>
              </div>
              <button onClick={() => { setSearch((s) => ({ ...s, date: day, searched: true })); go('buscar'); }} className="inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline">Ver todos <ChevronRight size={16} /></button>
            </div>
            <div className="flex flex-col gap-3">
              {disponibles.slice(0, 3).map((t) => (
                <TripCard key={t.id} trip={t} driver={driverOf(t)} libres={libresDe(t, day)} onOpen={() => openTrip(t, day)} requested={state.solicitudes.some((s) => s.tripId === t.id && s.date === day)} />
              ))}
            </div>
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <div className="card p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold">Comunidad Palmira–Meléndez</h2>
              {remote ? <span className="rounded-full bg-mint-200 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-brand">En vivo</span> : <DemoTag />}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                [String(estudiantes.length), 'estudiantes registrados'],
                [String(allTrips.length), 'recorridos publicados'],
                [(estudiantes.reduce((a, e) => a + e.rating, 0) / Math.max(1, estudiantes.length)).toFixed(1).replace('.', ','), 'calificación promedio'],
                [String(allReqs), 'solicitudes de puesto'],
              ].map(([n, l]) => (
                <div key={l} className="rounded-2xl bg-surface p-3.5">
                  <p className="font-display text-2xl font-extrabold text-brand tnum">{n}</p>
                  <p className="text-[12px] leading-snug text-ink-500">{l}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <h2 className="font-display text-lg font-bold">¿A qué hora sale la gente?</h2>
            <p className="mb-4 text-[13px] text-ink-500">Salidas publicadas por franja de 15 minutos</p>
            <div className="flex h-36 items-end gap-2" role="img" aria-label="Gráfico de barras de salidas por franja horaria">
              {slots.map((s, i) => (
                <div key={s} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[11px] font-bold text-ink-700 tnum">{counts[i] || ''}</span>
                  <div className="w-full rounded-t-md bg-brand-600 transition-all" style={{ height: `${(counts[i] / maxC) * 100}%`, minHeight: counts[i] ? 6 : 2, opacity: counts[i] ? 1 : 0.2 }} />
                  <span className="text-[10px] font-semibold text-ink-400 tnum">{s.replace(/^0/, '')}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[13px] text-ink-500">La mayoría de salidas se concentra entre las 6:15 y las 7:00 a. m., antes de las clases de 8:00.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  return status === 'aceptada'
    ? <span className="inline-flex items-center gap-1 rounded-full bg-mint-200 px-2.5 py-1 text-[11px] font-bold text-brand"><Check size={12} /> Aceptada</span>
    : <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200"><Hourglass size={12} /> Pendiente</span>;
}

/* ───────────────────────── D. Buscar viajes ───────────────────────── */

const FRANJAS = [
  { id: 'todas', label: 'Todo horario', test: () => true },
  { id: 'temprano', label: 'Antes de 6:30', test: (m) => m < 390 },
  { id: 'media', label: '6:30 – 7:00', test: (m) => m >= 390 && m <= 420 },
  { id: 'tarde', label: 'Después de 7:00', test: (m) => m > 420 },
];

function SearchScreen({ ctx }) {
  const { state, go, search, setSearch, allTrips, driverOf, libresDe } = ctx;
  const [form, setForm] = useState({ date: search.date, hora: search.hora, puestos: search.puestos });
  const [loading, setLoading] = useState(false);
  const [franja, setFranja] = useState('todas');
  const [punto, setPunto] = useState('todos');
  const [soloLibres, setSoloLibres] = useState(true);
  const [orden, setOrden] = useState('coincidencia');
  const [showFilters, setShowFilters] = useState(false);
  const resultsRef = useRef(null);

  const submit = (e) => {
    e.preventDefault();
    setLoading(true);
    setSearch((s) => ({ ...s, ...form, searched: true, highlight: null }));
    setTimeout(() => { setLoading(false); resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 650);
  };

  const date = search.date;
  const base = tripsOn(allTrips, date);
  const results = base
    .map((t) => ({ t, libres: libresDe(t, date), match: coincidencia(t.hora, search.hora) }))
    .filter(({ t }) => FRANJAS.find((f) => f.id === franja).test(toMin(t.hora)))
    .filter(({ t }) => punto === 'todos' || t.punto === punto)
    .filter(({ libres }) => (soloLibres ? libres >= search.puestos : true))
    .sort((a, b) => (orden === 'hora' ? toMin(a.t.hora) - toMin(b.t.hora) : orden === 'aporte' ? a.t.aporte - b.t.aporte : b.match - a.match));

  const altas = results.filter((r) => r.match >= 85).length;
  const filtrosActivos = (franja !== 'todas') + (punto !== 'todos') + (!soloLibres);
  const clear = () => { setFranja('todas'); setPunto('todos'); setSoloLibres(true); };
  const isSunday = parseISO(date).getDay() === 0;

  return (
    <div className="flex flex-col gap-6 pt-6 sm:pt-10">
      <div>
        <h1 className="font-display text-[32px] font-extrabold leading-tight text-brand">Buscar viajes</h1>
        <p className="mt-1 text-ink-500">Encuentra estudiantes que salen de Palmira hacia la sede Meléndez a tu hora.</p>
      </div>

      <form onSubmit={submit} className="card grid gap-4 p-4 sm:p-6 lg:grid-cols-[1.4fr_1fr_1fr_.8fr_auto] lg:items-end">
        <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:col-span-1 lg:grid-cols-1">
          <div className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-brand" />
            <div className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">Origen</p><p className="truncate text-sm font-bold">Palmira</p></div>
          </div>
          <div className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand" />
            <div className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">Destino</p><p className="truncate text-sm font-bold">Univalle, sede Meléndez</p></div>
          </div>
        </div>
        <div className="min-w-0">
          <label className="label" htmlFor="s-fecha">Fecha del viaje</label>
          <input id="s-fecha" type="date" className="field" value={form.date} min={isoDate(new Date())} onChange={(e) => setForm({ ...form, date: e.target.value || form.date })} />
        </div>
        <div className="min-w-0">
          <label className="label" htmlFor="s-hora">Hora aprox. de salida</label>
          <input id="s-hora" type="time" step="900" className="field" value={form.hora} onChange={(e) => setForm({ ...form, hora: e.target.value || form.hora })} />
        </div>
        <div className="min-w-0">
          <span className="label" id="s-puestos-l">Puestos</span>
          <Stepper id="s-puestos" labelledBy="s-puestos-l" value={form.puestos} min={1} max={4} onChange={(v) => setForm({ ...form, puestos: v })} />
        </div>
        <button type="submit" className="btn-primary h-[50px] lg:px-6">
          {loading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />} Buscar viajes
        </button>
      </form>

      <div ref={resultsRef} className="scroll-mt-24" />

      {!search.searched ? (
        <EmptyState icon={Route} title="¿A qué hora sales de Palmira?" body="Elige la fecha, tu hora aproximada de salida y cuántos puestos necesitas. Te mostramos los conductores que coinciden con tu horario." >
          <button onClick={submit} className="btn-soft !py-2.5 text-sm">Ver viajes del {fmtFecha(form.date)}</button>
        </EmptyState>
      ) : loading ? (
        <div className="grid gap-3 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="card h-[214px] animate-pulse bg-white/70" />)}</div>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* Filtros */}
          <aside className="min-w-0">
            <button onClick={() => setShowFilters((v) => !v)} className="btn-ghost w-full !justify-between lg:hidden" aria-expanded={showFilters}>
              <span className="flex items-center gap-2"><SlidersHorizontal size={17} /> Filtros {filtrosActivos > 0 && <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] text-white">{filtrosActivos}</span>}</span>
              <ChevronRight size={17} className={`transition ${showFilters ? 'rotate-90' : ''}`} />
            </button>
            <div className={`card mt-3 flex-col gap-6 p-5 lg:sticky lg:top-24 lg:mt-0 lg:flex ${showFilters ? 'flex' : 'hidden'}`}>
              <FilterGroup title="Horario">
                {FRANJAS.map((f) => <FilterChip key={f.id} active={franja === f.id} onClick={() => setFranja(f.id)}>{f.label}</FilterChip>)}
              </FilterGroup>
              <FilterGroup title="Punto de encuentro">
                <FilterChip active={punto === 'todos'} onClick={() => setPunto('todos')}>Todos</FilterChip>
                {PUNTOS.map((p) => <FilterChip key={p.id} active={punto === p.id} onClick={() => setPunto(p.id)}>{p.nombre}</FilterChip>)}
              </FilterGroup>
              <FilterGroup title="Disponibilidad">
                <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold text-ink-700" htmlFor="s-libres">
                  Con {search.puestos} {search.puestos === 1 ? 'puesto libre' : 'puestos libres'} o más
                  <span className="relative inline-flex">
                    <input id="s-libres" type="checkbox" className="peer sr-only" checked={soloLibres} onChange={(e) => setSoloLibres(e.target.checked)} />
                    <span className="h-6 w-11 rounded-full bg-line transition peer-checked:bg-brand-600 peer-focus-visible:ring-4 peer-focus-visible:ring-mint-300" />
                    <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
                  </span>
                </label>
              </FilterGroup>
              {filtrosActivos > 0 && <button onClick={clear} className="inline-flex items-center gap-1.5 self-start text-sm font-bold text-brand hover:underline"><RotateCcw size={14} /> Limpiar filtros</button>}
            </div>
          </aside>

          {/* Resultados */}
          <section className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-lg font-bold">{results.length} {results.length === 1 ? 'viaje' : 'viajes'} · {fmtFecha(date)}</p>
                <p className="text-[13px] text-ink-500">
                  {results.length > 0 ? <>{altas} con alta coincidencia para salir cerca de las {fmtHora(search.hora)}</> : 'Prueba otro horario o punto de encuentro'}
                </p>
              </div>
              <label className="flex items-center gap-2 text-[13px] font-semibold text-ink-500" htmlFor="s-orden">
                Ordenar
                <select id="s-orden" className="rounded-full border border-line bg-white px-3 py-2 text-[13px] font-bold text-ink" value={orden} onChange={(e) => setOrden(e.target.value)}>
                  <option value="coincidencia">Mejor coincidencia</option>
                  <option value="hora">Hora de salida</option>
                  <option value="aporte">Menor aporte</option>
                </select>
              </label>
            </div>
            {results.length === 0 ? (
              <EmptyState icon={isSunday ? Calendar : MapPin} title={isSunday ? 'Los domingos no hay recorridos publicados' : 'No hay viajes con estos filtros'} body={isSunday ? 'Prueba con un día de lunes a sábado, o publica tu propio recorrido.' : 'Amplía el horario, cambia el punto de encuentro o reduce los puestos que necesitas.'}>
                {filtrosActivos > 0 && <button onClick={clear} className="btn-soft !py-2.5 text-sm"><RotateCcw size={15} /> Limpiar filtros</button>}
                <button onClick={() => go('publicar')} className="btn-ghost !py-2.5 text-sm"><Plus size={15} /> Publicar un viaje</button>
              </EmptyState>
            ) : (
              <div className="grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">
                {results.map(({ t, libres, match }) => (
                  <TripCard key={t.id} trip={t} driver={driverOf(t)} libres={libres} match={match} mine={Boolean(state.user) && t.driverId === state.user.id} highlight={search.highlight === t.id}
                    requested={state.solicitudes.some((s) => s.tripId === t.id && s.date === date)}
                    onOpen={() => go('viaje-' + t.id)} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function FilterGroup({ title, children }) {
  return (
    <div>
      <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-ink-400">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function FilterChip({ active, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={`chip ${active ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink-700 hover:border-ink-300'}`}>
      {active && <Check size={13} />}{children}
    </button>
  );
}

function Stepper({ id, value, min, max, onChange, labelledBy }) {
  return (
    <div className="flex h-[50px] items-center justify-between rounded-xl border border-line bg-white px-1.5" role="group" aria-labelledby={labelledBy}>
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} className="flex h-9 w-9 items-center justify-center rounded-lg text-brand transition hover:bg-mint-100 disabled:opacity-30" aria-label="Menos"><Minus size={17} /></button>
      <span id={id} className="font-display text-lg font-bold tnum" aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className="flex h-9 w-9 items-center justify-center rounded-lg text-brand transition hover:bg-mint-100 disabled:opacity-30" aria-label="Más"><Plus size={17} /></button>
    </div>
  );
}

/* ───────────────────────── E. Detalle del viaje ───────────────────────── */

function TripDetail({ ctx, id }) {
  const { state, actions, go, notify, search, allTrips, driverOf, libresDe, setIntent } = ctx;
  const [sending, setSending] = useState(false);
  const trip = allTrips.find((t) => t.id === id);
  const [open, setOpen] = useState(false);
  const [seats, setSeats] = useState(search.puestos || 1);
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState(false);

  if (!trip) {
    return (
      <div className="mx-auto max-w-md pt-10">
        <EmptyState icon={MapPin} title="Este viaje ya no está disponible" body="Puede que el conductor lo haya retirado.">
          <button onClick={() => go('buscar')} className="btn-primary">Buscar otros viajes</button>
        </EmptyState>
      </div>
    );
  }

  const driver = driverOf(trip);
  const date = nextRunDate(trip, search.date);
  const libres = libresDe(trip, date);
  const mine = Boolean(state.user) && trip.driverId === state.user.id;
  const existing = state.solicitudes.find((s) => s.tripId === trip.id && s.date === date);

  const askSeat = () => {
    if (!state.user) { setIntent('viaje-' + trip.id); go('registro'); return; }
    setSeats(Math.min(Math.max(1, search.puestos || 1), Math.max(1, libres)));
    setSent(false); setOpen(true);
  };

  const confirm = async () => {
    setSending(true);
    try {
      await actions.requestSeat({ tripId: trip.id, pasajeroId: state.user.id, date, seats, message: msg.trim() });
      setSent(true);
    } catch (e) { setOpen(false); } finally { setSending(false); }
  };

  const cancel = async () => {
    await actions.cancelRequest(existing.id);
    notify('Solicitud cancelada', 'Liberamos el puesto para otros estudiantes.');
  };

  return (
    <div className="pt-6 sm:pt-10">
      <BackButton onClick={() => (history.length > 1 ? history.back() : go('buscar'))} label="Volver a resultados" />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* Encabezado */}
          <section className="card overflow-hidden">
            <div className="bg-brand px-5 py-6 text-white sm:px-7">
              <p className="text-sm font-semibold capitalize text-white/70">{fmtFecha(date)}</p>
              <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
                <h1 className="font-display text-[40px] font-extrabold leading-none tnum">{fmtHora(trip.hora)}</h1>
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-[13px] font-bold">≈ 50–60 min · 38 km</span>
              </div>
            </div>
            <div className="grid gap-6 p-5 sm:grid-cols-[1fr_auto] sm:p-7">
              <RouteLine punto={trip.punto} hora={trip.hora} origen={trip.origen || 'Palmira'} />
              <div className="flex flex-col gap-1 sm:text-right">
                <p className="text-[12px] font-bold uppercase tracking-wider text-ink-400">Punto de encuentro</p>
                <p className="font-bold">{puntoNombre(trip.punto)}</p>
                <p className="text-[13px] text-ink-500">{trip.puntoDetalle || puntoDetalle(trip.punto)}</p>
              </div>
            </div>
            <div className="mx-5 mb-5 flex items-center gap-2 rounded-xl bg-surface px-3.5 py-3 text-[13px] text-ink-700 sm:mx-7 sm:mb-7">
              <Flag size={15} className="shrink-0 text-brand-600" /> Llegada: {DESTINO_DETALLE}. Ruta por la Recta Cali–Palmira.
            </div>
          </section>

          {/* Conductor */}
          <section className="card p-5 sm:p-7">
            <p className="mb-4 text-[12px] font-bold uppercase tracking-wider text-ink-400">Conductor</p>
            <div className="flex flex-wrap items-center gap-4">
              <Avatar name={driver.nombre} color={driver.color} size={60} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-display text-xl font-bold">{driver.nombre} <BadgeCheck size={19} className="text-brand-600" aria-label="Estudiante verificado" /></p>
                <p className="text-sm text-ink-500">{driver.programa} · {driver.semestre}.º semestre</p>
                <p className="text-sm text-ink-500">{driver.barrio}, Palmira</p>
              </div>
              <div className="flex w-full gap-6 border-t border-line pt-3 sm:w-auto sm:border-0 sm:pt-0 sm:text-center">
                <div><Rating value={driver.rating} /><p className="text-[11px] text-ink-400">calificación</p></div>
                <div><p className="text-sm font-bold tnum">{driver.viajes}</p><p className="text-[11px] text-ink-400">viajes</p></div>
              </div>
            </div>
            <p className="mt-4 rounded-xl bg-surface p-3.5 text-sm italic text-ink-700">“{driver.bio}”</p>
          </section>

          {/* Vehículo + comentarios */}
          <section className="card grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
            <div>
              <p className="mb-3 text-[12px] font-bold uppercase tracking-wider text-ink-400">Vehículo</p>
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-100 text-brand"><Car size={24} /></span>
                <div>
                  <p className="font-bold">{trip.vehiculo.marca} {trip.vehiculo.modelo}</p>
                  <p className="text-[13px] text-ink-500">{trip.vehiculo.color}{trip.vehiculo.placa ? ` · Placa ${trip.vehiculo.placa}` : ''}</p>
                </div>
              </div>
            </div>
            <div>
              <p className="mb-3 text-[12px] font-bold uppercase tracking-wider text-ink-400">Comentarios del conductor</p>
              <p className="flex gap-2 text-sm text-ink-700"><MessageCircle size={16} className="mt-0.5 shrink-0 text-ink-400" /> {trip.comentarios || 'Sin comentarios adicionales.'}</p>
            </div>
          </section>
        </div>

        {/* Columna de reserva */}
        <aside className="min-w-0">
          <div className="card flex flex-col gap-5 p-5 sm:p-6 lg:sticky lg:top-24">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[13px] text-ink-500">Aporte estimado por pasajero</p>
                <p className="font-display text-[32px] font-extrabold leading-tight text-brand tnum">{fmtCOP(trip.aporte)}</p>
              </div>
              <MatchBadge value={coincidencia(trip.hora, search.hora)} />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-surface px-4 py-3">
              <span className="flex items-center gap-2 text-sm font-semibold text-ink-700"><Users size={16} /> Puestos disponibles</span>
              <span className="flex items-center gap-2"><SeatDots total={trip.puestosTotal} free={libres} /><span className="font-display text-lg font-bold tnum">{libres}</span></span>
            </div>
            <p className="text-[12px] leading-relaxed text-ink-500">El aporte cubre gasolina y peaje, y se acuerda directamente con el conductor. UniViajes no procesa pagos.</p>

            {mine ? (
              <div className="rounded-2xl bg-mint-100 p-4 text-sm text-brand"><p className="font-bold">Este es tu viaje publicado</p><p className="mt-1 text-brand/80">Te avisaremos cuando un estudiante solicite un puesto.</p></div>
            ) : existing ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between rounded-2xl border border-line p-4">
                  <div>
                    <p className="text-sm font-bold">Solicitaste {existing.seats} {existing.seats === 1 ? 'puesto' : 'puestos'}</p>
                    <p className="text-[12px] text-ink-500">{existing.status === 'aceptada' ? 'Coordina el encuentro con el conductor.' : 'Esperando respuesta del conductor…'}</p>
                  </div>
                  <StatusPill status={existing.status} />
                </div>
                <button onClick={cancel} className="btn-ghost w-full !py-2.5 text-sm"><X size={15} /> Cancelar solicitud</button>
              </div>
            ) : libres === 0 ? (
              <button disabled className="btn-primary w-full">Sin puestos disponibles</button>
            ) : (
              <button onClick={askSeat} className="btn-primary w-full">Solicitar un puesto</button>
            )}
            {!state.user && !mine && <p className="-mt-2 text-center text-[12px] text-ink-500">Necesitas registrarte para solicitar.</p>}
          </div>
        </aside>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} labelledBy="req-title">
        {!sent ? (
          <>
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 id="req-title" className="font-display text-xl font-bold">Solicitar un puesto</h2>
                <p className="text-sm text-ink-500">Con {driver.nombre.split(' ')[0]} · {fmtFechaCorta(date)} · {fmtHora(trip.hora)}</p>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-full p-1.5 text-ink-400 hover:bg-surface" aria-label="Cerrar"><X size={18} /></button>
            </div>
            <span className="label" id="req-seats-l">Puestos que necesitas</span>
            <Stepper id="req-seats" labelledBy="req-seats-l" value={seats} min={1} max={libres} onChange={setSeats} />
            <label className="label mt-4" htmlFor="req-msg">Mensaje para el conductor <span className="font-normal text-ink-400">(opcional)</span></label>
            <textarea id="req-msg" rows={3} className="field resize-none" placeholder="Ej. Hola, tengo clase a las 8:00 en el edificio 331. ¿Te sirve que te espere en la esquina?" value={msg} onChange={(e) => setMsg(e.target.value)} />
            <div className="mt-4 flex items-center justify-between rounded-xl bg-surface px-4 py-3 text-sm">
              <span className="text-ink-500">Aporte total estimado</span>
              <span className="font-display text-lg font-extrabold tnum">{fmtCOP(trip.aporte * seats)}</span>
            </div>
            <p className="mt-3 flex items-center gap-2 text-[12px] text-ink-500"><IdCard size={15} className="shrink-0 text-brand-600" /> {driver.nombre.split(' ')[0]} verá que tu carnet estudiantil está verificado.</p>
            <button onClick={confirm} disabled={sending} className="btn-primary mt-4 w-full">{sending ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />} Enviar solicitud</button>
          </>
        ) : (
          <div className="flex flex-col items-center py-4 text-center">
            <span className="flex h-16 w-16 animate-pop items-center justify-center rounded-full bg-brand text-white"><Check size={32} strokeWidth={3} /></span>
            <h2 id="req-title" className="mt-5 font-display text-2xl font-bold">Solicitud enviada</h2>
            <p className="mt-1.5 max-w-xs text-sm text-ink-500">{driver.nombre.split(' ')[0]} recibió tu solicitud de {seats} {seats === 1 ? 'puesto' : 'puestos'} para el {fmtFecha(date)} a las {fmtHora(trip.hora)}.</p>
            <p className="mt-4 rounded-xl bg-surface px-3 py-2 text-[12px] text-ink-500">Simulación: el conductor responderá en unos segundos.</p>
            <div className="mt-6 grid w-full gap-2.5 sm:grid-cols-2">
              <button onClick={() => { setOpen(false); go('perfil'); }} className="btn-ghost !py-2.5 text-sm">Ver mis solicitudes</button>
              <button onClick={() => setOpen(false)} className="btn-primary !py-2.5 text-sm">Listo</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

/* ───────────────────────── F. Publicar un viaje ───────────────────────── */

function Publish({ ctx }) {
  const { state, actions, go, notify, setSearch, driverOf } = ctx;
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState({ origen: 'Palmira', date: nextSchoolDay(), hora: '06:40', punto: 'llanogrande', marca: '', modelo: '', color: '', puestos: 3, aporte: 7500, comentarios: '' });
  const [errors, setErrors] = useState({});
  const [published, setPublished] = useState(null);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); if (errors[k]) setErrors({ ...errors, [k]: null }); };

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.date) er.date = 'Elige la fecha.';
    if (!f.hora) er.hora = 'Elige la hora de salida.';
    if (!f.marca.trim()) er.marca = 'Escribe la marca.';
    if (!f.modelo.trim()) er.modelo = 'Escribe el modelo y año.';
    if (!(Number(f.aporte) >= 2000 && Number(f.aporte) <= 20000)) er.aporte = 'Sugerimos un aporte entre $2.000 y $20.000.';
    setErrors(er);
    if (Object.keys(er).length) return;
    const trip = {
      driverId: state.user.id, date: f.date, hora: f.hora, punto: f.punto, origen: f.origen,
      vehiculo: { marca: f.marca.trim(), modelo: f.modelo.trim(), color: f.color.trim() || 'Sin especificar', placa: '' },
      puestosTotal: f.puestos, puestos: f.puestos, aporte: Number(f.aporte), comentarios: f.comentarios.trim(),
    };
    setSaving(true);
    let saved;
    try { saved = await actions.publishTrip(trip); } catch (err) { setSaving(false); return; }
    setSaving(false);
    setPublished(saved);
    notify('Viaje publicado', 'Ya aparece en el listado de viajes disponibles.');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const preview = {
    hora: f.hora || '06:40', punto: f.punto, origen: f.origen, puestosTotal: f.puestos, puestos: f.puestos, aporte: Number(f.aporte) || 0,
    vehiculo: { marca: f.marca || 'Tu carro', modelo: f.modelo || '', color: f.color },
  };
  const me = driverOf({ driverId: state.user.id });

  if (published) {
    return (
      <div className="mx-auto max-w-xl pt-8">
        <div className="card flex flex-col items-center px-6 py-8 text-center">
          <span className="flex h-16 w-16 animate-pop items-center justify-center rounded-full bg-brand text-white"><Check size={32} strokeWidth={3} /></span>
          <h1 className="mt-5 font-display text-2xl font-bold">¡Tu viaje fue publicado!</h1>
          <p className="mt-1.5 text-sm text-ink-500">Los estudiantes que buscan salir el {fmtFecha(published.date)} cerca de las {fmtHora(published.hora)} ya pueden verlo.</p>
          <div className="mt-6 w-full text-left">
            <TripCard trip={published} driver={me} libres={published.puestos} mine onOpen={() => { setSearch((s) => ({ ...s, date: published.date })); go('viaje-' + published.id); }} />
          </div>
          <div className="mt-6 grid w-full gap-2.5 sm:grid-cols-2">
            <button onClick={() => { setSearch((s) => ({ ...s, date: published.date, hora: published.hora, searched: true, highlight: published.id })); go('buscar'); }} className="btn-primary !py-2.5 text-sm"><Search size={16} /> Verlo en el listado</button>
            <button onClick={() => setPublished(null)} className="btn-ghost !py-2.5 text-sm"><Plus size={16} /> Publicar otro</button>
          </div>
        </div>
      </div>
    );
  }

  const Err = ({ k }) => (errors[k] ? <p className="mt-1.5 text-[12px] font-semibold text-red-700">{errors[k]}</p> : null);

  return (
    <div className="pt-6 sm:pt-10">
      <h1 className="font-display text-[32px] font-extrabold leading-tight text-brand">Publicar un viaje</h1>
      <p className="mt-1 text-ink-500">Comparte los puestos libres de tu carro con estudiantes que hacen tu misma ruta.</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <form onSubmit={submit} noValidate className="card flex min-w-0 flex-col gap-7 p-5 sm:p-7">
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-3 font-display text-lg font-bold">Recorrido</legend>
            <div>
              <label className="label" htmlFor="p-origen">Ciudad de origen</label>
              <select id="p-origen" className="field" value={f.origen} onChange={set('origen')}>{ORIGENES.map((o) => <option key={o}>{o}</option>)}</select>
            </div>
            <div>
              <label className="label" htmlFor="p-destino">Destino</label>
              <input id="p-destino" className="field bg-surface text-ink-700" value={DESTINO} readOnly />
            </div>
            <div>
              <label className="label" htmlFor="p-fecha">Fecha</label>
              <input id="p-fecha" type="date" className="field" min={isoDate(new Date())} value={f.date} onChange={set('date')} />
              <Err k="date" />
            </div>
            <div>
              <label className="label" htmlFor="p-hora">Hora de salida</label>
              <input id="p-hora" type="time" step="300" className="field" value={f.hora} onChange={set('hora')} />
              <Err k="hora" />
            </div>
            <div className="sm:col-span-2">
              <span className="label">Punto de encuentro</span>
              <div className="flex flex-wrap gap-2">
                {PUNTOS.map((p) => <FilterChip key={p.id} active={f.punto === p.id} onClick={() => setF({ ...f, punto: p.id })}>{p.nombre}</FilterChip>)}
              </div>
              <p className="mt-2 text-[12px] text-ink-500">{puntoDetalle(f.punto)}</p>
            </div>
          </fieldset>

          <fieldset className="grid gap-4 sm:grid-cols-3">
            <legend className="mb-3 font-display text-lg font-bold">Vehículo</legend>
            <div>
              <label className="label" htmlFor="p-marca">Marca</label>
              <input id="p-marca" className="field" placeholder="Ej. Chevrolet" value={f.marca} onChange={set('marca')} />
              <Err k="marca" />
            </div>
            <div>
              <label className="label" htmlFor="p-modelo">Modelo y año</label>
              <input id="p-modelo" className="field" placeholder="Ej. Spark GT 2019" value={f.modelo} onChange={set('modelo')} />
              <Err k="modelo" />
            </div>
            <div>
              <label className="label" htmlFor="p-color">Color <span className="font-normal text-ink-400">(opc.)</span></label>
              <input id="p-color" className="field" placeholder="Ej. Gris" value={f.color} onChange={set('color')} />
            </div>
          </fieldset>

          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-3 font-display text-lg font-bold">Puestos y aporte</legend>
            <div>
              <span className="label" id="p-puestos-l">Puestos disponibles</span>
              <Stepper id="p-puestos" labelledBy="p-puestos-l" value={f.puestos} min={1} max={4} onChange={(v) => setF({ ...f, puestos: v })} />
            </div>
            <div>
              <label className="label" htmlFor="p-aporte">Aporte por pasajero (COP)</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-ink-400">$</span>
                <input id="p-aporte" inputMode="numeric" className="field pl-7 tnum" value={f.aporte} onChange={(e) => setF({ ...f, aporte: e.target.value.replace(/\D/g, '') })} />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[6000, 7000, 8000, 9000].map((v) => (
                  <button key={v} type="button" onClick={() => setF({ ...f, aporte: v })} className={`rounded-full px-2.5 py-1 text-[12px] font-bold transition ${Number(f.aporte) === v ? 'bg-brand text-white' : 'bg-surface text-ink-700 hover:bg-mint-100'}`}>{fmtCOP(v)}</button>
                ))}
              </div>
              <Err k="aporte" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="p-comentarios">Comentarios adicionales</label>
              <textarea id="p-comentarios" rows={3} className="field resize-none" placeholder="Ej. Espero 5 minutos. Paso por la Recta y entro por la Calle 13." value={f.comentarios} onChange={set('comentarios')} />
            </div>
          </fieldset>

          <button type="submit" disabled={saving} className="btn-primary w-full">{saving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />} Publicar viaje</button>
        </form>

        <aside className="min-w-0">
          <div className="flex flex-col gap-3 lg:sticky lg:top-24">
            <p className="text-[12px] font-bold uppercase tracking-wider text-ink-400">Vista previa</p>
            <TripCard trip={preview} driver={me} libres={f.puestos} mine onOpen={() => {}} />
            <div className="rounded-2xl bg-mint-100 p-4 text-sm text-brand">
              <p className="font-bold">¿Cuánto pedir de aporte?</p>
              <p className="mt-1 text-brand/80">El trayecto Palmira–Meléndez tiene unos 38 km y un peaje. Con 3 pasajeros, un aporte entre $7.000 y $8.000 suele cubrir gasolina y peaje.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ───────────────────────── G. Perfil ───────────────────────── */

function Profile({ ctx }) {
  const { state, actions, go, notify, allTrips, driverOf, setSearch, libresDe } = ctx;
  const user = state.user;
  const [tab, setTab] = useState(state.solicitudes.length ? 'solicitudes' : 'publicados');
  const [confirmReset, setConfirmReset] = useState(false);

  const removeTrip = (id) => {
    actions.removeTrip(id).then(() => notify('Viaje retirado', 'Ya no aparece en el listado.')).catch(() => {});
  };

  const reset = () => actions.logout();

  const rep = [
    { label: 'Puntualidad', value: 96 },
    { label: 'Respuesta a solicitudes', value: 90 },
    { label: 'Recomendaría viajar con este estudiante', value: 94 },
  ];

  return (
    <div className="flex flex-col gap-6 pt-6 sm:pt-10">
      <section className="card overflow-hidden">
        <div className="h-24 bg-brand-950 sm:h-28" style={{ backgroundImage: 'radial-gradient(circle at 85% 20%, rgba(200,16,46,.55), transparent 50%), repeating-linear-gradient(115deg, rgba(255,255,255,.05) 0 2px, transparent 2px 18px)' }} />
        <div className="flex flex-col gap-5 px-5 pb-6 sm:flex-row sm:items-end sm:justify-between sm:px-7">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:gap-5">
            <div className="-mt-10"><Avatar name={user.nombre} color="#C8102E" size={88} ring /></div>
            <div className="min-w-0">
              <h1 className="flex flex-wrap items-center gap-2 font-display text-2xl font-extrabold">{user.nombre}</h1>
              <p className="mt-0.5 inline-flex items-center gap-1.5 rounded-full bg-mint-200 px-2.5 py-1 text-[12px] font-bold text-brand"><BadgeCheck size={14} /> Estudiante Univalle verificado (simulación)</p>
            </div>
          </div>
        </div>
        <dl className="grid gap-px border-t border-line bg-line sm:grid-cols-2 lg:grid-cols-5">
          {[
            [GraduationCap, 'Programa', user.programa],
            [IdCard, 'Código', user.codigo || '—'],
            [Calendar, 'Semestre', `${user.semestre}.º semestre`],
            [MapPin, 'Residencia', `${user.residencia}${user.barrio ? ' · ' + user.barrio : ''}`],
            [Mail, 'Correo', user.correo],
          ].map(([Icon, k, v]) => (
            <div key={k} className="min-w-0 bg-white px-5 py-4 sm:px-7">
              <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-400"><Icon size={13} /> {k}</dt>
              <dd className="mt-1 truncate text-sm font-bold">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="min-w-0">
          <div className="mb-4 inline-flex rounded-full bg-white p-1 shadow-card" role="tablist">
            {[['solicitudes', `Solicitudes realizadas (${state.solicitudes.length})`], ['publicados', `Viajes publicados (${state.misViajes.length})`]].map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`rounded-full px-4 py-2 text-[13px] font-bold transition ${tab === id ? 'bg-brand text-white' : 'text-ink-500 hover:text-ink'}`}>{label}</button>
            ))}
          </div>

          {tab === 'solicitudes' ? (
            state.solicitudes.length === 0 ? (
              <EmptyState icon={Send} title="No has solicitado puestos" body="Busca un viaje desde Palmira y solicita un puesto con un compañero de tu ruta.">
                <button onClick={() => go('buscar')} className="btn-primary !py-2.5 text-sm">Buscar viajes</button>
              </EmptyState>
            ) : (
              <div className="flex flex-col gap-3">
                {[...state.solicitudes].sort((a, b) => b.createdAt - a.createdAt).map((s) => {
                  const t = allTrips.find((x) => x.id === s.tripId); if (!t) return null;
                  const d = driverOf(t);
                  return (
                    <button key={s.id} onClick={() => { setSearch((x) => ({ ...x, date: s.date })); go('viaje-' + t.id); }} className="card flex items-center gap-4 p-4 text-left transition hover:shadow-lift">
                      <Avatar name={d.nombre} color={d.color} size={44} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold">{d.nombre}</p>
                        <p className="truncate text-[13px] capitalize text-ink-500">{fmtFechaCorta(s.date)} · {fmtHora(t.hora)} · {puntoNombre(t.punto)}</p>
                        <p className="text-[12px] text-ink-400">{s.seats} {s.seats === 1 ? 'puesto' : 'puestos'} · {fmtCOP(t.aporte * s.seats)}</p>
                      </div>
                      <StatusPill status={s.status} />
                    </button>
                  );
                })}
              </div>
            )
          ) : state.misViajes.length === 0 ? (
            <EmptyState icon={Car} title="No has publicado viajes" body="Si tienes carro y viajas a Meléndez, comparte tus puestos libres y divide los gastos.">
              <button onClick={() => go('publicar')} className="btn-primary !py-2.5 text-sm">Publicar un viaje</button>
            </EmptyState>
          ) : (
            <div className="flex flex-col gap-3">
              {[...state.misViajes].sort((a, b) => (a.date + a.hora).localeCompare(b.date + b.hora)).map((t) => (
                <div key={t.id} className="card flex flex-wrap items-center gap-4 p-4">
                  <div className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-mint-100 py-2 text-brand">
                    <span className="text-[11px] font-bold uppercase">{fmtFechaCorta(t.date).split(' ')[0]}</span>
                    <span className="font-display text-xl font-extrabold leading-none tnum">{parseISO(t.date).getDate()}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{fmtHora(t.hora)} · {puntoNombre(t.punto)}</p>
                    <p className="truncate text-[13px] text-ink-500">{t.vehiculo.marca} {t.vehiculo.modelo} · {libresDe(t, t.date)} de {t.puestosTotal} puestos · {fmtCOP(t.aporte)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => { setSearch((x) => ({ ...x, date: t.date })); go('viaje-' + t.id); }} className="btn-soft !px-3.5 !py-2 text-[13px]">Ver</button>
                    <button onClick={() => removeTrip(t.id)} className="btn-ghost !px-3.5 !py-2 text-[13px]">Retirar</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="flex min-w-0 flex-col gap-4">
          <div className="card p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold">Reputación y confianza</h2>
              <DemoTag />
            </div>
            <div className="flex items-center gap-4 rounded-2xl bg-surface p-4">
              <p className="font-display text-[40px] font-extrabold leading-none text-brand tnum">4,8</p>
              <div>
                <Rating value={4.8} />
                <p className="text-[12px] text-ink-500">12 reseñas de compañeros de viaje</p>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-4">
              {rep.map((r) => (
                <div key={r.label}>
                  <div className="mb-1.5 flex justify-between gap-3 text-[13px]"><span className="font-semibold text-ink-700">{r.label}</span><span className="font-bold tnum">{r.value}%</span></div>
                  <div className="h-2 rounded-full bg-line"><div className="h-2 rounded-full bg-brand-600" style={{ width: r.value + '%' }} /></div>
                </div>
              ))}
            </div>
            <ul className="mt-5 flex flex-col gap-2.5 border-t border-line pt-4 text-sm">
              <li className="flex items-center gap-2.5"><IdCard size={17} className="text-brand-600" /> Carnet estudiantil verificado</li>
              <li className="flex items-center gap-2.5"><BadgeCheck size={17} className="text-brand-600" /> Correo institucional verificado</li>
              <li className="flex items-center gap-2.5"><Phone size={17} className="text-brand-600" /> Número de contacto registrado</li>
              <li className="flex items-center gap-2.5"><ShieldCheck size={17} className="text-brand-600" /> Perfil completo</li>
            </ul>
          </div>
          <div className="card p-5">
            <p className="font-bold">{remote ? 'Cerrar sesión' : 'Reiniciar la demostración'}</p>
            <p className="mt-1 text-[13px] text-ink-500">{remote ? 'Sales de tu cuenta en este dispositivo. Tus viajes y solicitudes quedan guardados; vuelve a entrar registrándote con el mismo correo.' : 'Borra tu cuenta, viajes y solicitudes guardados en este navegador para empezar otra prueba.'}</p>
            {confirmReset ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={reset} className="btn !py-2.5 bg-red-700 text-sm text-white hover:bg-red-800">{remote ? 'Sí, cerrar sesión' : 'Sí, borrar todo'}</button>
                <button onClick={() => setConfirmReset(false)} className="btn-ghost !py-2.5 text-sm">Cancelar</button>
              </div>
            ) : (
              <button onClick={() => setConfirmReset(true)} className="btn-ghost mt-4 !py-2.5 text-sm">{remote ? <><LogOut size={15} /> Cerrar sesión</> : <><RotateCcw size={15} /> Reiniciar demo</>}</button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

