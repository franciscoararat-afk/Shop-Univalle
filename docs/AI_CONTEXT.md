# AI Context & Engineering Handoff — Shop-Univalle

> **Propósito de este documento:** Dar a cualquier asistente de IA o desarrollador nuevo el contexto técnico completo y actualizado del proyecto **Shop-Univalle**, evitando romper decisiones arquitectónicas ya implementadas y guiando la integración de los microservicios pendientes.

---

## 1. Visión General y Requisitos Académicos Obligatorios

**Shop-Univalle** es una plataforma de comercio electrónico exclusiva para la comunidad de la **Universidad del Valle** (`@correounivalle.edu.co`).

### Reglas arquitectónicas NO negociables
1. **Arquitectura de Microservicios** comunicados vía **API RESTful** a través de un único **API Gateway** (`:3000`).
2. **Arquitectura Hexagonal (Puertos y Adaptadores)** estricta dentro de cada microservicio:
   - `domain/entities/` (Entidades y Aggregate Roots puros, sin importar NestJS ni Mongoose).
   - `domain/ports/` (Interfaces + Symbols de inyección de dependencias).
   - `application/use-cases/` (Un caso de uso por operación de negocio — principio **S** de SOLID).
   - `infrastructure/http/` (Adaptadores primarios: Controllers REST y Auth Guards JWT).
   - `infrastructure/adapters/` y `infrastructure/persistence/` (Adaptadores secundarios: repositorios Mongoose y esquemas).
3. **Principios SOLID** aplicados de forma demostrable (DIP con Symbols, ISP en puertos de seguridad, SRP en casos de uso).
4. **Database-per-Service**: Cada microservicio tiene su propia base de datos MongoDB aislada y su propio contenedor Docker en `compose.yaml`.
5. **No crear carpetas `infraestructure/` en la raíz** del repositorio (la infraestructura vive dentro de cada microservicio y en `compose.yaml`).
6. **Frontend**: React 19 + TypeScript + Vite. Los clientes HTTP viven en `frontend/src/api/` (NO renombrar a `services/` para evitar confusión con la carpeta raíz `/services`).

---

## 2. Mapa de Microservicios (Estado Actual)

| Microservicio | Estado | Puerto Local | Puerto Docker | Base de Datos MongoDB | Responsabilidad |
| :--- | :---: | :---: | :---: | :--- | :--- |
| **`api-gateway`** | ✅ Activo | `3000` | `3000` | N/A | Punto único de entrada (`/api/*`), proxy, carga de imágenes (`Multer`) y orquestación entre microservicios (stock y checkout). |
| **`user-service`** | ✅ Activo | `3003` | `3000` | `univalle_users` (`user-mongo`) | Activación institucional (`@correounivalle.edu.co`), Login JWT (`24h`), roles (`ESTUDIANTE`, `DOCENTE`, `ADMINISTRATIVO`), perfiles de tienda y libreta de direcciones. |
| **`catalog-service`** | ✅ Activo | `3002` | `3000` | `univalle_catalog` / `univalle-catalog` (`catalog-mongo`) | Gestión de productos, descripciones, imágenes, inventario (`stock`), moderación administrativa y **categorías fijas predefinidas**. |
| **`orders-service`** | ✅ Activo | `3004` | `3000` | `univalle_orders` (`orders-mongo`) | Carrito de compras, cálculo de subtotal, cupones (`UNIVALLE10` 10%, `UV2026` 15%), envío por distancia, IVA (19%), checkout e historial de órdenes. |
| **`frontend`** | ✅ Activo | `5173` | `8080` (`80` Nginx) | N/A | Interfaz rediseñada con identidad visual Univalle (`#cd1f32`, `#ffffff`, `#f8f9fb`, `Plus Jakarta Sans` + `Inter`). |
| **`search-service`** | ⏳ Pendiente | `3005` (sugerido) | `3000` | Propia o índice de búsqueda | Motor de búsqueda rápida de productos. **Nota:** La barra de búsqueda fue retirada intencionalmente de `CatalogPage.tsx` para desacoplarla y conectarla limpiamente aquí. |
| **`payments-service`** | ⏳ Pendiente | `3006` (sugerido) | `3000` | `univalle_payments` | Procesamiento seguro de transacciones. **Nota:** `CartPage.tsx` ya tiene el selector visual de método de pago (`PSE Institucional`, `Tarjeta`, `Contraentrega UV`) listo para conectar. |
| **`recommendations-service`** | ⏳ Pendiente | `3007` (sugerido) | `3000` | `univalle_recommendations` | Recomendaciones personalizadas según preferencias del usuario. **Nota:** El modal de detalle de producto en `CatalogPage.tsx` ya incluye el contenedor visual **"Productos Recomendados Relacionados"** listo para consumir su endpoint. |

---

## 3. Decisiones Técnicas Recientes que Debes Respetar

