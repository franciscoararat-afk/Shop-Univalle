# Estado Actual del Proyecto — Shop-Univalle

**Última actualización:** Noviembre 2026  
**Equipo:** 4 integrantes (Arquitectura de Microservicios + Hexagonal + SOLID + Docker + MongoDB)

---

## 1. Progreso por Microservicio

### ✅ Microservicios Implementados y Operativos

1. **`user-service` (Puerto 3003 · BD `univalle_users`)**
   - Activación de cuentas institucionales verificadas contra colección `correos_institucionales` (con auto-seed idempotente al levantar el contenedor Docker).
   - Login con firma JWT (`HS256`, vigencia `24h` / `86400s`) y hash seguro con `bcryptjs`.
   - Roles diferenciados: `ESTUDIANTE`, `DOCENTE` y `ADMINISTRATIVO`.
   - **100% Arquitectura Hexagonal + SOLID** en los tres flujos: Autenticación, Perfiles de tienda (`ProfileEntity` + `ProfileRepository` + casos de uso) y Libreta de direcciones (`CustomerAddressEntity` + `CustomerAddressRepository` + casos de uso).
   - Endpoints de moderación de tiendas para rol `ADMINISTRATIVO`.

2. **`catalog-service` (Puerto 3002 · BD `univalle_catalog` / `univalle-catalog`)**
   - CRUD completo de productos por tienda (`/products`, `/products/manage`, `/products/:id`, `/products/:id/restore`).
   - **Ajuste atómico de inventario (`PATCH /products/:id/stock`):** `AdjustProductStockUseCase` permite reservar (`delta < 0`, validando atómicamente `stock >= qty` en MongoDB) y restaurar (`delta > 0`) existencias sin exponer la BD a otros servicios.
   - Moderación de productos para `ADMINISTRATIVO` (`/products/moderation`).
   - **Categorías oficiales fijas (predefinidas)** en `CategoryMongoRepositoryAdapter` y `productAttributes.ts`:
     - `Ropa` (Tallas: `XS`, `S`, `M`, `L`, `XL`, `XXL`)
     - `Accesorios` (Materiales: `Oro`, `Plata`, `Cobre`, `Acero Inoxidable`, `Cuero`, `Tela / Lona`, `Acrílico`, `Única`)
     - `Libros` (Áreas: `Matemáticas`, `Ciencias Naturales`, `Ciencias Sociales`, `Ingeniería y Tecnología`, `Literatura`, `Salud y Medicina`, `Idiomas`, `Derecho y Economía`)
     - `Papelería` (Tipos: `Cuaderno`, `Agenda`, `Lapiceros / Marcadores`, `Kit Escolar`, `Carpeta / Archivador`, `Dibujo Técnico`)
     - `Tecnología` (Conectividad: `Inalámbrico / Bluetooth`, `USB-C`, `Cableado`, `Recargable`, `Accesorios PC`, `Componentes Electrónicos`)
     - `Comida` (Porciones/Opciones: `Porción Personal`, `Para Compartir`, `Combo`, `Vegetariano`, `Vegano`, `Sin Gluten`, `Dulce / Postre`, `Salado`)
     - `Bebida` (Tamaños/Temp: `Pequeña (250ml)`, `Mediana (400ml)`, `Grande (600ml)`, `Fría`, `Caliente`, `Natural`, `Sin Azúcar`)
     - `Deportes y Bienestar` (`Implemento Deportivo`, `Gimnasio`, `Aire Libre`, `Talla Única`, `S`, `M`, `L`)
     - `Otros` (`Unidad`, `Paquete / Kit`, `Personalizado`, `Nuevo`, `Usado`)

3. **`orders-service` (Puerto 3004 · BD `univalle_orders`)**
   - Aggregate `CartEntity`: manejo de ítems, selección individual, favoritos, cálculo de subtotal, cupones de descuento (`UNIVALLE10` 10%, `UV2026` 15%, `UV75` 15%, `UNIVALLE20` 20%), tarifa de envío dinámica por distancia e IVA (19%).
   - Aggregate `OrderEntity`: generación de orden `UV-...`, congelación de ítems, dirección de entrega, totales y transiciones de estado controladas (`PENDING_PAYMENT` -> `PAID` | `CANCELLED`).
   - Endpoints de consulta y ciclo de vida: `GET /orders`, `GET /orders/:id` y `PATCH /orders/:id/status` (listos para cancelación del cliente e integración directa con `payments-service`).

