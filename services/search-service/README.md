# Search Service

Microservicio NestJS encargado de generar sugerencias parciales de búsqueda para el catálogo. Escucha en `PORT` (por defecto `3006`; Compose lo configura en `3000`) y consulta los productos mediante la API HTTP del Catalog Service. No accede a la base de datos ni a las colecciones del catálogo.

## Endpoint

### `GET /search/suggestions?q=<texto>&profileId=<id>`

- `q` es obligatorio y debe tener al menos dos caracteres.
- `profileId` es opcional; al enviarlo limita la consulta a los productos de esa tienda.
- Devuelve hasta ocho resultados activos con la forma `{ id, name, category }`.
- La coincidencia parcial no distingue mayúsculas ni tildes y evalúa nombre, categoría y descripción.

La ruta pública está en el API Gateway: `GET /api/search/suggestions?q=<texto>&profileId=<id>`.

## Arquitectura hexagonal

```text
src/search/
├── search.module.ts
├── domain/
│   ├── entities/product-suggestion.ts
│   └── ports/catalog.reader.ts
├── application/
│   └── use-cases/
│       ├── get-suggestions.use-case.ts
│       └── get-suggestions.use-case.spec.ts
└── infrastructure/
    ├── adapters/catalog-http.reader.ts
    └── http/search.controller.ts
```

`GetSuggestionsUseCase` depende del puerto `CatalogReader`. `HttpCatalogReader` implementa el puerto consultando `GET /products` del Catalog Service y valida el contrato recibido; `SearchController` es el adaptador de entrada HTTP. `SearchModule` conecta los puertos con adaptadores mediante proveedores de NestJS.

## Integración y configuración

- `CATALOG_SERVICE_URL`: URL base del Catalog Service (predeterminada `http://localhost:3002` localmente y `http://catalog-service:3000` en Compose).
- `PORT`: puerto HTTP (localmente `3006`, dentro de Docker `3000`).
- Flujo: Frontend → API Gateway (`/api/search/suggestions`) → Search Service (`/search/suggestions`) → Catalog Service (`/products`).

Instala dependencias e inicia desde la raíz:

```bash
npm install --prefix services/search-service
npm run start:dev --prefix services/search-service
```

El proyecto también inicia el servicio mediante `npm run dev`. Para validarlo:

```bash
npm run build --prefix services/search-service
npm test --prefix services/search-service
```
