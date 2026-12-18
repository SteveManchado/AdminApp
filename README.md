# Kairo · HR intranet (demo)

**Live demo: [kairoapp.v3d1.com](https://kairoapp.v3d1.com)** · React · Vite · runs entirely in the browser

A clickable HR intranet built to show clients what their own system could look like. Workers clock in and out by site, log daily activities and request leave or loans; admins see live attendance, approve requests with their payroll impact, issue PDF certificates and payslips, and follow costs by area. Each role has its own views. All data is fictional (a made-up 32-person logistics company) and saved in `localStorage`.

> Documentación completa en español abajo.

---

# Kairo · Intranet de Talento Humano (demo visual)

Maqueta navegable de una intranet de RR.HH. para mostrar a clientes. Incluye turnos, permisos, nómina y finanzas, con datos simulados. **No tiene backend**: todo corre en el navegador y las acciones se guardan en `localStorage`.

- **Producto:** Kairo — *People & Time*
- **Empresa cliente ficticia:** Andina Logística S.A.S. (32 colaboradores)

## Funcionalidades

| Módulo | Trabajador | Administrativo |
|---|---|---|
| Login | Selección de colaborador demo | Acceso de la directora de TH |
| Turnos | Marcar entrada, descanso y salida en vivo; historial y gráfica | Presencia en tiempo real, historial filtrable, análisis por área y ranking de tardanzas |
| Sedes | Elige la sede (Montevideo, Funza, Calle 100) al marcar entrada | Sede visible en presencia en vivo e historial; filtro por sede |
| Actividades | Registro diario por función: tiempo, sede, área, detalle y comprobantes; tareas asignadas | Validar u observar actividades, asignar tareas a uno o varios colaboradores, tablero de tareas y análisis por función/sede/área |
| Permisos | Vacaciones, permisos, licencias, horas extra y préstamos | Bandeja de aprobación con impacto en nómina y comentarios |
| Talento Humano | Certificado laboral y desprendibles en PDF | Emisión de documentos, liquidación de nómina y novedades |
| Financiero | — | Dinero que sale y que se recupera, flujo mensual, costo por área, cartera de préstamos y descuentos por licencias |
| Administración | — | Empleados (alta y edición de salario/turno), ficha con histórico, horarios y cobertura semanal |

Atajos de demo: **"Ver como trabajador/administrador"** y **"Restablecer demo"** en el menú lateral (o "Más" en móvil).

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # genera /dist
```

## Despliegue en Vercel

1. Sube el repositorio a GitHub.
2. En Vercel: **Add New → Project**, importa el repositorio.
3. Vercel detecta Vite automáticamente (build `npm run build`, salida `dist`).
4. `vercel.json` ya incluye la regla para que las rutas (`/admin`, `/app/...`) funcionen al recargar.

## Personalización

- Parámetros de nómina (salario mínimo, auxilio de transporte, recargos, aportes): `src/data/config.js`
- Empresa cliente, turnos y tipos de solicitud: `src/data/config.js`
- Empleados y escenarios simulados: `src/data/seed.js`
- Colores de marca: `src/index.css` (`--color-brand-*`)
- Logo: `src/components/Logo.jsx` y `public/favicon.svg`

Stack: React 19 · Vite 6 · Tailwind CSS 4 · Recharts · jsPDF · lucide-react.