4. **`api-gateway` (Puerto 3000)**
   - Punto único de entrada para todas las rutas `/api/*`.
   - **Orquestación Saga en `OrdersController`:**
     - Valida inventario en tiempo real al agregar y actualizar cantidades en el carrito.
     - En `POST /api/orders/checkout` reserva/descuenta atómicamente el inventario en `catalog-service` con rollback automático si falla algún producto o el checkout.
     - En `PATCH /api/orders/:id/status` (`CANCELLED`) restaura automáticamente el stock en `catalog-service` de forma idempotente.
   - Subida y servicio de imágenes de productos y perfiles (`/api/uploads/*`, `/uploads/:folder/:filename`) con **verificación real de firma JWT (`HS256`)**.

5. **`frontend` (React 19 + TypeScript + Vite)**
   - Sistema de diseño visual unificado inspirado en la Universidad del Valle (`frontend/src/styles/colors.css`, `index.css`).
   - `LoginPage`: Portal de bienvenida con diseño fluido, pestañas **Iniciar Sesión / Activar Cuenta** y `UnivalleFooter`.
   - `CatalogPage`: Catálogo limpio con barra segmentada armónica `[ Todo el Catálogo | Mi Tienda | + Crear Producto ]`, tarjetas con vendedor visible (`Por: [Vendedor]`), modal de inspección detallada con características dinámicas por categoría y sección lista para Recomendaciones. **Sin barra de búsqueda** (reservada para `search-service`).
   - `AdminCatalogPanel` (`/manage` · **CREAR PRODUCTO**): Interfaz dedicada exclusivamente a la creación/publicación de nuevos productos usando las categorías fijas y sus chips de características.
   - `MyProductsPage` (`/my-products` · **MIS PRODUCTOS**): Interfaz dedicada a la gestión del inventario propio del usuario, con tarjetas de métricas, filtros de estado (`Todos`, `Publicados`, `Eliminados`) y edición/eliminación/reactivación en línea.
   - `CartPage` (`/cart`): Control de inventario estricto en el botón `+` según el stock real, calculador de envío por distancia en km desde Univalle, chips rápidos de cupones (`UNIVALLE10`, `UV2026`) y selector de método de pago listo para `payments-service`.
   - `ProfilePage` (`/profile` y `/history`): Perfil de vendedor/tienda, libreta de direcciones con tarifa por distancia e **Historial de Pedidos**.
   - `ModerationPage` (`/moderation`): Panel ejecutivo para rol `ADMINISTRATIVO`.

---

### ⏳ Microservicios Pendientes (Siguiente Fase)

| Microservicio | Objetivo | Qué ya está preparado en el proyecto |
| :--- | :--- | :--- |
| **`search-service`** | Motor de búsqueda rápida de productos por texto, filtros y relevancia. | Se removió la búsqueda de `CatalogPage.tsx` para desacoplarla completamente y montarla conectada al nuevo servicio. |
| **`payments-service`** | Procesamiento seguro de transacciones y confirmación de pagos. | En `CartPage.tsx` ya existe el selector de método de pago (`PSE Institucional`, `Tarjeta`, `Contraentrega UV`) y el estado `PENDING_PAYMENT` / `PAID` en `OrderEntity`. |
| **`recommendations-service`** | Recomendación personalizada de productos según preferencias del usuario. | En el modal de detalle de `CatalogPage.tsx` ya existe la sección visual **"Productos Recomendados Relacionados"** lista para consumir el nuevo endpoint. |

---

## 2. Infraestructura y Contenedores (`compose.yaml`)
- Orquesta 8 contenedores independientes: `frontend` (Nginx con `client_max_body_size 6M`), `api-gateway`, `user-service` (con auto-seed idempotente de correos institucionales al iniciar), `user-mongo`, `catalog-service`, `catalog-mongo`, `orders-service` y `orders-mongo`.
- Script local de desarrollo en 1 terminal: `npm run dev` (`scripts/dev-all.mjs`) con reinicio automático si un servicio falla y script `npm run install:all` en el `package.json` raíz para instalar todas las dependencias del workspace.
