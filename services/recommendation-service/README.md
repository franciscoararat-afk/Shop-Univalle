# Servicio de recomendaciones

Este servicio muestra productos según las categorías que cada usuario elige en
Univalle Shop. Es una primera versión: **no utiliza inteligencia artificial ni
analiza el historial de navegación o compras**.

El usuario decide si quiere activar las recomendaciones. Sus preferencias se
guardan en una base de datos propia y pueden borrarse desde la interfaz.

> **Estado de validación:** el servicio compiló y pasó sus pruebas unitarias y
> lint; el frontend y el gateway también compilaron. Todavía falta verificar el
> flujo completo con MongoDB y los servicios en ejecución. La instalación
> informó advertencias sobre el lockfile y la versión local de Node.

## 1. ¿Cómo se conecta con el resto de la tienda?

```text
Usuario
  │ elige categorías en el catálogo
  ▼
Frontend (React) ── HTTP /api/recommendations ──► API Gateway
                                                   │ reenvía el JWT
                                                   ▼
                                     Recommendation Service
                                        │              │
                           guarda y lee │              │ solicita productos
                                        ▼              ▼
                              MongoDB propia       Catalog Service
                           univalle_recommendations  GET /products

User Service ── entrega el JWT al iniciar sesión ──► Frontend
```

| Componente | Responsabilidad |
|---|---|
| Frontend | Muestra el panel, envía la selección y presenta los productos recomendados. |
| User Service | Autentica al usuario y entrega el token de sesión. El servicio de recomendaciones no consulta directamente su base de datos. |
| API Gateway | Recibe las solicitudes del navegador en `/api/recommendations` y las reenvía con el token al servicio de recomendaciones. |
| Recommendation Service | Verifica el token, administra preferencias y filtra los productos. |
| MongoDB de recomendaciones | Guarda las preferencias de cada usuario; no guarda los productos. |
| Catalog Service | Entrega los productos mediante `GET /products`. Recomendaciones no lee directamente la base de datos del catálogo. |

El servicio tampoco necesita leer directamente datos de pedidos o pagos.

## 2. ¿Cómo funciona?

1. El usuario inicia sesión y abre el **catálogo general**. El panel
   «Recomendaciones para ti» no se muestra en la vista de una tienda específica.
2. El panel consulta si el usuario ya tiene preferencias guardadas. Si no las
   tiene, puede seleccionar hasta diez categorías y pulsar **Aceptar y activar**.
   Las opciones proceden de las categorías activas y productos disponibles
   cargados en el catálogo.
3. El frontend envía `consent: true` y la selección por el gateway. El servicio
   valida el token y guarda las preferencias usando el identificador `sub`
   incluido en él, no un identificador enviado en el cuerpo.
4. Después consulta `GET /products` al servicio de catálogo. Selecciona
   productos activos con stock mayor que cero y, si hay categorías elegidas,
   conserva los que coinciden con ellas.
5. Se muestran los productos disponibles, ordenados por el orden de las categorías
   guardadas. La comparación ignora mayúsculas, tildes y espacios al inicio o
   final. Si la selección está vacía, se muestran productos disponibles sin
   filtrar por categoría; esto no es una clasificación por popularidad.
6. El usuario puede guardar otra selección, pulsar **Actualizar
   recomendaciones** o elegir **Desactivar y borrar preferencias**.

Sin preferencias guardadas, la respuesta de recomendaciones está vacía y el
servicio no consulta el catálogo. Si no hay productos que cumplan el filtro, la
interfaz muestra un mensaje en lugar de inventar resultados.

## 3. MongoDB: qué base y colección usar

En ejecución local, la dirección predeterminada es:

```text
mongodb://127.0.0.1:27017/univalle_recommendations
```

| En MongoDB Compass | Valor |
|---|---|
| Conexión | `mongodb://localhost:27017` |
| Database Name | `univalle_recommendations` |
| Collection Name | `recommendation_preferences` |

En desarrollo, el servicio espera a que Mongoose inicialice la colección y su
índice al arrancar. Si la colección no existe, se crea vacía y MongoDB crea la
base configurada; si ya existe, se conservan sus documentos. Se necesita un
servidor MongoDB activo: iniciar el servicio no instala ni inicia MongoDB.
Una conexión sin nombre de base explícito puede usar la base predeterminada de
la URI, por lo que conviene comprobar `MONGODB_URI`.

