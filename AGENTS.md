# UniViajes · Reglas del Proyecto

Plataforma de movilidad compartida para estudiantes de la Universidad del Valle (Palmira ↔ Meléndez).

## Stack
- **Frontend:** React 18 + Vite 5 + Tailwind CSS + Lucide (`src/main.jsx`, `src/App.jsx`, `src/ui.jsx`, `src/data.jsx`, `src/db.js`).
- **Datos:** Dual-mode en `src/db.js` — **Supabase** (si `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` están definidos) o **modo local** (estado del navegador con conductores demo).
- **DB:** `supabase/schema.sql` y `supabase/seed.sql`.
- **Deploy:** Vercel (`vercel.json`).

## Reglas clave
- **Mantener compatibilidad dual-mode:** cualquier cambio en `src/db.js` o en los flujos de viajes/solicitudes debe funcionar tanto con Supabase como en modo local sin romper la demo.
- **Reglas de dominio (alineadas con `supabase/schema.sql`):**
  - Correo institucional termina en `@correounivalle.edu.co` y código estudiantil de 9 dígitos.
  - Fechas y validaciones en hora de Colombia (`America/Bogota`); solo viajes de hoy en adelante.
  - No permitir pedir más cupos que los disponibles ni duplicar solicitud del mismo estudiante para el mismo viaje/fecha.
  - Los conductores de demostración no se borran ni editan desde la app.
- **Secretos:** nunca leer ni subir `.env.local`; referenciar `.env.example`.

## Verificación antes de cerrar
- Correr `npm run build` y confirmar que compila sin errores.
- Para cambios de UI o flujo principal, verificar en `npm run dev` (puerto `5173`) en modo local.
