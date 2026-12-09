# POS & E-commerce

API REST para un negocio que unifica el catálogo y el inventario de mostrador y de la tienda en línea. El proyecto está construido con NestJS, Prisma y PostgreSQL.

## Funciones del sistema

- Login con Passport y JWT para usuarios ADMIN, CAJERO y CLIENTE.
- Registro público de clientes y creación de cuentas internas por ADMIN.
- Catálogo público con filtro por categoría.
- Creación, actualización y desactivación de productos, restringidas a ADMIN.
- Documentación interactiva en Swagger.

El esquema de datos también contempla POS, caja, carritos y órdenes; esos flujos todavía están pendientes de implementación.

## Documentación

- [Descripción del sistema](./DESCRIPCION_DEL_SISTEMA.md)
- [Identidad, roles y catálogo](./IDENTIDAD_ROLES_Y_CATALOGO.md)
- [Modelo de datos](./MODELO_DE_DATOS.md)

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

## Base de datos y despliegue

La base de datos de desarrollo es PostgreSQL local. El destino de producción definido para el proyecto es una API en Render conectada a PostgreSQL administrado en Supabase; el despliegue todavía está pendiente.