No se insertan preferencias ni se da consentimiento automáticamente. Cada
documento, como el de la captura de Compass, se crea cuando su propio usuario
guarda sus preferencias. Un arreglo vacío significa que ese usuario aceptó ver
productos sin filtro por categoría; no es una plantilla necesaria para otros.
En producción no se fuerza esta inicialización de desarrollo.

Ejemplo **ilustrativo** de un documento:

```json
{
  "userId": "identificador-del-usuario",
  "categories": ["Libros", "Tecnología"],
  "consentedAt": "2026-01-01T10:00:00.000Z"
}
```

MongoDB también asigna un `_id`. `userId` corresponde al `sub` del JWT, y
`consentedAt` se almacena como fecha de MongoDB. El esquema declara `userId`
como único y guardar otra selección actualiza el documento existente y su fecha
de consentimiento. Al desactivar, se elimina el documento del usuario.

Los datos se conservan hasta que el usuario los borre; no hay una política de
caducidad automática implementada. No se guardan contraseñas, tokens, clics,
compras ni copias de los productos en esta colección. No edites ni elimines
documentos de otros usuarios para realizar pruebas.

## 4. API y contratos

El frontend debe llamar al **gateway**, normalmente en `http://localhost:3000`.
Las rutas del servicio directo usan el mismo nombre sin el prefijo `/api` y, en
desarrollo local, escuchan por defecto en el puerto `3005`.

Todas estas operaciones requieren un token válido en la cabecera
`Authorization: Bearer <token>`. El servicio valida firma HS256, expiración e
identificador `sub`. No compartas ni guardes tokens reales en documentos o código.

| Método | Ruta en el gateway | Qué hace |
|---|---|---|
| GET | `/api/recommendations/preferences` | Consulta si hay consentimiento y las categorías guardadas. |
| PUT | `/api/recommendations/preferences` | Activa o actualiza las preferencias con consentimiento explícito. |
| DELETE | `/api/recommendations/preferences` | Elimina las preferencias y desactiva la función. |
| GET | `/api/recommendations` | Devuelve los productos recomendados para el usuario autenticado. |

### Consultar preferencias

Si no están activadas, `GET /api/recommendations/preferences` devuelve:

```json
{
  "enabled": false,
  "categories": [],
  "consentedAt": null
}
```

Si están activadas, `enabled` es `true`, `categories` contiene la selección y
`consentedAt` es una fecha en formato ISO.

### Activar o actualizar

Ejemplo de cuerpo para `PUT /api/recommendations/preferences`:

```json
{
  "consent": true,
  "categories": ["Libros", "Tecnología"]
}
```

`consent` debe ser `true`. `categories` debe ser una lista de hasta diez textos,
cada uno de 1 a 80 caracteres después de quitar espacios en los extremos. Se
eliminan duplicados sin distinguir mayúsculas ni tildes. Una lista vacía
`[]` activa sugerencias generales, no desactiva la función.

Respuesta de ejemplo:

```json
{
  "enabled": true,
  "categories": ["Libros", "Tecnología"],
  "consentedAt": "2026-01-01T10:00:00.000Z"
}
```

### Desactivar y borrar

`DELETE /api/recommendations/preferences` elimina las preferencias del usuario
autenticado y responde:

```json
{
  "enabled": false,
  "categories": [],
  "consentedAt": null
}
```

### Obtener productos

Sin consentimiento, `GET /api/recommendations` responde:

```json
{
  "personalized": false,
  "items": []
}
```

Con consentimiento, `personalized` es `true` incluso cuando la selección está
vacía o no hay productos. `items` contiene hasta 20 productos:

```json
{
  "personalized": true,
  "items": [
    {
      "id": "id-del-producto",
      "name": "Cuaderno",
      "category": "Papelería",
      "price": 12000,
      "stock": 5,
      "description": "Cuaderno de ejemplo",
      "imageUrl": "/assets/default_products/producto_default.webp",
      "profileId": "id-de-la-tienda",
      "active": true
    }
  ]
}
```

