# POS & E-commerce

API REST para gestionar el catálogo, el inventario y las ventas de mostrador y en línea de un negocio. El proyecto está construido con NestJS, Prisma y PostgreSQL.

## Funcionalidades

- Autenticación con Passport y JWT para ADMIN, CAJERO y CLIENTE; registro público de clientes y creación de cuentas internas por ADMIN.
- Catálogo público que oculta productos agotados y administración de productos restringida a ADMIN.
- POS de mostrador: apertura de caja, registro de ventas, cobro y actualización transaccional del stock.
- Cierre y conciliación de caja: fondo inicial más ventas POS completadas en efectivo; registra efectivo contado y diferencia.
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
- [Cierre de Caja, Despliegue y Demo](./CIERRE_CAJA_DESPLIEGUE.md)
- [Modelo de datos y diagrama entidad-relación](./MODELO_DE_DATOS.md)

## Requisitos para ejecutar localmente

- Node.js compatible con las versiones instaladas en `package.json`.
- PostgreSQL local.

Configura un archivo `.env` en la raíz del proyecto:

```env
DATABASE_URL="postgresql://USUARIO:CONTRASENA@localhost:5432/pos_ecommerce?schema=public"
JWT_SECRET="define-un-secreto-largo-para-desarrollo"
SEED_TEST_PASSWORD="reemplaza-con-una-contrasena-segura"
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
El seed se ejecuta con `npm run db:seed` y requiere `SEED_TEST_PASSWORD`; reemplaza el valor de ejemplo por uno propio. El archivo `.env` está excluido de Git.

Para generar Prisma, compilar e iniciar la versión compilada en local:

```bash
npm run start:compiled
```

`npm run start:dev` sirve para desarrollar con recarga al guardar. `npm run start:compiled` ejecuta `prebuild`, compila el proyecto y luego inicia el código compilado.

## Despliegue

El servicio de API se creó manualmente desde el Dashboard de Render. Para esta configuración, el comando de compilación es `npm ci --include=dev && npm run build` y el de inicio es `npm run start:prod`. La compilación incluye dependencias de desarrollo porque Nest CLI, Prisma CLI y TSX se usan durante la compilación y el seed.

Configura `DATABASE_URL` con la conexión de PostgreSQL de Neon y define `SEED_TEST_PASSWORD` y `JWT_SECRET` como variables privadas en Render. No pegues ni subas esos valores al repositorio. Las migraciones de Prisma deben ejecutarse conscientemente contra la base y rama correctas; el seed no se ejecuta automáticamente desde la configuración manual.

El servicio publica Swagger en la ruta `/api` de la URL asignada por Render. Las cuentas de demostración creadas por el seed son `admin@tienda.com`, `cajero@tienda.com` y `cliente@tienda.com`; las tres usan la contraseña indicada por `SEED_TEST_PASSWORD`. No escribas la contraseña real en este README.

## Base de datos local

La base de datos de desarrollo es PostgreSQL local.