1. **Categorías Fijas (Hardcoded) con Características Específicas**:
   - Ya NO existe CRUD manual de creación de categorías en el frontend (`AdminCatalogPanel.tsx`).
   - Las categorías oficiales están definidas en:
     - Backend: `services/catalog-service/src/catalog/infrastructure/adapters/category-mongo-repository.adapter.ts` (`FIXED_CATALOG_CATEGORIES`).
     - Frontend: `frontend/src/utils/productAttributes.ts` (`FIXED_CATEGORIES`).
   - Categorías activas y sus características dinámicas:
     - **`Ropa`** (`cat-ropa`): Tallas (`XS`, `S`, `M`, `L`, `XL`, `XXL`) + Material/Tela + Color/Corte.
     - **`Accesorios`** (`cat-accesorios`): Material/Acabado (`Oro`, `Plata`, `Cobre`, `Acero Inoxidable`, `Cuero`, `Tela / Lona`, `Acrílico`, `Única`) + Tipo/Medida + Detalle.
     - **`Libros`** (`cat-libros`): Área/Temática (`Matemáticas`, `Ciencias Naturales`, `Ciencias Sociales`, `Ingeniería y Tecnología`, `Literatura`, `Salud y Medicina`, `Idiomas`, `Derecho y Economía`) + Autor/Editorial + Edición/Estado.
     - **`Papelería`** (`cat-papeleria`): Tipo (`Cuaderno`, `Agenda`, `Lapiceros / Marcadores`, `Kit Escolar`, `Carpeta / Archivador`, `Dibujo Técnico`).
     - **`Tecnología`** (`cat-tecnologia`): Conectividad/Tipo (`Inalámbrico / Bluetooth`, `USB-C`, `Cableado`, `Recargable`, `Accesorios PC`, `Componentes Electrónicos`).
     - **`Comida`** (`cat-comida`): Porción/Opción (`Porción Personal`, `Para Compartir`, `Combo`, `Vegetariano`, `Vegano`, `Sin Gluten`, `Dulce / Postre`, `Salado`).
     - **`Bebida`** (`cat-bebida`): Tamaño/Temperatura (`Pequeña (250ml)`, `Mediana (400ml)`, `Grande (600ml)`, `Fría`, `Caliente`, `Natural`, `Sin Azúcar`).
     - **`Deportes y Bienestar`** (`cat-deportes`): Características/Tallas (`Implemento Deportivo`, `Gimnasio`, `Aire Libre`, `Talla Única`, `S`, `M`, `L`).
     - **`Otros`** (`cat-otros`): Presentación (`Unidad`, `Paquete / Kit`, `Personalizado`, `Nuevo`, `Usado`).
2. **Validación Estricta de Stock y Flujo Saga (Reserva y Compensación)**:
   - **Dueño del inventario:** Únicamente `catalog-service` modifica el campo `stock` mediante `AdjustProductStockUseCase` (`PATCH /products/:id/stock` con `{ delta: -N | +N }`) usando `$inc` atómico con filtro `stock: { $gte: N }` en MongoDB.
   - **Carrito (`api-gateway/src/gateway/orders/orders.controller.ts` + `CartPage.tsx`)**:
     - `POST /api/cart/items` valida `enCarrito + nueva <= stock` y `PATCH /api/cart/items/:productId` consulta `product.stock` en tiempo real.
     - `CartPage.tsx` deshabilita el botón `+` al alcanzar el stock disponible.
   - **Checkout y Compensación Saga (`api-gateway` -> `catalog-service` + `orders-service`)**:
     - Al ejecutar `POST /api/orders/checkout`, el API Gateway **reserva/descuenta atómicamente el stock** en `catalog-service` antes de crear la orden en `PENDING_PAYMENT` (evitando sobreventa mientras se realiza el pago). Si falla algún producto o falla `orders-service`, ejecuta **rollback compensatorio** (`delta: +N`).
     - Si el usuario **cancela la orden** o el futuro **`payments-service`** rechaza/falla el pago, se invoca `PATCH /api/orders/:id/status` con `{ status: 'CANCELLED' }` y el API Gateway **devuelve automáticamente las unidades** al inventario de `catalog-service` de forma idempotente.
     - Cuando **`payments-service`** apruebe un pago, solo debe invocar `PATCH /api/orders/:id/status` con `{ status: 'PAID' }` (el stock ya quedó reservado de forma segura).
3. **Arquitectura Hexagonal Pura en los 3 Microservicios**:
   - `user-service`, `catalog-service` y `orders-service` tienen `domain/` 100% libre de NestJS/Mongoose y todos sus controladores HTTP delegan únicamente a casos de uso (`Auth`, `Profiles`, `CustomerAddresses`, `Products`, `Categories`, `Cart`, `Orders`).
   - En `api-gateway`, `UploadsController` valida la firma `HS256` y expiración del JWT real (`JWT_SECRET`).
3. **Desacoplamiento del Buscador para `search-service`**:
   - `CatalogPage.tsx` ya NO contiene barra de búsqueda ni lógica de búsqueda por texto; solo mantiene navegación de catálogo, filtros por categoría/precio/vendedor, ordenamiento, paginación y modal de detalle.
