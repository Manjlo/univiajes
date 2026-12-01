// Datos de demostración — todos los perfiles, vehículos y cifras son ficticios.

export const DESTINO = 'Univalle — Sede Meléndez';
export const DESTINO_DETALLE = 'Portería principal, Calle 13 #100-00, Cali';

export const PUNTOS = [
  { id: 'bolivar', nombre: 'Parque Bolívar', detalle: 'Centro, frente a la Catedral de Palmira' },
  { id: 'llanogrande', nombre: 'C.C. Llanogrande Plaza', detalle: 'Entrada principal, Calle 31' },
  { id: 'terminal', nombre: 'Terminal de Transportes', detalle: 'Bahía de taxis, Carrera 33' },
  { id: 'unicentro', nombre: 'Unicentro Palmira', detalle: 'Parqueadero externo, Carrera 19' },
  { id: 'zamorano', nombre: 'Barrio Zamorano', detalle: 'Parque principal del barrio' },
];

export const PROGRAMAS = [
  'Ingeniería de Sistemas', 'Ingeniería Industrial', 'Ingeniería Electrónica', 'Ingeniería Civil',
  'Ingeniería Topográfica', 'Ingeniería Química', 'Administración de Empresas', 'Contaduría Pública',
  'Biología', 'Química', 'Física', 'Matemáticas', 'Licenciatura en Literatura', 'Economía', 'Estadística',
];

export const ORIGENES = ['Palmira', 'Rozo (Palmira)', 'Amaime (Palmira)'];

export const CONDUCTORES = [
  { id: 'd1', nombre: 'Laura Martínez', programa: 'Ingeniería de Sistemas', semestre: 7, barrio: 'Barrio Las Mercedes', rating: 4.9, viajes: 86, color: '#2B2B2B', desde: '2025', bio: 'Salgo puntual. Me gusta escuchar podcasts en el camino, pero si prefieres silencio, sin problema.' },
  { id: 'd2', nombre: 'Andrés Rodríguez', programa: 'Administración de Empresas', semestre: 5, barrio: 'Barrio Santa Rita', rating: 4.7, viajes: 41, color: '#8A5A2B', desde: '2025', bio: 'Tengo clases casi todos los días a las 8:00. Espero máximo 5 minutos en el punto de encuentro.' },
  { id: 'd3', nombre: 'Sebastián Gómez', programa: 'Ingeniería Industrial', semestre: 9, barrio: 'Barrio Zamorano', rating: 4.8, viajes: 112, color: '#3B5BA5', desde: '2024', bio: 'Solo tengo un puesto libre porque llevo a mi hermana. Viajo lunes, miércoles y viernes.' },
  { id: 'd4', nombre: 'Valentina Torres', programa: 'Contaduría Pública', semestre: 4, barrio: 'Barrio Alameda', rating: 4.9, viajes: 58, color: '#9C3D6B', desde: '2025', bio: 'También viajo los sábados para las clases de la mañana. Carro con aire acondicionado.' },
  { id: 'd5', nombre: 'Daniel Herrera', programa: 'Ingeniería Electrónica', semestre: 6, barrio: 'Barrio La Emilia', rating: 4.6, viajes: 33, color: '#5B4BA0', desde: '2026', bio: 'Paso por la Recta Cali–Palmira y entro por la Calle 13. Puedo dejarte cerca del edificio de Ingenierías.' },
  { id: 'd6', nombre: 'Camila Ríos', programa: 'Biología', semestre: 3, barrio: 'Barrio Coronado', rating: 4.8, viajes: 19, color: '#B4532A', desde: '2026', bio: 'Primera vez compartiendo carro, ¡pero muy organizada! Confirmo el viaje la noche anterior.' },
  { id: 'd7', nombre: 'Juan Pablo Mejía', programa: 'Ingeniería Civil', semestre: 8, barrio: 'Barrio El Prado', rating: 4.7, viajes: 67, color: '#2F6F7E', desde: '2024', bio: 'Salgo temprano para evitar el trancón de la entrada a Cali. Llevo cargador para celular.' },
];

