import React, { useEffect } from 'react';
import { Star, X, CheckCircle2, Info, MapPin, Flag, Users } from 'lucide-react';
import { initials, fmtHora, fmtCOP, puntoNombre, DESTINO } from './data.jsx';

export function Logo({ light = false }) {
  return (
    <span className="flex items-center gap-2">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="10" fill={light ? '#FFFFFF' : '#C8102E'} />
        <path d="M9 9v8a7 7 0 0 0 14 0V9" fill="none" stroke={light ? '#C8102E' : '#FFFFFF'} strokeWidth="3" strokeLinecap="round" />
        <circle cx="23" cy="9" r="2.6" fill="#141414" />
      </svg>
      <span className={`font-display text-[19px] font-extrabold tracking-tight ${light ? 'text-white' : 'text-brand'}`}>UniViajes</span>
    </span>
  );
}

export function Avatar({ name, color = '#2B2B2B', size = 44, ring = false }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold text-white ${ring ? 'ring-4 ring-white' : ''}`}
      style={{ width: size, height: size, background: `linear-gradient(140deg, ${color}, ${color}cc)`, fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function Rating({ value, small = false }) {
  return (
    <span className={`inline-flex items-center gap-1 font-bold text-ink tnum ${small ? 'text-[13px]' : 'text-sm'}`}>
      <Star size={small ? 13 : 15} className="fill-sun text-sun" />
      {value.toFixed(1)}
    </span>
  );
}

export function DemoTag({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800 ring-1 ring-amber-200 ${className}`}>
      <Info size={12} /> Datos de demostración
    </span>
  );
}

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClose, 3800);
    return () => clearTimeout(t);
  }, [toast, onClose]);
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 z-50 flex justify-center gutter" style={{ bottom: 'calc(88px + env(safe-area-inset-bottom, 0px))' }} role="status" aria-live="polite">
      <div key={toast.id} className="pointer-events-auto flex max-w-md animate-fadeUp items-start gap-3 rounded-2xl bg-brand-950 px-4 py-3.5 text-white shadow-lift">
        <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-brand-600" />
        <div className="min-w-0 text-sm">
          <p className="font-bold">{toast.title}</p>
          {toast.body && <p className="mt-0.5 text-white/75">{toast.body}</p>}
        </div>
        <button onClick={onClose} className="ml-1 rounded-full p-1 text-white/60 hover:text-white" aria-label="Cerrar aviso"><X size={16} /></button>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, children, labelledBy }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-center sm:p-6" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      <div className="w-full max-w-md animate-fadeUp rounded-t-3xl bg-white p-6 shadow-lift sm:rounded-3xl" style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

export function RouteLine({ punto, hora, compact = false, origen = 'Palmira' }) {
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center pt-1">
        <span className="h-2.5 w-2.5 rounded-full border-2 border-brand bg-white" />
        <span className={`w-px flex-1 border-l-2 border-dashed border-mint-400 ${compact ? 'my-1 min-h-[18px]' : 'my-1.5 min-h-[30px]'}`} />
        <span className="h-2.5 w-2.5 rounded-full bg-brand" />
      </div>
      <div className={`flex min-w-0 flex-col ${compact ? 'gap-2.5' : 'gap-5'}`}>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-ink">{puntoNombre(punto)}</p>
          <p className="text-[13px] text-ink-500">{origen}{hora ? ` · ${fmtHora(hora)}` : ''}</p>
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-ink">{DESTINO}</p>
          <p className="text-[13px] text-ink-500">Portería Calle 13 · Cali</p>
        </div>
      </div>
    </div>
  );
}

export function SeatDots({ total, free }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${free} de ${total} puestos libres`}>
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className={`h-2 w-4 rounded-full ${i < free ? 'bg-brand-600' : 'bg-line'}`} />
      ))}
    </span>
  );
}

export function MatchBadge({ value }) {
  if (value == null) return null;
  const tone = value >= 85 ? 'bg-mint-200 text-brand' : value >= 65 ? 'bg-white text-ink ring-1 ring-ink-300' : 'bg-surface text-ink-500';
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-bold tnum ${tone}`}>{value}% coincidencia</span>;
}

