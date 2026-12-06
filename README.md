# 🛒 Shop-Univalle

**Plataforma de comercio electrónico de la comunidad universitaria de la Universidad del Valle.**

Shop-Univalle es un proyecto de desarrollo de software que busca construir una plataforma de comercio electrónico mediante una arquitectura basada en microservicios y arquitectura hexagonal, permitiendo organizar, administrar y gestionar los diferentes componentes de la aplicación de manera independiente.

---

## 📌 Estado del proyecto

**En desarrollo** 🚧

El proyecto se encuentra en fase de construcción e integración de sus componentes.

## 🏗️ Arquitectura del proyecto

El sistema utiliza una arquitectura de microservicios y hexagonal, separando las responsabilidades de la aplicación en diferentes componentes.

```text
Shop-Univalle/
│
├── api-gateway/             # Punto de entrada de las solicitudes
├── docs/                    # Documentacion
│
├── frontend/                # Aplicación web
│
├── services/
│   ├── catalog-service/     # Productos, API REST y MongoDB
│   ├── user-service/        # Registro y persistencia de usuarios
│   ├── orders-service/      # Carritos y pedidos
│   ├── payments-service/    # Pendiente
│   ├── search-service/      # Sugerencias de búsqueda del catálogo
│   └── recommendation-service/ # Preferencias y recomendaciones
│
├── compose.yaml             # Orquestación de contenedores
│
├── .env.example             # Ejemplo de variables de entorno
├── .gitignore               # Archivos excluidos de Git
└── README.md                # Documentación principal
```

### Componentes principales

| Componente | Descripción | Tecnología |
|---|---|---|
| Frontend | Interfaz de usuario de la aplicación. | React, TypeScript y Vite |
| API Gateway | Punto de entrada y gestión de solicitudes hacia los servicios. | NestJS |
| Catalog Service | Tiendas, productos y categorías aislados por perfil; moderación por administrativos. | NestJS, MongoDB |
| User Service | Autenticación, perfiles de tienda y direcciones de entrega. | NestJS, MongoDB |
| Orders Service | Carritos y pedidos independientes por comprador y tienda. | NestJS, MongoDB |
| Recommendation Service | Recomendaciones por categorías elegidas con consentimiento. | NestJS, MongoDB |
| Search Service | Sugerencias parciales de productos; consulta el catálogo mediante HTTP. | NestJS |
| Payments | Componente planificado, todavía sin implementación. | Pendiente |
| Compose | Frontend, gateway, microservicios y bases de datos de cada servicio con persistencia. | Docker Compose |

## 🛠️ Tecnologías utilizadas

**Frontend**
- React
- TypeScript
- Vite
- CSS

**Backend**
- Node.js
- NestJS
- TypeScript

**Infraestructura y herramientas**
- Docker
- Docker Compose
- Git
- GitHub
- npm

## ⚙️ Requisitos previos

Antes de ejecutar el proyecto, asegúrate de tener instaladas las siguientes herramientas:

- [Node.js](https://nodejs.org/) 24.15 o superior (o 22.22.3 o superior).
- [npm](https://www.npmjs.com/)
- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (para MongoDB local en contenedor o para ejecutar todo con Compose).
- Visual Studio Code (recomendado).

## 🚀 Instalación y configuración

### 1. Clonar el repositorio

```bash
git clone https://github.com/guillermoangel-cmd/Shop-Univalle.git
```

Ingresar al directorio:

```bash
cd Shop-Univalle
```

### 2. Instalar dependencias

Desde la raíz del repositorio, instala las dependencias de cada componente activo:

```bash
npm ci --prefix frontend
npm ci --prefix api-gateway
npm ci --prefix services/catalog-service
npm ci --prefix services/user-service
npm ci --prefix services/orders-service
npm ci --prefix services/recommendation-service
npm install --prefix services/search-service
```

Si `npm ci` informa que el `package.json` y `package-lock.json` no coinciden, no borres el lockfile ni uses `npm audit fix` como solución automática. Comparte el error para actualizar y verificar el lockfile del componente afectado.

### 3. Configurar el entorno local

Crea `.env` a partir de `.env.example` en la raíz del repositorio. En PowerShell:

```bash
Copy-Item .env.example .env
```

En macOS o Linux:

```bash
cp .env.example .env
```

Reemplaza `JWT_SECRET` en `.env` por una clave aleatoria de desarrollo y no compartas ni subas ese archivo. Los servicios locales usan por defecto los puertos 27017 (MongoDB), 3000 (gateway), 3002–3006 (servicios) y 5173 (frontend). Si alguno está ocupado, libéralo o ajusta la configuración correspondiente.

### 4. Iniciar MongoDB para desarrollo local

`npm run dev` inicia los servicios de la aplicación, pero **no instala ni inicia MongoDB**. MongoDB debe estar ejecutándose en `localhost:27017` antes de iniciar la aplicación. Puedes usar una instalación local de MongoDB o crear un contenedor persistente con Docker:

```powershell
docker run -d --name shop-univalle-mongo -p 27017:27017 -v shop-univalle-mongo-data:/data/db mongo:8
```

Si el contenedor ya existe, en los siguientes usos basta con iniciarlo:

```bash
docker start shop-univalle-mongo
```

Para detenerlo al terminar:

```bash
docker stop shop-univalle-mongo
```

El volumen `shop-univalle-mongo-data` conserva los datos entre reinicios. No lo elimines si quieres conservar la información local.

## ▶️ Ejecución del proyecto

### Iniciar todos los componentes

Con MongoDB encendido, desde la raíz del repositorio:

```bash
npm run dev
```

El script comprueba la conexión a MongoDB y luego inicia frontend, gateway, catálogo, usuarios, pedidos y recomendaciones en una terminal. Abre `http://localhost:5173`. Detén los procesos con `Ctrl+C`.

El script adapta los hostnames internos de Docker Compose a `localhost` para el modo local. Las bases utilizadas por los servicios son `univalle-catalog`, `univalle_users`, `univalle_orders` y `univalle_recommendations`, según las URI de `.env.example`.

El Search Service arranca en el puerto local `3006`, no mantiene una base propia y obtiene productos activos del Catalog Service para construir sugerencias parciales. El API Gateway publica `GET /api/search/suggestions?q=<texto>&profileId=<id>` y lo enruta a `GET /search/suggestions` del servicio; `profileId` es opcional. Para detalles de contrato y capas, consulta [services/search-service/README.md](services/search-service/README.md).

**Datos y carga inicial:** el arranque no ejecuta seeds ni crea productos de demostración. Es necesario iniciar MongoDB previamente. En desarrollo, recomendaciones espera la inicialización de su colección vacía `recommendation_preferences`; las demás bases y colecciones pueden aparecer cuando los servicios guardan datos. Por ello, una base puede no aparecer en Compass hasta que haya una escritura. Para ver recomendaciones, primero debe haber productos activos con stock en el catálogo, y cada usuario debe guardar sus propias categorías aceptando el consentimiento desde la interfaz. No se crean preferencias ni consentimientos automáticamente.

El User Service incluye un seed de correos de prueba autorizados, separado del arranque normal. Si el equipo necesita esas cuentas para pruebas locales, ejecútalo explícitamente desde la raíz después de iniciar MongoDB:

```bash
npm run seed:authorized-emails --prefix services/user-service
```

Este comando solo prepara correos permitidos para pruebas; no crea usuarios registrados ni verifica que una persona pertenezca actualmente a la Universidad.

### Iniciar componentes por separado

También puedes iniciar cada componente desde una terminal independiente. Antes, asegúrate de que MongoDB esté activo y que las variables de entorno estén configuradas.

**Frontend**

```bash
npm run dev --prefix frontend
```

**API Gateway**

```bash
npm run start:dev --prefix api-gateway
```

**User Service**

```bash
npm run start:dev --prefix services/user-service
```

**Catalog Service**

```bash
npm run start:dev --prefix services/catalog-service
```

Pedidos y recomendaciones también pueden iniciarse con `npm run start:dev --prefix services/orders-service` y `npm run start:dev --prefix services/recommendation-service`.

El Search Service puede iniciarse con `npm run start:dev --prefix services/search-service`.

En modo Vite, el frontend reenvía `/api` al gateway en `http://localhost:3000`; el gateway encamina las solicitudes a los servicios locales.

Cada cuenta tiene una tienda en `perfiles` y una lista de direcciones de entrega en `usuarios`. Productos y categorías se vinculan a la tienda del creador. Los administrativos pueden moderar tiendas y productos; no existe un rol `ADMINISTRADOR`. Cada carrito se guarda por comprador y tienda, y el pago usa la dirección seleccionada en el perfil del comprador.

Desde la página de la propia tienda, los usuarios pueden editar y eliminar sus productos y categorías; las eliminaciones del catálogo son reversibles. Las imágenes de productos y de tienda aceptan archivos PNG, JPEG o WebP de hasta 5 MB. Si no se configura una imagen o se restablece, se usa `frontend/public/assets/default_products/producto_default.webp` o `frontend/public/assets/default_profile/perfil_default.webp`. La imagen de tienda también aparece en las tarjetas y la vista de catálogo. Al reemplazar o restablecer una imagen se elimina el archivo anterior si ya no está asociado a otro producto o tienda. Las cargas se sirven desde `/uploads/assets/user_productos_img` y `/uploads/assets/user_perfiles_img` y, en Docker, se conservan en el volumen `gateway-uploads`.

La gestión del catálogo desde el perfil siempre se limita a productos y categorías de la cuenta autenticada. La pantalla administrativa, en cambio, lista productos y categorías de todas las tiendas con el apodo de la tienda creadora, y permite desactivarlos o reactivarlos.

Las recomendaciones requieren consentimiento explícito y pueden desactivarse y borrarse desde el catálogo. Las preferencias se guardan en la base propia del servicio; los productos se consultan mediante la API de catálogo. Los contratos y variables están en [services/recommendation-service/README.md](services/recommendation-service/README.md).

## 🐳 Ejecución con Docker

El proyecto dispone de un archivo `compose.yaml` para organizar la ejecución de los componentes mediante Docker Compose.

La ejecución con Compose usa contenedores MongoDB separados para catálogo, usuarios, pedidos y recomendaciones; no requiere iniciar el contenedor local de `localhost:27017`. Antes de ejecutarla, crea `.env` como se indica arriba y reemplaza el `JWT_SECRET` de ejemplo.

Desde la raíz del proyecto:

```bash
docker compose up --build
```

Para ejecutar los contenedores en segundo plano:

```bash
docker compose up -d --build
```

Para detener los servicios:

```bash
docker compose down
```

Search Service no necesita una base de datos propia en Compose: consulta el contenedor `catalog-service`.

**La ejecución requiere tener Docker Desktop instalado y configurado correctamente.**

## Diseño y seguimiento

La descripción inicial de arquitectura, límites y pendientes está en [docs/SDD.md](docs/SDD.md). El tablero Jira del equipo debe enlazarse allí cuando esté disponible; cada servicio pendiente debe convertirse en épica/tareas antes de implementarlo.

## 🌿 Flujo de trabajo con Git

Para mantener organizado el trabajo colaborativo, se recomienda utilizar ramas independientes para cada funcionalidad.

Crear una nueva rama:

```bash
git checkout -b fabian-martinez
```

Agregar los cambios:

```bash
git add .
```

Crear un commit:

```bash
git commit -m "feat: descripción del cambio"
```

Subir la rama:

```bash
git push -u origin fabian-martinez
```

Posteriormente, crear un **Pull Request** en GitHub para revisar e integrar los cambios en la rama principal.

### Convención de commits

Se recomienda utilizar los siguientes prefijos:

| Prefijo | Uso |
|---|---|
| `feat:` | Nueva funcionalidad |
| `fix:` | Corrección de errores |
| `docs:` | Cambios en la documentación |
| `refactor:` | Mejoras en el código |
| `style:` | Cambios de formato y estilos |
| `test:` | Pruebas |
| `chore:` | Tareas de mantenimiento |

## 📁 Documentación de los componentes

Cada componente puede contar con su propia documentación técnica:

- [API Gateway](./api-gateway/README.md)
- [Frontend](./frontend/README.md)
- [Catalog Service](./services/catalog-service/README.md)
- [User Service](./services/user-service/README.md)
- [Orders Service](./services/orders-service/README.md)
- [Recommendation Service](./services/recommendation-service/README.md)
- [Search Service](./services/search-service/README.md)

## 🤝 Contribución

Shop-Univalle es un proyecto de trabajo colaborativo en grupos definidos.

Para contribuir:

1. Clona el repositorio.
2. Crea una rama para tu funcionalidad.
3. Realiza los cambios correspondientes.
4. Comprueba que el componente funcione correctamente.
5. Envía tus cambios mediante un Pull Request.
6. Espera la revisión e integración de los cambios.

Se recomienda mantener el código organizado, documentado y coherente con la arquitectura del proyecto.

## 🔐 Seguridad

- No subir credenciales ni archivos `.env`.
- No publicar tokens o claves privadas.
- Mantener actualizadas las dependencias.
- Utilizar variables de entorno para información sensible.
- Revisar los cambios antes de realizar un commit.

## 📄 Licencia

Proyecto académico en desarrollo. Los términos de uso, distribución y licencia deberán establecerse por los responsables del proyecto.  (Fabian Martinez, Guillermo Angel, Jhan Carlos Vivas, Francisco Ararat)

---

**Shop-Univalle**  
*Desarrollando soluciones tecnológicas para la comunidad universitaria.* 🎓

Universidad del Valle | Proyecto de desarrollo de software