// days: 1 = lunes … 6 = sábado (0 = domingo)
export const VIAJES_BASE = [
  { id: 't1', driverId: 'd1', hora: '06:30', days: [1, 2, 3, 4, 5], punto: 'bolivar', vehiculo: { marca: 'Chevrolet', modelo: 'Onix 2021', color: 'Gris', placa: 'KTR•••' }, puestosTotal: 3, puestos: 3, aporte: 8000, comentarios: 'Salgo puntual. Punto exacto: esquina de la Catedral.' },
  { id: 't2', driverId: 'd2', hora: '07:00', days: [1, 2, 3, 4, 5], punto: 'llanogrande', vehiculo: { marca: 'Renault', modelo: 'Logan 2019', color: 'Blanco', placa: 'HMQ•••' }, puestosTotal: 3, puestos: 2, aporte: 7000, comentarios: 'Espero máximo 5 minutos.' },
  { id: 't3', driverId: 'd3', hora: '06:00', days: [1, 3, 5], punto: 'zamorano', vehiculo: { marca: 'Mazda', modelo: '2 Sedán 2020', color: 'Rojo', placa: 'JZL•••' }, puestosTotal: 1, puestos: 1, aporte: 9000, comentarios: 'Solo lunes, miércoles y viernes.' },
  { id: 't4', driverId: 'd4', hora: '07:30', days: [1, 2, 3, 4, 5, 6], punto: 'unicentro', vehiculo: { marca: 'Kia', modelo: 'Picanto 2022', color: 'Azul', placa: 'LPW•••' }, puestosTotal: 3, puestos: 3, aporte: 7500, comentarios: 'Aire acondicionado. También sábados.' },
  { id: 't5', driverId: 'd5', hora: '06:45', days: [1, 2, 3, 4, 5], punto: 'terminal', vehiculo: { marca: 'Volkswagen', modelo: 'Gol 2018', color: 'Plata', placa: 'GXS•••' }, puestosTotal: 3, puestos: 2, aporte: 7000, comentarios: 'Te dejo cerca de Ingenierías.' },
  { id: 't6', driverId: 'd6', hora: '07:15', days: [2, 4], punto: 'unicentro', vehiculo: { marca: 'Renault', modelo: 'Sandero 2020', color: 'Negro', placa: 'KDA•••' }, puestosTotal: 3, puestos: 2, aporte: 8000, comentarios: 'Martes y jueves. Confirmo la noche anterior.' },
  { id: 't7', driverId: 'd7', hora: '06:15', days: [1, 2, 3, 4, 5], punto: 'bolivar', vehiculo: { marca: 'Suzuki', modelo: 'Swift 2021', color: 'Blanco', placa: 'JPN•••' }, puestosTotal: 3, puestos: 3, aporte: 8500, comentarios: 'Salgo temprano para evitar el trancón.' },
];

export const DEMO_USER = {
  nombre: 'Mariana López Cárdenas',
  correo: 'mariana.lopez@correounivalle.edu.co',
  programa: 'Ingeniería Topográfica',
  semestre: '5',
  residencia: 'Palmira',
  barrio: 'Barrio Versalles',
  telefono: '300 000 1234',
};

export const fmtCOP = (n) => '$' + Number(n || 0).toLocaleString('es-CO');

export const fmtHora = (h) => {
  if (!h) return '';
  const [H, M] = h.split(':').map(Number);
  const ap = H >= 12 ? 'p. m.' : 'a. m.';
  const h12 = ((H + 11) % 12) + 1;
  return `${h12}:${String(M).padStart(2, '0')} ${ap}`;
};

export const toMin = (h) => { const [H, M] = h.split(':').map(Number); return H * 60 + M; };

export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export const isoDate = (d) => {
  const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, '0'); const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
export const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const fmtFecha = (s) => { const d = parseISO(s); return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`; };
export const fmtFechaCorta = (s) => { const d = parseISO(s); return `${DIAS_CORTOS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`; };

export const nextSchoolDay = () => {
  const d = new Date();
  // si ya pasaron las 8 a. m., sugerir el día siguiente
  if (d.getHours() >= 8) d.setDate(d.getDate() + 1);
  while (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return isoDate(d);
};

export const initials = (name) => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

export const puntoNombre = (id) => PUNTOS.find((p) => p.id === id)?.nombre || id;
export const puntoDetalle = (id) => PUNTOS.find((p) => p.id === id)?.detalle || '';

// Coincidencia: qué tan cerca está la salida de la hora deseada
export const coincidencia = (horaViaje, horaDeseada) => {
  if (!horaDeseada) return null;
  const diff = Math.abs(toMin(horaViaje) - toMin(horaDeseada));
  return Math.max(35, Math.round(100 - diff * 1.3));
};
