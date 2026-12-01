# UniViajes

Plataforma de movilidad compartida para estudiantes de la Universidad del Valle que viajan de Palmira a la sede Meléndez. Prototipo académico de innovación.

- **Frontend:** React 18 + Vite + Tailwind CSS + Lucide
- **Base de datos:** Supabase (PostgreSQL + tiempo real)
- **Despliegue:** Vercel

La app funciona en dos modos:

| Modo | Cuándo | Dónde quedan los datos |
|---|---|---|
| **Supabase** | Si existen `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` | En la base de datos, compartidos entre todos los celulares y en tiempo real |
| **Local** | Si esas variables están vacías | Solo en el navegador de cada persona, con los conductores de demostración |

## Estructura

```
univiajes/
├── index.html
├── src/
│   ├── main.jsx        punto de entrada
│   ├── App.jsx         pantallas y navegación
│   ├── ui.jsx          componentes reutilizables (tarjetas, modal, avatar…)
│   ├── data.jsx        catálogos, puntos de encuentro y utilidades de fecha y hora
│   ├── db.js           capa de datos: Supabase o modo local
│   └── index.css       estilos base de Tailwind
├── supabase/
│   ├── schema.sql      tablas, reglas de cupos, seguridad y tiempo real
│   └── seed.sql        7 conductores y viajes de demostración
├── vercel.json
└── .env.example
```

## 1. Probar en tu computador

```bash
npm install
npm run dev
```

Abre http://localhost:5173. Sin archivo `.env.local` arranca en modo local.

## 2. Crear la base de datos en Supabase

1. Entra a https://supabase.com y crea un proyecto nuevo (región sugerida: `East US` o `São Paulo`).
2. Ve a **SQL Editor → New query**, pega todo el contenido de `supabase/schema.sql` y presiona **Run**.
3. Abre otra consulta, pega `supabase/seed.sql` y presiona **Run**. Quedan 7 conductores y 7 viajes de demostración.
4. Ve a **Project Settings → API** y copia:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`
5. Crea el archivo `.env.local` a partir de `.env.example` con esos dos valores y reinicia `npm run dev`.

Para comprobar que quedó conectada: en el panel, la tarjeta de comunidad dice **En vivo** en lugar de "Datos de demostración".

### Tablas

- **estudiantes:** pasajeros y conductores (nombre, código, correo institucional, programa, semestre, residencia, reputación).
- **viajes:** recorridos recurrentes (`dias`, 1 = lunes … 6 = sábado) o de una fecha puntual (`fecha`).
- **solicitudes:** puestos pedidos por fecha, con estado `pendiente`, `aceptada` o `rechazada`.

### Reglas que aplica la base

- El correo debe terminar en `@correounivalle.edu.co` y el código tener 9 dígitos.
- Un trigger impide pedir más puestos de los que ofrece el viaje en esa fecha.
- Un estudiante no puede pedir dos veces el mismo viaje en la misma fecha.
- Solo se pueden publicar viajes de hoy en adelante (hora de Colombia).
- Los conductores de demostración no se pueden borrar ni editar desde la app.

## 3. Desplegar en Vercel

1. Sube esta carpeta a un repositorio de GitHub:
   ```bash
   git init
   git add .
   git commit -m "UniViajes: primera versión"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/univiajes.git
   git push -u origin main
   ```
2. En https://vercel.com → **Add New → Project**, importa el repositorio. Vercel detecta Vite solo.
3. En **Environment Variables** agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
4. Presiona **Deploy**. Cada `git push` a `main` vuelve a desplegar.

Si cambias las variables después, haz **Redeploy** para que la app las tome (Vite las incluye al compilar).

## Limitaciones del prototipo (léelas antes de compartir el enlace)

- **Sin autenticación real.** El estudiante se identifica por su correo y la sesión queda guardada en su celular. Registrarse de nuevo con el mismo correo recupera la cuenta desde otro dispositivo, pero también significa que cualquiera que conozca un correo podría entrar como esa persona.
- **Datos visibles.** Las políticas de seguridad están abiertas para la clave pública: con la URL de Supabase cualquiera podría leer nombres, correos y teléfonos, o modificar solicitudes. Usa números de contacto ficticios durante las pruebas.
- **Carnet.** La lectura del carnet es simulada. La foto no se sube a ningún servidor; solo se guarda que el estudiante pasó por ese paso.
- **Respuesta de conductores.** Las solicitudes a conductores de demostración se aceptan solas a los 6 segundos. Las solicitudes a conductores reales quedan pendientes.

Para pasar a producción: activar Supabase Auth (enlace al correo institucional), reemplazar las políticas `demo_*` por reglas con `auth.uid()` y ocultar correo y teléfono hasta que el viaje esté confirmado.
