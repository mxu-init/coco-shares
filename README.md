<div align="center">

<img src="assets/readme/hero.svg" alt="CoHispania · COCO-SHARES. Gestión de juntas de accionistas" width="100%">

<br>
<br>

[![Python](https://img.shields.io/badge/Python-3.11%2B-1F2A44?style=flat-square&logo=python&logoColor=F68D2E&labelColor=141C30)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-1F2A44?style=flat-square&logo=fastapi&logoColor=F68D2E&labelColor=141C30)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14%2B-1F2A44?style=flat-square&logo=postgresql&logoColor=F68D2E&labelColor=141C30)](https://www.postgresql.org/)
[![React](https://img.shields.io/badge/React-19-1F2A44?style=flat-square&logo=react&logoColor=F68D2E&labelColor=141C30)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-1F2A44?style=flat-square&logo=vite&logoColor=F68D2E&labelColor=141C30)](https://vite.dev/)
[![MUI](https://img.shields.io/badge/MUI-9-1F2A44?style=flat-square&logo=mui&logoColor=F68D2E&labelColor=141C30)](https://mui.com/)
[![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-1F2A44?style=flat-square&logo=nodedotjs&logoColor=F68D2E&labelColor=141C30)](https://nodejs.org/)
[![Tests](https://img.shields.io/badge/Tests-pytest--bdd%20%C2%B7%20Vitest-1F2A44?style=flat-square&logo=pytest&logoColor=F68D2E&labelColor=141C30)](#tests)

<sub>
<a href="#sobre-el-proyecto">Sobre el proyecto</a> ·
<a href="#funcionalidades">Funcionalidades</a> ·
<a href="#arquitectura">Arquitectura</a> ·
<a href="#puesta-en-marcha">Puesta en marcha</a> ·
<a href="#api">API</a> ·
<a href="#sistema-de-diseño">Diseño</a> ·
<a href="#equipo">Equipo</a>
</sub>

</div>

<img src="assets/readme/divider.svg" width="100%" alt="">

## Sobre el proyecto

**COCO-SHARES** es el portal web con el que **CoHispania** convoca y gestiona sus juntas de accionistas. Reúne en un solo sitio el anuncio de la convocatoria, los datos de cada junta, su documentación oficial, el envío del boletín de representación, la información del accionariado, el consejo de administración y las auditorías de cuentas.

El portal tiene dos zonas:

- **Zona pública.** Cualquier persona ve el anuncio de la junta vigente sin iniciar sesión. Si no hay ninguna convocada, aparece un texto informativo.
- **Zona privada.** Accionistas, managers y administradores entran con su cuenta y acceden a lo que corresponde a su rol.

Es el proyecto final del bootcamp de desarrollo web de **Factoría F5**, desarrollado en equipo para un cliente real a partir de su briefing y de las decisiones acordadas con él en cada reunión.

<details>
<summary><b>Índice</b></summary>

<br>

- [Sobre el proyecto](#sobre-el-proyecto)
- [Funcionalidades](#funcionalidades)
  - [Ciclo de vida de una junta](#ciclo-de-vida-de-una-junta)
  - [Permisos por rol](#permisos-por-rol)
- [Tecnologías](#tecnologías)
- [Arquitectura](#arquitectura)
- [Modelo de datos](#modelo-de-datos)
- [Puesta en marcha](#puesta-en-marcha)
- [Comandos](#comandos)
- [Tests](#tests)
- [API](#api)
- [Seguridad](#seguridad)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Sistema de diseño](#sistema-de-diseño)
- [Forma de trabajo](#forma-de-trabajo)
- [Estado del proyecto](#estado-del-proyecto)
- [Equipo](#equipo)

</details>

## Funcionalidades

Cada rol incluye lo que puede hacer el anterior. El envío del boletín de representación depende de tener ficha de accionista, no del rol.

### Zona pública

- **Anuncio de la junta vigente** con su título, su tipo y sus convocatorias, visible sin iniciar sesión.
- **Activación de cuentas.** No hay registro abierto: el administrador da de alta a cada persona con, al menos, su nombre y su email, y el portal le envía por correo una invitación con un enlace de activación, válido durante 48 horas y de un solo uso. Desde ese enlace la persona completa los datos que falten y elige su contraseña.

### Accionista · `user`

- **Inicio personal** con la próxima junta y accesos directos a lo más habitual.
- **Junta vigente:** tipo (ordinaria o extraordinaria), anuncio, marco legal, primera y segunda convocatoria con fecha, hora, lugar o enlace, y documentación adjunta.
- **Histórico de juntas** con la misma información y su documentación.
- **Descarga de documentos** en PDF: orden del día, actas, informes y la plantilla del boletín de representación.
- **Boletín de representación.** El accionista sube su boletín firmado en PDF y el portal lo envía por correo a la dirección de la sociedad. Se admite uno por junta, hasta las 00:00 del día de la primera convocatoria (hora de Madrid). Si el envío falla, puede reenviarlo. El PDF no se guarda en el servidor.
- **Accionariado:** listado de accionistas con representante, número de acciones, porcentaje y capital social.
- **Consejo de administración:** consejeros con su cargo, tipo de consejero, primer nombramiento y última reelección.
- **Auditorías de cuentas:** informes de auditoría de cada ejercicio, para descargar, y la empresa auditora.
- **Perfil:** consulta y edición de los datos personales.

### Manager · `manager`

- **Crear juntas** en borrador, con el anuncio y el marco legal ya rellenos a partir de los textos por defecto.
- **Editar** juntas en borrador o vigentes (de una vigente no se puede cambiar el tipo) y **borrar** las que siguen en borrador.
- **Publicar** una junta, siempre que tenga anuncio, marco legal y una primera convocatoria con fecha futura. Solo puede haber una vigente. Se puede **despublicar** aunque ya haya recibido boletines: vuelve a borrador y, desde ahí, también se puede borrar.
- **Documentos:** subida de PDF de hasta 25 MB a cualquier junta, también a las del histórico, y borrado.
- **Boletines recibidos:** quién lo envió, a qué dirección, cuándo y si el envío se completó.
- **Consejo de administración:** alta, edición y borrado de consejeros.
- **Auditorías de cuentas:** subida, edición y borrado de los informes de cada ejercicio, y edición del texto de la empresa auditora.
- **Textos editables:** edición de los textos del portal sin tocar código: marco legal y anuncio por defecto, aviso de que no hay junta convocada, información para los accionistas y empresa auditora.

### Administrador · `admin`

- **Usuarios:** alta, consulta, edición y borrado, con búsqueda por nombre, apellidos, email o NIF, filtros por rol, tipo de persona y estado, y paginación.
- **Acceso:** cambio de rol, activación y desactivación de cuentas y restablecimiento de la contraseña, que envía por correo un nuevo enlace de activación.
- **Ficha de accionista:** número de acciones, porcentaje, capital social y representante.
- **Validación de datos:** las personas físicas se identifican con DNI o NIE y las jurídicas con NIF. Una persona jurídica solo puede ser accionista y necesita ficha y representante.
- **Salvaguardas:** nadie puede quitarse el rol de administrador, desactivarse ni borrarse a sí mismo, y siempre queda al menos un administrador activo.

### Ciclo de vida de una junta

<img src="assets/readme/meeting-lifecycle.svg" width="100%" alt="Ciclo de vida de una junta: borrador, vigente e histórico">

La fase de una junta no se guarda: se calcula en cada consulta a partir de su estado (`draft` o `published`) y de la fecha de su última convocatoria. Así una junta nunca se queda como vigente por error cuando ya se ha celebrado.

### Permisos por rol

| Acción | Público | Accionista | Manager | Administrador |
| :--- | :---: | :---: | :---: | :---: |
| Ver el anuncio de la junta vigente | ✓ | ✓ | ✓ | ✓ |
| Consultar juntas, histórico y documentos | | ✓ | ✓ | ✓ |
| Ver el accionariado | | ✓ | ✓ | ✓ |
| Ver y editar el perfil propio | | ✓ | ✓ | ✓ |
| Enviar el boletín de representación (con ficha de accionista) | | ✓ | ✓ | ✓ |
| Ver el consejo y las auditorías | | ✓ | ✓ | ✓ |
| Ver juntas en borrador | | | ✓ | ✓ |
| Crear, editar, publicar y borrar juntas | | | ✓ | ✓ |
| Subir y borrar documentos | | | ✓ | ✓ |
| Consultar los boletines recibidos | | | ✓ | ✓ |
| Gestionar consejo, auditorías y textos editables | | | ✓ | ✓ |
| Gestionar usuarios y fichas de accionista | | | | ✓ |

Los permisos se comprueban en el backend en cada petición. El frontend, además, oculta las rutas y opciones a las que el rol no tiene acceso.

## Tecnologías

<table>
<tr>
<th align="left" width="50%">Backend</th>
<th align="left" width="50%">Frontend</th>
</tr>
<tr>
<td valign="top">

- **Python 3.11+** con **FastAPI** y **Uvicorn**
- **SQLAlchemy 2** como ORM y **Alembic** para las migraciones
- **PostgreSQL 14+** con el driver **psycopg 3**
- **Pydantic Settings** para la configuración desde `.env`
- **PyJWT** para las sesiones y **pwdlib** (Argon2) para las contraseñas
- **python-multipart** para la subida de archivos
- **pytest**, **pytest-bdd** y **HTTPX** para los tests

</td>
<td valign="top">

- **React 19** con **Vite 8** y React Compiler
- **MUI 9** (Material Design) con **Emotion** y Material Icons
- **React Router 7** para la navegación
- **Axios** para las llamadas a la API
- **Vitest**, **Testing Library** y **jsdom** para los tests
- **ESLint** para revisar el código

</td>
</tr>
</table>


## Arquitectura

```mermaid
flowchart LR
    subgraph client["Navegador"]
        spa["React + MUI<br/>Vite"]
    end

    subgraph api["API REST · FastAPI · /api/v1"]
        direction LR
        routers["Routers<br/>rutas y permisos"] --> services["Services<br/>reglas de negocio"]
        services --> repositories["Repositories<br/>consultas"]
        repositories --> models["Models<br/>SQLAlchemy"]
    end

    spa -- "JSON + JWT" --> routers
    models --> db[("PostgreSQL")]
    services ----> uploads[["uploads/<br/>documentos PDF"]]
    services ----> smtp(["Servidor SMTP<br/>invitaciones y boletines"])

    classDef brand fill:#1F2A44,stroke:#1F2A44,color:#FFFFFF
    classDef accent fill:#FEF1E5,stroke:#F68D2E,color:#1F2A44
    class spa,routers,services,repositories,models brand
    class db,uploads,smtp accent
    style client fill:#F5F6F8,stroke:#C9C9CE,color:#1F2A44
    style api fill:#F5F6F8,stroke:#C9C9CE,color:#1F2A44
    linkStyle default stroke:#F68D2E,stroke-width:2px
```

- **Frontend.** Aplicación de una sola página en React. Guarda el token de sesión y lo envía en cada petición con la cabecera `Authorization: Bearer`.
- **Backend por capas.** Cada petición recorre `router → service → repository → model`. El router define la ruta y quién puede usarla, el service aplica las reglas de negocio, el repository habla con la base de datos y el model describe la tabla.
- **Archivos.** Los PDF de las juntas y los informes de auditoría se guardan en la carpeta `uploads/` con un nombre aleatorio; la base de datos solo guarda su ruta.
- **Correo.** Por SMTP se envían las invitaciones y los enlaces para restablecer la contraseña, y los boletines de representación como adjunto. Los boletines no se guardan en el servidor; solo queda el registro del envío.
- **Fechas.** Todas las reglas de plazos se calculan con la hora de Madrid (`Europe/Madrid`).

## Modelo de datos

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#E9ECF3", "primaryTextColor": "#dfdfdf", "primaryBorderColor": "#b0c8ff", "lineColor": "#F68D2E", "textColor": "#222430", "attributeBackgroundColorOdd": "#FFFFFF", "attributeBackgroundColorEven": "#F5F6F8"}}}%%
erDiagram
    app_user ||--o| shareholder : "tiene"
    app_user |o--o{ meeting : "crea"
    app_user |o--o{ document : "sube"
    app_user |o--o{ page_content : "edita"
    app_user |o--o{ audit_report : "sube"
    meeting ||--|{ meeting_call : "convoca"
    meeting ||--o{ document : "incluye"
    meeting ||--o{ representation_form : "recibe"
    shareholder ||--o{ representation_form : "envía"

    app_user {
        int id PK
        string role "admin · manager · user"
        string person_type "individual · legal_entity"
        string first_name
        string last_name
        string tax_id UK
        string email UK
        string phone
        string address
        string password_hash
        bool is_active
    }
    shareholder {
        int id PK
        int user_id FK, UK
        string representative_name
        string representative_tax_id
        bigint shares_count
        decimal shares_percentage
        decimal share_capital
    }
    meeting {
        int id PK
        int created_by FK
        string type "ordinary · extraordinary"
        string title
        text announcement
        text legal_terms
        string status "draft · published"
        datetime published_at
    }
    meeting_call {
        int id PK
        int meeting_id FK
        int call_number "1 · 2"
        datetime starts_at
        string location
        string online_url
    }
    document {
        int id PK
        int meeting_id FK
        int uploaded_by FK
        string title
        string file_path
        datetime uploaded_at
    }
    representation_form {
        int id PK
        int meeting_id FK
        int shareholder_id FK
        string sent_to
        datetime sent_at
        string status "sent · failed"
    }
    page_content {
        int id PK
        string page_key UK
        string title
        text body
        int updated_by FK
    }
    board_member {
        int id PK
        string full_name
        string position
        string director_type
        date first_appointed_at
        date last_reelected_at
    }
    audit_report {
        int id PK
        int uploaded_by FK
        int fiscal_year
        string auditor_name
        string file_path
        datetime uploaded_at
    }
```

Reglas que garantiza la propia base de datos:

- Un accionista solo puede tener **un boletín por junta** (`meeting_id` + `shareholder_id` únicos).
- Cada junta tiene como mucho **una primera y una segunda convocatoria** (`call_number` vale 1 o 2 y no se repite).
- El email y el NIF de cada usuario son únicos, y un usuario tiene como máximo una ficha de accionista.
- Las acciones y el capital social no pueden ser negativos, y el porcentaje va de 0 a 100.
- Si se borra un usuario, sus juntas, documentos, textos e informes de auditoría se conservan sin autor.

La justificación completa de cada tabla y relación está en la documentación del modelo de datos del equipo.

## Puesta en marcha

### Requisitos

| Herramienta | Versión |
| :--- | :--- |
| Python | 3.11 o superior |
| Node.js | 22.12 o superior |
| PostgreSQL | 14 o superior, con pgAdmin o `psql` |
| Git | Cualquier versión reciente |

### 1. Clonar el repositorio

```bash
git clone https://github.com/mxu-init/coco-shares.git
cd coco-shares
```

### 2. Backend

Desde la raíz del repositorio, entra en `back/`. Todos los pasos de este apartado se ejecutan ahí.

```bash
cd back
```

1. **Crear la base de datos** vacía en PostgreSQL, por ejemplo `coco_shares`.

2. **Configurar el entorno.** Copia `.env.example` a `.env` y rellena al menos `DB_NAME`, `DB_PASSWORD`, `JWT_SECRET` y las variables `FIRST_ADMIN_*`.

   ```bash
   cp .env.example .env
   ```

   Para generar un `JWT_SECRET` seguro:

   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(64))"
   ```

3. **Crear y activar el entorno virtual.**

   ```bash
   python -m venv venv
   ```

   | Sistema | Comando para activarlo |
   | :--- | :--- |
   | Windows (Git Bash) | `source venv/Scripts/activate` |
   | Windows (PowerShell) | `venv\Scripts\Activate.ps1` |
   | Linux / macOS | `source venv/bin/activate` |

4. **Instalar las dependencias.**

   ```bash
   python -m pip install -r requirements.txt
   ```

5. **Crear las tablas** con las migraciones. Hay que repetirlo cada vez que llegue una migración nueva a `alembic/versions/`.

   ```bash
   alembic upgrade head
   ```

6. **Cargar los datos iniciales:** el primer administrador y los textos por defecto. Se puede ejecutar varias veces sin duplicar nada.

   ```bash
   python -m seeders
   ```

7. **Arrancar la API.**

   ```bash
   uvicorn app.main:app --reload
   ```

   | Recurso | Dirección |
   | :--- | :--- |
   | API | <http://localhost:8000/api/v1> |
   | Documentación interactiva (Swagger) | <http://localhost:8000/docs> |
   | Estado del servicio | <http://localhost:8000/api/v1/health> |

### 3. Frontend

En otra terminal, desde la raíz del repositorio:

```bash
cd front
cp .env.example .env
npm install
npm run dev
```

La aplicación queda disponible en <http://localhost:5173>. La variable `VITE_API_URL` del `.env` indica dónde está la API.

### 4. Primer acceso

Inicia sesión con el email y la contraseña definidos en `FIRST_ADMIN_EMAIL` y `FIRST_ADMIN_PASSWORD`. Desde **Gestión → Usuarios** se dan de alta el resto de cuentas: al crear cada una, el portal le envía por correo la invitación con su enlace de activación.

> [!IMPORTANT]
> El archivo `.env` nunca se sube al repositorio. Para que se envíen las invitaciones, los enlaces para restablecer la contraseña y los boletines de representación hay que configurar las variables `SMTP_*`, `REPRESENTATION_EMAIL` y `FRONTEND_URL`. Si falta la configuración del correo, el envío del boletín responde con un error `502` y queda registrado como fallido.

<details>
<summary><b>Variables de entorno</b></summary>

<br>

**Backend** · `back/.env`

| Variable | Obligatoria | Por defecto | Para qué sirve |
| :--- | :---: | :--- | :--- |
| `APP_NAME` · `APP_VERSION` · `APP_DESCRIPTION` | ✓ | | Nombre, versión y descripción que muestra la documentación de la API |
| `DB_HOST` | ✓ | | Servidor de PostgreSQL |
| `DB_PORT` | | `5432` | Puerto de PostgreSQL |
| `DB_NAME` · `DB_USER` · `DB_PASSWORD` | ✓ | | Base de datos y credenciales |
| `DRIVER_NAME` | | `postgresql+psycopg` | Driver de conexión de SQLAlchemy |
| `JWT_SECRET` | ✓ | | Clave con la que se firman los tokens |
| `JWT_EXPIRE_MINUTES` | | `60` | Duración de la sesión |
| `CORS_ORIGINS` | | `http://localhost:5173` | Orígenes permitidos, separados por comas |
| `FRONTEND_URL` | | `http://localhost:5173` | Dirección pública del portal, sin barra final, con la que se construyen los enlaces de los correos |
| `UPLOAD_DIR` | | `uploads` | Carpeta donde se guardan los PDF |
| `SMTP_HOST` · `SMTP_PORT` · `SMTP_USER` · `SMTP_PASSWORD` | | puerto `587` | Servidor de correo saliente |
| `SMTP_FROM` | | | Remitente de los correos |
| `SMTP_USE_TLS` | | `true` | Cifrado de la conexión con el servidor de correo |
| `REPRESENTATION_EMAIL` | | | Dirección que recibe los boletines de representación |
| `FIRST_ADMIN_EMAIL` · `FIRST_ADMIN_PASSWORD` | ✓ | | Acceso del primer administrador |
| `FIRST_ADMIN_FIRST_NAME` · `FIRST_ADMIN_LAST_NAME` · `FIRST_ADMIN_TAX_ID` | ✓ | | Datos personales del primer administrador |

`app/core/config.py` fija además el prefijo `/api/v1`, la zona horaria `Europe/Madrid`, el algoritmo `HS256` y el tamaño máximo de 25 MB por PDF.

**Frontend** · `front/.env`

| Variable | Por defecto en `.env.example` | Para qué sirve |
| :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:8000/api/v1` | Dirección base de la API |

</details>

## Comandos

| Dónde | Comando | Qué hace |
| :--- | :--- | :--- |
| `back/` | `uvicorn app.main:app --reload` | Arranca la API y la reinicia con cada cambio |
| `back/` | `alembic upgrade head` | Aplica las migraciones pendientes |
| `back/` | `python -m seeders` | Carga el primer administrador y los textos por defecto |
| `back/` | `pytest` | Ejecuta los tests del backend |
| `front/` | `npm run dev` | Arranca el frontend en modo desarrollo |
| `front/` | `npm run build` | Genera la versión de producción en `dist/` |
| `front/` | `npm run preview` | Sirve en local la versión de producción |
| `front/` | `npm test` | Ejecuta los tests del frontend |
| `front/` | `npm run lint` | Revisa el código con ESLint |

## Tests

**Backend.** Los tests se escriben como escenarios Gherkin con `pytest-bdd` (`back/tests/features/`) y cubren el login, los permisos por rol, las juntas, los documentos, los boletines, los usuarios, el consejo, las auditorías, los textos editables y el manejo de errores. Usan una base de datos temporal en memoria y un servidor de correo simulado, así que no necesitan PostgreSQL ni SMTP.

```gherkin
Scenario: A shareholder cannot send a second representation form
  Given a current meeting whose first call is in 30 days
  And the shareholder already has a representation form with the status "sent"
  When the shareholder sends a signed PDF for that meeting
  Then the response status is 409
  And the response detail is "El boletín de representación de esta junta ya se ha enviado"
  And the company receives no email
```

**Frontend.** Vitest con Testing Library sobre jsdom. Cada test vive junto a su componente, página o servicio (`*.test.jsx`).

Antes de abrir un Pull Request se ejecutan `pytest`, `npm test` y `npm run lint`, y los tres deben terminar sin errores.

## API

La API sigue el estilo REST bajo el prefijo `/api/v1`. Con el backend arrancado, la documentación interactiva está en <http://localhost:8000/docs>.

**Autenticación.** `POST /auth/token` recibe el email (campo `username`) y la contraseña como formulario y devuelve un token JWT. Ese token se envía en el resto de peticiones con la cabecera `Authorization: Bearer <token>`.

<details>
<summary><b>Sesión y cuenta</b></summary>

<br>

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/token` | Público | Inicia sesión y devuelve el token |
| `POST` | `/auth/activation-details` | Público | Datos que faltan por completar al activar la cuenta |
| `POST` | `/auth/activate` | Público | Activa la cuenta con el enlace y fija la contraseña |
| `GET` | `/auth/me` | Con sesión | Datos del usuario conectado |
| `PATCH` | `/auth/me` | Con sesión | Edita el perfil propio |

</details>

<details>
<summary><b>Zona pública</b></summary>

<br>

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/public/meeting` | Público | Anuncio y convocatorias de la junta vigente |
| `GET` | `/public/no-active-meeting` | Público | Texto que se muestra cuando no hay junta convocada |
| `GET` | `/health` | Público | Estado del servicio |

</details>

<details>
<summary><b>Juntas</b></summary>

<br>

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/meetings/current` | Con sesión | Junta vigente con todos sus datos |
| `GET` | `/meetings` | Con sesión | Listado de juntas; admite el filtro `phase` (`draft`, `current`, `historic`) |
| `GET` | `/meetings/{meeting_id}` | Con sesión | Detalle de una junta; los borradores solo los ven manager y admin |
| `GET` | `/meetings/default-texts` | Manager, admin | Anuncio y marco legal por defecto para una junta nueva |
| `POST` | `/meetings` | Manager, admin | Crea una junta en borrador |
| `PATCH` | `/meetings/{meeting_id}` | Manager, admin | Edita una junta en borrador o vigente |
| `DELETE` | `/meetings/{meeting_id}` | Manager, admin | Borra una junta en borrador |
| `PATCH` | `/meetings/{meeting_id}/status` | Manager, admin | Publica o despublica una junta |

</details>

<details>
<summary><b>Documentos</b></summary>

<br>

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/meetings/{meeting_id}/documents` | Con sesión | Documentos de una junta |
| `POST` | `/meetings/{meeting_id}/documents` | Manager, admin | Sube un PDF (formulario con `title` y `file`) |
| `GET` | `/documents/{document_id}/file` | Con sesión | Descarga un documento |
| `DELETE` | `/documents/{document_id}` | Manager, admin | Borra un documento y su archivo |

</details>

<details>
<summary><b>Boletines de representación</b></summary>

<br>

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/meetings/{meeting_id}/representation-forms/me` | Accionista | Estado del boletín propio y plazo de envío |
| `POST` | `/meetings/{meeting_id}/representation-forms` | Accionista | Envía el boletín firmado por correo |
| `GET` | `/meetings/{meeting_id}/representation-forms` | Manager, admin | Boletines recibidos para una junta |

</details>

<details>
<summary><b>Usuarios y accionistas</b></summary>

<br>

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/shareholders` | Con sesión | Listado paginado del accionariado |
| `GET` | `/page-contents/shareholder-info` | Con sesión | Texto informativo para los accionistas |
| `GET` | `/users` | Admin | Usuarios con búsqueda, filtros y paginación |
| `POST` | `/users` | Admin | Crea un usuario y le envía la invitación por correo |
| `GET` | `/users/{user_id}` | Admin | Detalle de un usuario |
| `PATCH` | `/users/{user_id}` | Admin | Edita los datos y el rol |
| `PATCH` | `/users/{user_id}/status` | Admin | Activa o desactiva la cuenta |
| `PATCH` | `/users/{user_id}/password` | Admin | Envía por correo un nuevo enlace de activación |
| `DELETE` | `/users/{user_id}` | Admin | Borra un usuario |
| `POST` | `/users/{user_id}/shareholder` | Admin | Crea la ficha de accionista |
| `PATCH` | `/users/{user_id}/shareholder` | Admin | Edita la ficha de accionista |
| `DELETE` | `/users/{user_id}/shareholder` | Admin | Borra la ficha de accionista |

</details>

<details>
<summary><b>Consejo de administración</b></summary>

<br>

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/board-members` | Con sesión | Listado de consejeros |
| `POST` | `/board-members` | Manager, admin | Añade un consejero |
| `PATCH` | `/board-members/{board_member_id}` | Manager, admin | Edita un consejero |
| `DELETE` | `/board-members/{board_member_id}` | Manager, admin | Borra un consejero |

</details>

<details>
<summary><b>Auditorías de cuentas</b></summary>

<br>

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/audit-reports` | Con sesión | Informes de auditoría |
| `GET` | `/audit-reports/{audit_report_id}/file` | Con sesión | Descarga el PDF de un informe |
| `POST` | `/audit-reports` | Manager, admin | Sube un informe |
| `PATCH` | `/audit-reports/{audit_report_id}` | Manager, admin | Edita un informe |
| `DELETE` | `/audit-reports/{audit_report_id}` | Manager, admin | Borra un informe |

</details>

<details>
<summary><b>Textos editables</b></summary>

<br>

| Método | Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/page-contents` | Manager, admin | Todos los textos editables |
| `GET` | `/page-contents/audit-firm` | Con sesión | Texto de la empresa auditora |
| `PATCH` | `/page-contents/{page_key}` | Manager, admin | Edita un texto |

</details>

**Errores.** Todas las respuestas de error tienen el mismo formato, con el mensaje en español:

```json
{ "detail": "Junta no encontrada" }
```

| Código | Significado |
| :--- | :--- |
| `401` | No hay sesión o ha caducado |
| `403` | Hay sesión, pero el rol no tiene permiso |
| `404` | El recurso no existe o no es visible para ese rol |
| `409` | La operación choca con el estado actual (por ejemplo, un segundo boletín) |
| `413` | El PDF supera los 25 MB |
| `422` | Datos no válidos; incluye el campo `errors` con el detalle de cada campo |
| `502` | No se ha podido enviar el correo |

## Seguridad

- **Contraseñas** cifradas con Argon2. Deben tener entre 8 y 128 caracteres e incluir mayúsculas, minúsculas, números y algún símbolo (`!@#$%&*?-_+=`).
- **Sesiones** con tokens JWT firmados (HS256) que caducan a los 60 minutos por defecto. Una cuenta desactivada deja de tener acceso en la siguiente petición.
- **Enlaces de activación** de 48 horas que dejan de servir en cuanto se usan.
- **Permisos** comprobados en el backend en cada endpoint según el rol.
- **Archivos:** solo se aceptan PDF, se comprueba el contenido real del archivo y no solo su extensión, se limita el tamaño y se guardan con nombres aleatorios.
- **Datos personales:** el boletín firmado no se almacena; viaja solo en el correo a la sociedad.
- **Configuración sensible** fuera del repositorio, en archivos `.env`.

## Estructura del proyecto

```text
coco-shares/
├── back/
│   ├── alembic/            migraciones de la base de datos
│   ├── app/
│   │   ├── api/            routers de cada recurso y api_router.py
│   │   ├── core/           configuración, base de datos, seguridad, enums y errores
│   │   ├── models/         tablas (SQLAlchemy)
│   │   ├── repositories/   consultas a la base de datos
│   │   ├── schemas/        validación de entrada y salida (Pydantic)
│   │   ├── services/       reglas de negocio, archivos y correo
│   │   └── main.py         creación de la app, CORS y manejo de errores
│   ├── seeders/            primer administrador y textos por defecto
│   ├── tests/              tests y escenarios Gherkin
│   ├── .env.example
│   └── requirements.txt
└── front/
    ├── public/
    ├── src/
    │   ├── assets/         logotipos y tipografía Open Sans
    │   ├── components/     componentes reutilizables
    │   ├── hooks/          lógica compartida entre componentes
    │   ├── pages/          una carpeta por pantalla
    │   ├── services/       llamadas a la API
    │   ├── theme.js        tema de MUI con la identidad de CoHispania
    │   └── App.jsx         rutas y protección por rol
    ├── .env.example
    └── package.json
```

Los archivos del backend siguen el patrón `<entidad>_<capa>.py` (por ejemplo `meeting_service.py`) y los componentes del frontend tienen cada uno su carpeta con el mismo nombre.

## Sistema de diseño

<img src="assets/readme/design-system.svg" width="100%" alt="Sistema de diseño: paleta de CoHispania, proporción 60 · 30 · 10 y tipografía Open Sans">

La interfaz se construye con **Material Design** a través de MUI, como pidió el cliente, y se adapta a la identidad de CoHispania con un tema propio (`front/src/theme.js`).

- **Mobile-first.** Se diseña primero para el móvil y se amplía a partir de los cortes de 600, 900, 1200 y 1536 px.
- **Color 60 · 30 · 10.** Neutros para la base, azul CoHispania para la estructura y naranja solo para destacar.
- **Accesibilidad.** El naranja nunca se usa como texto sobre blanco ni con texto blanco encima: los botones naranjas llevan texto azul y los textos en naranja usan el tono `accentText`. Las zonas táctiles miden al menos 48 px.
- **Gesto de marca.** La barra vertical naranja del logotipo acompaña al título de cada página.
- **Tono.** Formal, tratando de usted, sin emojis y con mayúscula solo al inicio.
- **Iconos.** Material Icons en su variante Outlined.

## Forma de trabajo

```mermaid
%%{init: {"theme": "base", "themeVariables": {"git0": "#1F2A44", "git1": "#F68D2E", "git2": "#656775", "git3": "#A3520C", "gitBranchLabel0": "#FFFFFF", "gitBranchLabel1": "#1F2A44", "gitBranchLabel2": "#FFFFFF", "gitBranchLabel3": "#FFFFFF", "commitLabelColor": "#222430", "commitLabelBackground": "#F5F6F8"}, "gitGraph": {"showCommitLabel": false}}}%%
gitGraph
    commit
    branch dev
    checkout dev
    commit
    branch feature/CS-22-create-meeting
    checkout feature/CS-22-create-meeting
    commit
    commit
    checkout dev
    branch feature/CS-28-upload-documents
    checkout feature/CS-28-upload-documents
    commit
    commit
    checkout dev
    merge feature/CS-22-create-meeting
    checkout feature/CS-28-upload-documents
    merge dev
    commit
    checkout dev
    merge feature/CS-28-upload-documents
```

- **Ramas.** Cada tarea sale de `dev` en una rama `feature/CS-XX-descripcion-corta`, con el número de su tarea en Jira.
- **Pull Requests** siempre hacia `dev`, revisados y aprobados por el resto del equipo antes de integrarse.
- **Antes de abrir un PR** se trae lo último de `dev` a la rama, se resuelven los conflictos y se pasan los tests y ESLint.
- **Commits** en inglés con el formato `<type>(<scope>): <description>`, en imperativo y minúsculas. Tipos: `feat`, `fix`, `refactor`, `test`, `docs` y `chore`.
- **Código** en inglés y textos visibles para el usuario en español. Sin código comentado, sin imports sin usar y sin valores mágicos: las constantes de negocio viven en `core/config.py` o como constantes con nombre.

## Estado del proyecto

| Módulo | Estado |
| :--- | :--- |
| Inicio público y privado | Terminado |
| Inicio y cierre de sesión, activación de cuentas | Terminado |
| Gestión de usuarios y fichas de accionista | Terminado |
| Listado de accionistas y perfil | Terminado |
| Juntas: creación, edición, publicación y borrado | Terminado |
| Junta vigente e histórico | Terminado |
| Documentos: subida, descarga y borrado | Terminado |
| Boletín de representación: plantilla, envío y recepción | Terminado |
| Edición de los textos de la plataforma | Terminado |
| Consejo de administración | Terminado |
| Auditorías de cuentas | Terminado |

## Equipo

<table>
<tr>
<td align="center" width="20%"><a href="https://github.com/webcartaonline"><img src="https://github.com/webcartaonline.png?size=160" width="80" alt=""><br><sub><b>Juan Camilo Piamba Uribe</b></sub></a></td>
<td align="center" width="20%"><a href="https://github.com/cristinarodriguezl-dev"><img src="https://github.com/cristinarodriguezl-dev.png?size=160" width="80" alt=""><br><sub><b>Cristina Rodríguez</b></sub></a></td>
<td align="center" width="20%"><a href="https://github.com/mjrr39sevilla"><img src="https://github.com/mjrr39sevilla.png?size=160" width="80" alt=""><br><sub><b>María José Rodríguez Ramos</b></sub></a></td>
<td align="center" width="20%"><a href="https://github.com/mxu-init"><img src="https://github.com/mxu-init.png?size=160" width="80" alt=""><br><sub><b>Mauricio Rodríguez López</b></sub></a></td>
<td align="center" width="20%"><a href="https://github.com/Willfredy742"><img src="https://github.com/Willfredy742.png?size=160" width="80" alt=""><br><sub><b>Willfredy Sacedo</b></sub></a></td>
</tr>
</table>

<br>

<img src="assets/readme/footer.svg" width="100%" alt="COCO-SHARES · Portal de juntas de accionistas para CoHispania">

<sub>Proyecto desarrollado con fines formativos para CoHispania. La marca, los logotipos y la tipografía corporativa pertenecen a CoHispania.</sub>