export function TripCard({ trip, driver, libres, match, onOpen, mine, highlight, requested }) {
  return (
    <button
      onClick={onOpen}
      className={`card group flex w-full min-w-0 flex-col gap-4 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lift sm:p-5 ${highlight ? 'ring-2 ring-brand-600' : ''}`}
    >
      <div className="flex items-start gap-3">
        <Avatar name={driver.nombre} color={driver.color} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="truncate font-display text-[17px] font-bold text-ink">{driver.nombre}</p>
            {mine && <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-white">Tu viaje</span>}
            {highlight && !mine && <span className="rounded-full bg-mint-200 px-2 py-0.5 text-[11px] font-bold text-brand">Nuevo</span>}
          </div>
          <p className="truncate text-[13px] text-ink-500">{driver.programa} · {driver.semestre}.º semestre</p>
          <div className="mt-1 flex items-center gap-2"><Rating value={driver.rating} small /><span className="text-[12px] text-ink-400">· {driver.viajes} viajes</span></div>
        </div>
        <div className="text-right">
          <p className="font-display text-[22px] font-extrabold leading-none text-brand tnum">{fmtHora(trip.hora).replace(' a. m.', '').replace(' p. m.', '')}</p>
          <p className="mt-1 text-[12px] font-semibold text-ink-500">{fmtHora(trip.hora).slice(-5)}</p>
        </div>
      </div>
      <RouteLine punto={trip.punto} compact origen={trip.origen || 'Palmira'} />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-ink-700">
          <span className="truncate font-semibold">{trip.vehiculo.marca} {trip.vehiculo.modelo}</span>
          <span className="inline-flex items-center gap-1.5"><Users size={14} className="text-ink-400" /><SeatDots total={trip.puestosTotal} free={libres} /><span className="font-semibold tnum">{libres}</span></span>
          <MatchBadge value={match} />
          {requested && <span className="rounded-full bg-brand-950 px-2.5 py-1 text-[12px] font-bold text-white">Solicitado</span>}
        </div>
        <p className="text-[13px] text-ink-500">Aporte <span className="font-display text-[17px] font-extrabold text-ink tnum">{fmtCOP(trip.aporte)}</span></p>
      </div>
    </button>
  );
}

export function EmptyState({ icon: Icon = MapPin, title, body, children }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-100 text-brand"><Icon size={26} /></span>
      <p className="font-display text-lg font-bold text-ink">{title}</p>
      {body && <p className="mt-1.5 max-w-sm text-sm text-ink-500">{body}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2.5">{children}</div>}
    </div>
  );
}

export function HeroArt() {
  const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const road = 'M30 330 C 140 330, 170 250, 260 245 S 400 200, 490 120';
  return (
    <svg viewBox="0 0 520 400" className="h-auto w-full" role="img" aria-label="Ilustración: un carro con tres estudiantes viaja desde Palmira, entre cañaduzales, hasta Univalle en Cali, al pie de los Farallones">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F3F3F3" /><stop offset="1" stopColor="#FFFFFF" /></linearGradient>
        <clipPath id="frame"><rect width="520" height="400" rx="28" /></clipPath>
      </defs>
      <g clipPath="url(#frame)">
        <rect width="520" height="400" fill="url(#sky)" />
        <circle cx="120" cy="86" r="34" fill="#FFFFFF" opacity=".9" />
        {/* Farallones */}
        <path d="M250 210 L320 120 L352 150 L395 88 L440 140 L470 110 L520 160 L520 260 L250 260 Z" fill="#DADADA" />
        <path d="M300 230 L360 165 L392 190 L430 140 L478 196 L520 175 L520 280 L300 280 Z" fill="#BDBDBD" />
        {/* Cañaduzal */}
        <path d="M0 250 Q 130 230 260 262 L260 400 L0 400 Z" fill="#ECECEC" />
        {Array.from({ length: 9 }).map((_, i) => (
          <path key={i} d={`M${-10 + i * 30} 400 L${18 + i * 30} ${262 - i * 2}`} stroke="#CFCFCF" strokeWidth="3" strokeLinecap="round" opacity=".9" />
        ))}
        <path d="M250 270 Q 400 240 520 230 L520 400 L250 400 Z" fill="#F4F4F4" />
        {/* Ciudad */}
        {[[392, 196, 18, 34], [414, 180, 16, 50], [434, 190, 20, 40], [458, 170, 14, 60], [476, 186, 22, 44]].map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} rx="3" fill="#1A1A1A" opacity={0.85 - i * 0.08} />
        ))}
        {/* Vía */}
        <path d={road} fill="none" stroke="#141414" strokeWidth="26" strokeLinecap="round" opacity=".95" />
        <path d={road} fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="10 12" strokeLinecap="round" />
        {/* Pines */}
        <g transform="translate(34 300)">
          <rect x="-6" y="-44" width="76" height="26" rx="13" fill="#FFFFFF" stroke="#E6E6E6" />
          <text x="32" y="-26.5" textAnchor="middle" fontFamily="Manrope, sans-serif" fontWeight="800" fontSize="12" fill="#141414">Palmira</text>
        </g>
        <g transform="translate(470 86)">
          <rect x="-58" y="-24" width="84" height="26" rx="13" fill="#C8102E" />
          <text x="-16" y="-6.5" textAnchor="middle" fontFamily="Manrope, sans-serif" fontWeight="800" fontSize="12" fill="#FFFFFF">Univalle</text>
        </g>
        {/* Carro */}
        <g>
          <g transform="translate(-34 -26)">
            <rect x="4" y="10" width="60" height="26" rx="10" fill="#FFFFFF" stroke="#141414" strokeWidth="2.5" />
            <path d="M14 12 L22 0 H46 L56 12 Z" fill="#FFFFFF" stroke="#141414" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="27" cy="7" r="4.2" fill="#C8102E" />
            <circle cx="38" cy="7" r="4.2" fill="#141414" />
            <circle cx="48" cy="8" r="3.8" fill="#8A8A8A" />
            <circle cx="18" cy="37" r="6" fill="#111111" />
            <circle cx="50" cy="37" r="6" fill="#111111" />
            <rect x="58" y="18" width="6" height="4" rx="2" fill="#E9A83A" />
          </g>
          {reduce
            ? <animateTransform attributeName="transform" type="translate" values="262 243" dur="1s" fill="freeze" />
            : <animateMotion dur="9s" repeatCount="indefinite" rotate="auto" keyPoints="0.06;0.92" keyTimes="0;1" calcMode="linear" path={road} />}
        </g>
      </g>
    </svg>
  );
}