`description`, `imageUrl`, `profileId` y `active` pueden omitirse si el
catálogo no los envía; `profileId` también puede ser `null`.

### Errores habituales

| Situación | Resultado esperado |
|---|---|
| Falta el token, es inválido o expiró | `401 Unauthorized`. Vuelve a iniciar sesión. |
| Falta el consentimiento o las categorías son inválidas | `400 Bad Request`. Corrige el cuerpo o la selección. |
| No se puede contactar el servicio de recomendaciones | El gateway devuelve `502 Bad Gateway`. Revisa que el servicio esté iniciado y su URL sea correcta. |
| Catálogo no responde o devuelve datos inválidos | El servicio devuelve `502 Bad Gateway` y registra el error. La consulta tiene un límite de cinco segundos. |
| MongoDB no está disponible | No se pueden consultar o guardar preferencias; revisa la conexión y los registros del servicio. |

## 5. Variables de entorno

| Variable | Dónde se usa | Valor local predeterminado / función |
|---|---|---|
| `PORT` | Recommendation Service | `3005` cuando se ejecuta por separado. |
| `MONGODB_URI` | Recommendation Service | `mongodb://127.0.0.1:27017/univalle_recommendations` por defecto. |
| `JWT_SECRET` | Servicio de usuarios y Recommendation Service | Debe ser el mismo secreto en ambos servicios. Es obligatorio para verificar tokens. |
| `CATALOG_SERVICE_URL` | Recommendation Service | `http://localhost:3002` por defecto. |
| `RECOMMENDATIONS_SERVICE_URL` | API Gateway | `http://localhost:3005` por defecto. |
| `RECOMMENDATIONS_MONGODB_URI` | Lanzador local y Compose | Se pasa al servicio como `MONGODB_URI`. |

La raíz contiene un [ejemplo de variables](../../.env.example). No subas el
archivo `.env` con secretos a Git. El lanzador `npm run dev` configura los
puertos locales y usa `RECOMMENDATIONS_MONGODB_URI` para este servicio.

En Docker Compose los contenedores usan nombres de red como
`recommendation-service`, `recommendations-mongo` y `catalog-service`, y el
servicio escucha internamente en `3000`. Las variables definidas en `.env`
**sobrescriben** los valores predeterminados de Compose: una URL con
`localhost` dentro de un contenedor apunta a ese mismo contenedor, no a otro
servicio ni automáticamente a tu servidor MongoDB local. Revisa las URL antes
de ejecutar Compose. El volumen `recommendations-mongo-data` conserva los datos
del MongoDB de Compose.

## 6. Cómo iniciar y probar en local

### Requisitos

- Node.js y npm instalados; el frontend, el gateway y los servicios necesitan sus
  propias dependencias. El `package-lock.json` actual incluye herramientas que
  requieren Node `22.22.3+` en la rama 22 o `24.15.0+` en la rama 24.
- Un servidor MongoDB funcionando en `localhost:27017`. Compass es un cliente:
  abrir Compass no inicia el servidor por sí solo.
- Una cuenta para iniciar sesión y productos activos con stock en el catálogo.
- El mismo `JWT_SECRET` en el servicio de usuarios y el de recomendaciones.

Desde PowerShell, situado en la **raíz del proyecto**, instala las dependencias
del servicio:

```powershell
npm ci --prefix services\recommendation-service
```

Si PowerShell bloquea `npm.ps1`, puedes ejecutar el comando de Windows
`npm.cmd ci --prefix services\recommendation-service`, siempre que la política
de tu entorno lo permita. Si aparece un error de permisos o de creación de
enlaces, revisa la política del entorno; no se debe asumir que la instalación
terminó correctamente.

Con MongoDB activo y las dependencias de todos los componentes instaladas, desde
la raíz inicia la aplicación:

```powershell
npm run dev
```

El lanzador intenta iniciar el frontend en `http://localhost:5173`, el gateway
en `3000`, catálogo en `3002`, usuarios en `3003`, pedidos en `3004` y
recomendaciones en `3005`. Revisa la salida de la terminal para confirmar que
arrancaron; tener Compass abierto no garantiza que estén ejecutándose.

