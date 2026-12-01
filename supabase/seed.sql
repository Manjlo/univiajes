-- ════════════════════════════════════════════════════════════════════
-- UniViajes · Datos de demostración (perfiles y vehículos ficticios)
-- Ejecuta después de schema.sql. Se puede volver a ejecutar sin duplicar datos.
-- ════════════════════════════════════════════════════════════════════

insert into public.estudiantes (id, nombre, programa, semestre, residencia, barrio, rating, viajes_realizados, color, bio, carnet_verificado, es_demo) values
  ('00000000-0000-4000-8000-000000000001', 'Laura Martínez',    'Ingeniería de Sistemas',     7, 'Palmira', 'Barrio Las Mercedes', 4.9,  86, '#2B2B2B', 'Salgo puntual. Me gusta escuchar podcasts en el camino, pero si prefieres silencio, sin problema.', true, true),
  ('00000000-0000-4000-8000-000000000002', 'Andrés Rodríguez',  'Administración de Empresas', 5, 'Palmira', 'Barrio Santa Rita',   4.7,  41, '#8A5A2B', 'Tengo clases casi todos los días a las 8:00. Espero máximo 5 minutos en el punto de encuentro.', true, true),
  ('00000000-0000-4000-8000-000000000003', 'Sebastián Gómez',   'Ingeniería Industrial',      9, 'Palmira', 'Barrio Zamorano',     4.8, 112, '#3B5BA5', 'Solo tengo un puesto libre porque llevo a mi hermana. Viajo lunes, miércoles y viernes.', true, true),
  ('00000000-0000-4000-8000-000000000004', 'Valentina Torres',  'Contaduría Pública',         4, 'Palmira', 'Barrio Alameda',      4.9,  58, '#9C3D6B', 'También viajo los sábados para las clases de la mañana. Carro con aire acondicionado.', true, true),
  ('00000000-0000-4000-8000-000000000005', 'Daniel Herrera',    'Ingeniería Electrónica',     6, 'Palmira', 'Barrio La Emilia',    4.6,  33, '#5B4BA0', 'Paso por la Recta Cali–Palmira y entro por la Calle 13. Puedo dejarte cerca del edificio de Ingenierías.', true, true),
  ('00000000-0000-4000-8000-000000000006', 'Camila Ríos',       'Biología',                   3, 'Palmira', 'Barrio Coronado',     4.8,  19, '#B4532A', 'Primera vez compartiendo carro, ¡pero muy organizada! Confirmo el viaje la noche anterior.', true, true),
  ('00000000-0000-4000-8000-000000000007', 'Juan Pablo Mejía',  'Ingeniería Civil',           8, 'Palmira', 'Barrio El Prado',     4.7,  67, '#2F6F7E', 'Salgo temprano para evitar el trancón de la entrada a Cali. Llevo cargador para celular.', true, true)
on conflict (id) do update set
  nombre = excluded.nombre, programa = excluded.programa, semestre = excluded.semestre, barrio = excluded.barrio,
  rating = excluded.rating, viajes_realizados = excluded.viajes_realizados, color = excluded.color, bio = excluded.bio;

insert into public.viajes (id, conductor_id, dias, hora, punto, punto_detalle, vehiculo_marca, vehiculo_modelo, vehiculo_color, vehiculo_placa, puestos_total, puestos, aporte, comentarios) values
  ('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000001', '{1,2,3,4,5}',   '06:30', 'bolivar',     'Centro, frente a la Catedral de Palmira',  'Chevrolet',  'Onix 2021',    'Gris',   'KTR•••', 3, 3, 8000, 'Salgo puntual. Punto exacto: esquina de la Catedral.'),
  ('00000000-0000-4000-9000-000000000002', '00000000-0000-4000-8000-000000000002', '{1,2,3,4,5}',   '07:00', 'llanogrande', 'Entrada principal, Calle 31',              'Renault',    'Logan 2019',   'Blanco', 'HMQ•••', 3, 2, 7000, 'Espero máximo 5 minutos.'),
  ('00000000-0000-4000-9000-000000000003', '00000000-0000-4000-8000-000000000003', '{1,3,5}',       '06:00', 'zamorano',    'Parque principal del barrio',              'Mazda',      '2 Sedán 2020', 'Rojo',   'JZL•••', 1, 1, 9000, 'Solo lunes, miércoles y viernes.'),
  ('00000000-0000-4000-9000-000000000004', '00000000-0000-4000-8000-000000000004', '{1,2,3,4,5,6}', '07:30', 'unicentro',   'Parqueadero externo, Carrera 19',          'Kia',        'Picanto 2022', 'Azul',   'LPW•••', 3, 3, 7500, 'Aire acondicionado. También sábados.'),
  ('00000000-0000-4000-9000-000000000005', '00000000-0000-4000-8000-000000000005', '{1,2,3,4,5}',   '06:45', 'terminal',    'Bahía de taxis, Carrera 33',               'Volkswagen', 'Gol 2018',     'Plata',  'GXS•••', 3, 2, 7000, 'Te dejo cerca de Ingenierías.'),
  ('00000000-0000-4000-9000-000000000006', '00000000-0000-4000-8000-000000000006', '{2,4}',         '07:15', 'unicentro',   'Parqueadero externo, Carrera 19',          'Renault',    'Sandero 2020', 'Negro',  'KDA•••', 3, 2, 8000, 'Martes y jueves. Confirmo la noche anterior.'),
  ('00000000-0000-4000-9000-000000000007', '00000000-0000-4000-8000-000000000007', '{1,2,3,4,5}',   '06:15', 'bolivar',     'Centro, frente a la Catedral de Palmira',  'Suzuki',     'Swift 2021',   'Blanco', 'JPN•••', 3, 3, 8500, 'Salgo temprano para evitar el trancón.')
on conflict (id) do update set
  dias = excluded.dias, hora = excluded.hora, punto = excluded.punto, punto_detalle = excluded.punto_detalle,
  puestos_total = excluded.puestos_total, puestos = excluded.puestos, aporte = excluded.aporte, comentarios = excluded.comentarios;
