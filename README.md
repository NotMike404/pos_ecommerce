# POS & E-commerce

API REST para gestionar el catálogo, el inventario y las ventas de mostrador y en línea de un negocio. El proyecto está construido con NestJS, Prisma y PostgreSQL.

## Funcionalidades

- Autenticación con Passport y JWT para ADMIN, CAJERO y CLIENTE; registro público de clientes y creación de cuentas internas por ADMIN.
- Catálogo público que oculta productos agotados y administración de productos restringida a ADMIN.
- POS de mostrador: apertura de caja, registro de ventas, cobro y actualización transaccional del stock.
- Carrito para clientes autenticados y confirmación de pedidos en línea con verificación transaccional del stock.
- Cola de pedidos web y de redes sociales, con estados para su seguimiento logístico.
- Total de pedido calculado únicamente con productos; el sistema no calcula costos de envío.
- Consulta de ventas POS por fecha y documentación de la API en Swagger.

## Documentación

- [Descripción del sistema](./DESCRIPCION_DEL_SISTEMA.md)
- [Identidad, roles y catálogo](./IDENTIDAD_ROLES_Y_CATALOGO.md)
- [Modelo de datos](./MODELO_DE_DATOS.md)
- [Punto de Venta (POS)](./PUNTO_DE_VENTA_POS.md)
- [Tienda en Línea, Sincronización y Logística](./TIENDA_EN_LINEA_SINCRONIZACION_LOGISTICA.md)

## Requisitos para ejecutar localmente

- Node.js compatible con las versiones instaladas en `package.json`.
- PostgreSQL local.

Configura un archivo `.env` en la raíz del proyecto:

```env
DATABASE_URL="postgresql://USUARIO:CONTRASENA@localhost:5432/pos_ecommerce?schema=public"
JWT_SECRET="define-un-secreto-largo-para-desarrollo"
```

No uses valores reales de producción en ejemplos ni subas `.env` a Git.

## Instalación y ejecución

```bash
npm install
npx prisma migrate dev
npx prisma generate
npm run start:dev
```

Swagger queda disponible en `http://localhost:3000/api`.

Para generar Prisma, compilar e iniciar la versión compilada en local:

```bash
npm run start:compiled
```

`npm run start:dev` sirve para desarrollar con recarga al guardar. `npm run start:compiled` ejecuta `prebuild`, compila el proyecto y luego inicia el código compilado.

## Base de datos

La base de datos de desarrollo es PostgreSQL local.
