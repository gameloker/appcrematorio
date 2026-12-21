# PetMemories — App Web de Actas de Recepción y Estadísticas

Aplicación web **mobile-first** hecha con **Next.js 16 (JavaScript)**, **Prisma 7** y **PostgreSQL en Supabase** para registrar actas digitales de recepción de mascotas (fiel al formulario físico de PetMemories), capturar firmas táctiles desde el teléfono, gestionar usuarios y visualizar estadísticas en la página principal.

## Requisitos

- Node.js 20+ (probado con v22)
- Una cuenta y proyecto gratuito en [Supabase](https://supabase.com)

## Configuración inicial (Supabase + Prisma)

1. Instala las dependencias (si clonaste el repo):
   ```bash
   npm install
   ```

2. Copia el archivo de ejemplo de variables de entorno:
   ```bash
   cp .env.example .env
   ```

3. En el **Dashboard de Supabase**, ve a **Project Settings → Database → Connection string → URI** y selecciona **Session mode** (puerto `5432`). Pega esa URL en `.env` como `DATABASE_URL`.

4. Genera una clave secreta para las sesiones y pégala en `SESSION_SECRET`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

5. Crea las tablas en Supabase:
   ```bash
   npm run db:push
   ```

6. *(Opcional)* Carga usuarios y actas de ejemplo:
   ```bash
   npm run db:seed
   ```
   - Admin: `admin@petmemories.cl` / `Admin1234!`
   - Receptores: `camila@petmemories.cl`, `matias@petmemories.cl` / `Pet1234!`
   *(Si prefieres no ejecutar el seed, la primera vez que abras `/login` podrás crear tu cuenta de Administrador directamente desde el navegador).*

7. Inicia la app:
   ```bash
   npm run dev
   ```

## Funcionalidades principales

- **Estadísticas en la página principal (`/`)**: filtro por período (Hoy, 7 días, Este mes, Este año, Todo) y por usuario creador, KPIs, gráficos de evolución, especies, género, ranking de usuarios/receptores y principales veterinarias.
- **Nueva Acta (`/actas/nueva`)**: optimizada para teléfono móvil con todos los campos del formulario físico (fecha, hora, folio correlativo automático, cliente/tutor, retiro en veterinaria con autocompletado, especie, género, raza, fechas con cálculo automático de edad, peso referencial con aviso legal, valor del servicio CLP, observaciones y **firmas digitales táctiles**).
- **Comprobante e Impresión (`/actas/[id]`)**: vista fiel al acta física lista para **Imprimir / Guardar PDF** en 1 página, compartir resumen por **WhatsApp**, editar o anular.
- **Listado y Exportación (`/actas`)**: búsqueda por folio, mascota, tutor, teléfono o veterinaria, filtros combinados y descarga en **CSV** compatible con Excel.
- **Usuarios (`/usuarios`)**: solo administradores; permite crear, editar, desactivar cuentas y consultar actas/ingresos por usuario.
- **Mi Perfil (`/perfil`)**: actualizar datos, contraseña y guardar una **firma predeterminada** de receptor para agilizar el registro en terreno.

## Logo personalizado

La app incluye un emblema SVG inspirado en el logo de PetMemories (`src/components/PetMemoriesLogo.js`). Si tienes el archivo PNG oficial de alta resolución, puedes reemplazarlo allí por un `<img src="/logo.png" ... />`.
