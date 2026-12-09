# Descripción del sistema

API REST para un negocio que unifica catálogo e inventario de tienda física y comercio electrónico. Está construida con NestJS, Prisma y PostgreSQL.

## Tecnologías

- **NestJS y TypeScript:** aplicación HTTP dividida en módulos.
- **PostgreSQL:** base de datos relacional.
- **Prisma:** modelo de datos, migraciones y acceso a la base.
- **Passport y JWT:** autenticación y protección de rutas.
- **Swagger/OpenAPI:** documentación interactiva disponible localmente en `http://localhost:3000/api`.

## Estado actual

Actualmente están implementados:

- Conexión de Prisma a PostgreSQL.
- Cuentas con roles ADMIN, CAJERO y CLIENTE.
- Inicio de sesión, registro público de clientes y creación de cuentas internas por ADMIN.
- Protección de rutas mediante JWT y verificación del rol ADMIN.
- Catálogo público con filtro por categoría y búsqueda por ID.
- Operaciones de creación, actualización y desactivación de productos protegidas para ADMIN.
- Documentación Swagger de las rutas disponibles.

El esquema Prisma también define tablas para cajas, ventas POS, carritos y órdenes. Esos flujos de negocio todavía están pendientes de implementar; tener sus tablas no significa que ya existan sus endpoints.

## Módulos actuales

```text
src/
├── auth/       # Login, registro, estrategias Passport y guard de ADMIN
├── prisma/     # Conexión compartida con PostgreSQL
├── products/  # Consulta y administración del catálogo
├── users/     # Búsqueda y creación de usuarios
├── app.module.ts
└── main.ts     # Arranque de la API y configuración de Swagger
```

Los módulos de aplicación siguen una organización sencilla: el controller recibe las peticiones HTTP, el service ejecuta la lógica y el module registra y conecta sus dependencias.

## Roles y cuentas

- **ADMIN:** crea cuentas internas y administra productos.
- **CAJERO:** cuenta interna; el flujo de ventas POS está pendiente.
- **CLIENTE:** puede registrarse públicamente y queda activo.

Todos se guardan en la tabla `usuarios`; el campo `rol` distingue el tipo de cuenta. El registro público siempre asigna CLIENTE. Crear una cuenta ADMIN o CAJERO requiere un JWT válido de un ADMIN.

## Reglas del catálogo

- Los productos pertenecen a una categoría y mantienen el stock central del negocio.
- Las consultas públicas devuelven información de venta y no exponen `costoCompra`.
- Las escrituras del catálogo requieren ADMIN.
- `DELETE /products/:id` desactiva el producto en vez de borrarlo físicamente, para conservar el registro.

## Documentación relacionada

- [Identidad, roles y catálogo](./IDENTIDAD_ROLES_Y_CATALOGO.md): rutas, autenticación, permisos y comportamiento del catálogo.
- [Modelo de datos](./MODELO_DE_DATOS.md): tablas, campos principales, relaciones y decisiones del esquema.

## Configuración y ejecución

La aplicación necesita `DATABASE_URL` y `JWT_SECRET` configurados como variables de entorno. No se deben subir valores secretos al repositorio.

```bash
npm install
npx prisma migrate dev
npm run start:dev
```

Para compilar e iniciar la versión compilada en local:

```bash
npm run start:compiled
```

El despliegue final indicado para el proyecto es la API en Render y PostgreSQL administrado en Supabase; esa etapa todavía está pendiente.