4. **Cálculo de Envío por Distancia desde Univalle**:
   - Implementado en `frontend/src/utils/shippingCalculator.ts`, integrado en `ProfilePage.tsx` (al crear direcciones) y `CartPage.tsx` (deslizador de distancia en km que sincroniza `shippingCost` con `api-gateway` -> `orders-service`).
5. **Preferencias de UI del Usuario**:
   - **NO usar fondos negros** en botones/pestañas activas o en hover; usar fondo blanco o tono suave rojo (`#fff5f6`) con borde y texto en rojo institucional (`#cd1f32`).
   - En `CatalogPage.tsx`, el encabezado central solo muestra **`CATÁLOGO`** (el ícono de persona a la derecha lleva a `MI PERFIL`, `HISTORIAL`, `MIS PRODUCTOS`, `CREAR PRODUCTO` y `MODERACIÓN` para administradores).
   - En la barra superior segmentada del catálogo van **`[ Todo el Catálogo | Mi Tienda | + Crear Producto ]`** con el mismo estilo visual armónico (sin fondo rojo sólido en `+ Crear Producto`).
   - La creación y gestión de productos están separadas en dos vistas dedicadas:
     - `AdminCatalogPanel.tsx` (`/manage` · pestaña **`CREAR PRODUCTO`**): exclusiva para publicar un nuevo producto.
     - `MyProductsPage.tsx` (`/my-products` · pestaña **`MIS PRODUCTOS`**): exclusiva para listar, filtrar (`Todos`, `Publicados`, `Eliminados`), editar, eliminar y reactivar los productos propios del usuario.
   - `UnivalleFooter` se muestra únicamente en **Login** y **Catálogo**.
   - Las tarjetas de producto en la grilla del Catálogo se mantienen limpias (imagen, categoría, nombre, `Por: [Vendedor]`, precio y botón `AGREGAR AL CARRITO`); las tallas, características y existencias se ven al abrir el **Modal de Inspección**.

---

## 4. Comandos Esenciales del Repositorio

```bash
# Instalar dependencias de todos los servicios y frontend en un comando
npm run install:all

# Poblar los correos institucionales de demostración (MongoDB local)
npm run seed:authorized-emails --prefix services/user-service

# Iniciar todos los microservicios + API Gateway + Frontend en 1 sola terminal
npm run dev

# Liberar puertos ocupados en Windows y arrancar todo limpio
npm run dev:clean

# Compilar todo el proyecto
npm run build

# Ejecutar pruebas unitarias de los 3 microservicios
npm test

# Desplegar los 8 contenedores en Docker
npm run docker:up
```

### Cuentas Demo (tras correr el seed)
- `estudiante.demo@correounivalle.edu.co` (`ESTUDIANTE`)
- `docente.demo@correounivalle.edu.co` (`DOCENTE`)
- `administrativo.demo@correounivalle.edu.co` (`ADMINISTRATIVO`)
- Contraseña sugerida para activación: `12345678`

---

## 5. Guía Rápida para Integrar los 3 Microservicios Pendientes

### A) Integrar `search-service` (Motor de Búsqueda)
1. Crear `services/search-service/` con estructura hexagonal (`domain/`, `application/`, `infrastructure/`) y su `Dockerfile`.
2. Agregarlo a `compose.yaml` y a `scripts/dev-all.mjs` (puerto sugerido `3005`).
3. Crear `api-gateway/src/gateway/search/` exponiendo `GET /api/search?q=...&category=...&minPrice=...&maxPrice=...`.
4. Crear un componente reutilizable `frontend/src/components/search/SearchBar.tsx` y montarlo sobre `CatalogPage.tsx` consumiendo `frontend/src/api/searchApi.ts`.

### B) Integrar `payments-service` (Pagos y Transacciones)
1. Crear `services/payments-service/` con su propia BD `univalle_payments` y `Dockerfile`.
2. Crear `api-gateway/src/gateway/payments/` (`/api/payments/process`, `/api/payments/:orderId`).
3. Conectar el selector de método de pago ya diseñado en `frontend/src/pages/carrito/CartPage.tsx` (`PSE`, `CARD`, `CAMPUS_CASH`) para disparar el pago:
   - Si el pago es **aprobado**, invocar `PATCH /api/orders/:id/status` con `{ status: 'PAID' }` (el inventario ya quedó reservado atómicamente en el checkout).
   - Si el pago es **rechazado o expira**, invocar `PATCH /api/orders/:id/status` con `{ status: 'CANCELLED' }`, lo cual ejecuta la compensación automática y restaura el stock en `catalog-service`.

### C) Integrar `recommendations-service` (Recomendaciones)
1. Crear `services/recommendations-service/` con su propia BD `univalle_recommendations` y `Dockerfile`.
2. Crear `api-gateway/src/gateway/recommendations/` (`GET /api/recommendations?userId=...&productId=...`).
3. Reemplazar el arreglo local `recommendedProducts` en `frontend/src/pages/catalogo/CatalogPage.tsx` (sección **"Productos Recomendados Relacionados"**) por la llamada al nuevo endpoint.
