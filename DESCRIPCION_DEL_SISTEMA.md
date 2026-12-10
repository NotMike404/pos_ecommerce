# Descripción del sistema

API REST para gestionar catálogo, inventario y ventas de mostrador y en línea. Está construida con NestJS, Prisma y PostgreSQL.

## Tecnologías

- **NestJS y TypeScript:** aplicación HTTP dividida en módulos.
- **PostgreSQL:** base de datos relacional.
- **Prisma:** modelo de datos, migraciones y acceso a la base.
- **Passport y JWT:** autenticación y protección de rutas.
- **Swagger/OpenAPI:** documentación interactiva disponible localmente en `http://localhost:3000/api`.

## Funcionalidades

- Conexión de Prisma a PostgreSQL.
- Cuentas con roles ADMIN, CAJERO y CLIENTE.
- Inicio de sesión, registro público de clientes y creación de cuentas internas por ADMIN.
- Protección de rutas mediante JWT y verificación del rol ADMIN.
- Catálogo público con filtro por categoría y búsqueda por ID.
- El catálogo público lista productos activos con stock disponible; el carrito y la confirmación vuelven a validar inventario.
- Operaciones de creación, actualización y desactivación de productos protegidas para ADMIN.
- Flujo POS para CAJERO: apertura de caja, ventas con productos, cobro y descuento transaccional de inventario.
- Cierre de caja por CAJERO propietario o ADMIN, con conciliación del efectivo contado frente al esperado.
- Consulta de ventas POS completadas por fecha.
- Carrito para CLIENTE autenticado y creación transaccional de pedidos en línea.
- Cola de pedidos de tienda y redes sociales, con cambios de estado para ADMIN y CAJERO.
- Los pedidos registran dirección y referencias; el total incluye productos y excluye costos de envío.
- Documentación Swagger de las rutas disponibles.

## Módulos

```text
src/
├── auth/       # Login, registro, estrategias Passport y guard de ADMIN
├── cart/       # Carrito de cliente y confirmación de pedidos web
├── orders/     # Cola de pedidos, pedidos de redes y estados logísticos
├── prisma/     # Conexión compartida con PostgreSQL
├── products/  # Consulta y administración del catálogo
├── pos/       # Caja, ventas, cobro, inventario y conciliación
├── users/     # Búsqueda y creación de usuarios
├── app.module.ts
└── main.ts     # Arranque de la API y configuración de Swagger
```

Los módulos de aplicación siguen una organización sencilla: el controller recibe las peticiones HTTP, el service ejecuta la lógica y el module registra y conecta sus dependencias.

## Roles y cuentas

- **ADMIN:** crea cuentas internas y administra productos.
- **CAJERO:** cuenta interna autorizada para operar el flujo POS.
- **CLIENTE:** puede registrarse públicamente y queda activo.

Todos se guardan en la tabla `usuarios`; el campo `rol` distingue el tipo de cuenta. El registro público siempre asigna CLIENTE. Crear una cuenta ADMIN o CAJERO requiere un JWT válido de un ADMIN.

## Reglas del catálogo

- Los productos pertenecen a una categoría y mantienen el stock central del negocio.
- Las consultas públicas devuelven información de venta y no exponen `costoCompra`.
- Las escrituras del catálogo requieren ADMIN.
- `DELETE /products/:id` desactiva el producto en vez de borrarlo físicamente, para conservar el registro.

## Documentación relacionada

- [Identidad, roles y catálogo](./IDENTIDAD_ROLES_Y_CATALOGO.md): rutas, autenticación, permisos y comportamiento del catálogo.
- [Modelo de datos](./MODELO_DE_DATOS.md): las 11 tablas, sus campos y el diagrama entidad-relación.
- [Punto de Venta (POS)](./PUNTO_DE_VENTA_POS.md): flujo de caja, ventas y pruebas registradas.
- [Tienda en Línea, Sincronización y Logística](./TIENDA_EN_LINEA_SINCRONIZACION_LOGISTICA.md): carrito, inventario compartido y gestión de pedidos.
- [Cierre de Caja, Despliegue y Demo](./CIERRE_CAJA_DESPLIEGUE.md): conciliación, seed de demostración y configuración de Render.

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