### Prueba desde la interfaz

1. Entra a `http://localhost:5173` e inicia sesión.
2. Asegúrate de tener en el catálogo al menos un producto activo, con stock
   mayor que cero y una categoría reconocible, por ejemplo `Libros`.
3. En el catálogo general busca **Recomendaciones para ti**, selecciona
   `Libros` y pulsa **Aceptar y activar**.
4. Comprueba que se muestra un producto de esa categoría. Puedes pulsar
   **Actualizar recomendaciones** para volver a consultar el catálogo.
5. En Compass, conecta a `mongodb://localhost:27017`, actualiza la lista y
   abre `univalle_recommendations` → `recommendation_preferences`. Debe aparecer
   la selección del usuario.
6. Pulsa **Desactivar y borrar preferencias** y actualiza la colección en
   Compass: el documento de ese usuario debe desaparecer.

Si la lista está vacía, verifica que el producto esté activo, tenga stock y
corresponda a una categoría seleccionada. Si el panel muestra un error, revisa
las terminales de recomendaciones, gateway y catálogo.

### Pruebas y compilación del servicio

Después de instalar correctamente las dependencias, ejecuta desde la raíz:

```powershell
npm run build --prefix services\recommendation-service
npm test --prefix services\recommendation-service
npm run lint --prefix services\recommendation-service
```

Las pruebas existentes cubren preferencias, consentimiento, filtrado,
autenticación y el adaptador de catálogo. No sustituyen la prueba manual con
MongoDB y los demás servicios activos.

## 7. Organización del código

| Archivo | Función |
|---|---|
| [`src/main.ts`](src/main.ts) | Inicia la aplicación NestJS y escucha en el puerto configurado. |
| [`src/app.module.ts`](src/app.module.ts) | Configura MongoDB e importa el módulo de recomendaciones. |
| [`recommendations.module.ts`](src/recommendations/recommendations.module.ts) | Registra controlador, adaptadores y casos de uso con `useFactory`. |
| [`domain/entities/preferences.entity.ts`](src/recommendations/domain/entities/preferences.entity.ts) | Define las preferencias y las reglas de validación de categorías. |
| [`domain/entities/catalog-product.ts`](src/recommendations/domain/entities/catalog-product.ts) | Define el producto del catálogo que usa el servicio. |
| [`domain/ports/`](src/recommendations/domain/ports) | Puertos `PreferencesRepository` y `CatalogReader`. |
| [`application/use-cases/`](src/recommendations/application/use-cases) | Un caso de uso por acción: obtener, guardar y borrar preferencias, y obtener recomendaciones. |
| [`infrastructure/http/auth.guard.ts`](src/recommendations/infrastructure/http/auth.guard.ts) | Comprueba el JWT y obtiene el identificador del usuario. |
| [`infrastructure/http/recommendations.controller.ts`](src/recommendations/infrastructure/http/recommendations.controller.ts) | Expone las rutas HTTP y valida el consentimiento. |
| [`infrastructure/persistence/preferences-mongo.schema.ts`](src/recommendations/infrastructure/persistence/preferences-mongo.schema.ts) | Define el esquema de MongoDB. |
| [`infrastructure/adapters/preferences-mongo.repository.ts`](src/recommendations/infrastructure/adapters/preferences-mongo.repository.ts) | Guarda, consulta o borra preferencias en MongoDB. |
| [`infrastructure/adapters/catalog-http.reader.ts`](src/recommendations/infrastructure/adapters/catalog-http.reader.ts) | Consulta y valida la respuesta HTTP del catálogo. |
| [Controlador del gateway](../../api-gateway/src/gateway/recommendations/recommendations.controller.ts) | Reenvía las solicitudes y el token al servicio. |
| [API del frontend](../../frontend/src/api/recommendationsApi.ts) | Centraliza las solicitudes del navegador al gateway. |
| [Panel del frontend](../../frontend/src/pages/catalogo/RecommendationsPanel.tsx) | Permite activar, cambiar y borrar preferencias y muestra los resultados. |

Los archivos `*.spec.ts` contienen las pruebas de las partes correspondientes.