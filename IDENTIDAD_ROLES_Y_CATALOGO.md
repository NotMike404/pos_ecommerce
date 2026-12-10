# Identidad, roles y catálogo

Este documento describe cómo funciona actualmente la autenticación, el control de acceso y el catálogo de productos.

## Funciones disponibles

- Inicio de sesión para cuentas ADMIN, CAJERO y CLIENTE mediante email y contraseña.
- Registro público de cuentas CLIENTE.
- Creación de cuentas ADMIN y CAJERO por un ADMIN autenticado.
- Consulta pública del catálogo y filtro opcional por categoría.
- Creación, actualización y desactivación de productos por ADMIN.
- Documentación de las rutas en Swagger: `http://localhost:3000/api`.

## Inicio de sesión y token

La ruta `POST /auth/login` recibe `email` y `password`. Passport activa la estrategia local, que llama a `AuthService`. El servicio busca la cuenta, verifica que esté activa y compara la contraseña recibida con su hash almacenado usando bcrypt.

Si las credenciales son válidas, `JwtService` firma un token con el identificador del usuario (`sub`), su email y su rol. El token vence en un día. La contraseña no se incluye en el token ni se guarda sin hash. `JWT_SECRET` se configura mediante una variable de entorno y no debe subirse al repositorio.

## Registro de cuentas

### Clientes

`POST /auth/register` crea una cuenta CLIENTE activa. El cuerpo no permite elegir el rol: el servicio asigna CLIENTE directamente, aunque alguien agregue un campo `rol` a la petición.

### Cuentas internas

`POST /auth/internal-accounts` recibe nombre, email, contraseña y el rol ADMIN o CAJERO. Requiere un JWT válido y que el usuario autenticado sea ADMIN. El servicio rechaza emails duplicados y guarda la contraseña con bcrypt.

Los tres roles son registros del mismo modelo `Usuario`; el campo `rol` los distingue.

## Protección de rutas

La autenticación determina quién realiza la petición; la autorización determina qué acciones puede realizar.

En las rutas internas se ejecutan dos comprobaciones, en este orden:

1. `AuthGuard('jwt')` valida la firma y el vencimiento del token Bearer.
2. `AdminGuard` comprueba que el rol de `request.user` sea ADMIN.

Por eso, una petición sin token válido obtiene `401 Unauthorized`; un usuario autenticado con rol insuficiente obtiene `403 Forbidden`.

## Rutas

| Método y ruta | Acceso | Función |
|---|---|---|
| `POST /auth/login` | Público | Valida credenciales y devuelve un JWT. |
| `POST /auth/register` | Público | Registra un cliente activo. |
| `POST /auth/internal-accounts` | ADMIN con JWT | Crea una cuenta ADMIN o CAJERO. |
| `GET /products` | Público | Lista productos activos con stock mayor que cero; acepta `categoriaId`. |
| `GET /products/:id` | Público | Busca un producto activo por su ID. |
| `POST /products` | ADMIN con JWT | Crea un producto conectado a una categoría existente. |
| `PUT /products/:id` | ADMIN con JWT | Actualiza un producto. |
| `DELETE /products/:id` | ADMIN con JWT | Desactiva un producto. |

El catálogo público selecciona SKU, nombre, descripción, precio de venta, stock y categoría; no devuelve `costoCompra`. El listado oculta productos con stock cero. Aunque la consulta por ID puede mostrar un producto activo agotado, el carrito impide agregar unidades que excedan el stock y el checkout vuelve a validar el inventario antes de confirmar. Las rutas administrativas pueden manejar el costo de compra.

El borrado del catálogo es lógico: `DELETE` cambia `activo` a `false`, y las consultas públicas filtran los productos activos. Así se conserva el registro en vez de borrarlo de la base. No hay una ruta para listar productos inactivos ni un endpoint separado para reactivarlos. El service acepta el campo `activo` opcional al actualizar, pero el controller y Swagger todavía no documentan ese campo; por eso la reactivación no forma parte de la API documentada actualmente.

Para crear un producto, `categoriaId` debe corresponder al ID de una categoría existente. Un error Prisma `P2025` al crear normalmente significa que no encontró esa categoría.

## Organización del código

- [`src/auth/strategies/local.strategy.ts`](./src/auth/strategies/local.strategy.ts): estrategia de Passport para email y contraseña.
- [`src/auth/strategies/jwt.strategy.ts`](./src/auth/strategies/jwt.strategy.ts): validación de tokens Bearer.
- [`src/auth/guards/admin.guard.ts`](./src/auth/guards/admin.guard.ts): autorización de ADMIN.
- [`src/auth/auth.controller.ts`](./src/auth/auth.controller.ts): rutas de autenticación.
- [`src/auth/auth.service.ts`](./src/auth/auth.service.ts): login, emisión de tokens y registros.
- [`src/users/users.service.ts`](./src/users/users.service.ts): búsquedas y escrituras de usuarios.
- [`src/products/products.controller.ts`](./src/products/products.controller.ts): rutas HTTP del catálogo.
- [`src/products/products.service.ts`](./src/products/products.service.ts): operaciones del catálogo con Prisma.
- [`src/main.ts`](./src/main.ts): arranque de NestJS y configuración de Swagger.

En NestJS, el controller recibe la petición, el service ejecuta la lógica y el module conecta sus dependencias.

## Esquema y ejecución local

Los modelos usan UUID generados automáticamente como identificadores internos. La API también usa campos legibles como email y SKU; el consumidor no necesita memorizar UUIDs.

El nombre de las columnas de credenciales se cambió de `correo`/`contrasena` a `email`/`password` mediante una migración que renombra las columnas existentes. `npx prisma generate` regenera el cliente Prisma a partir del esquema; no ejecuta migraciones ni cambia datos.

En `package.json`, `prebuild` genera el cliente antes de `build`. `start:compiled` compila e inicia el resultado; `start:dev` inicia el modo de desarrollo con recarga.

`@ApiBody` documenta los campos de petición en Swagger. Esa documentación por sí sola no valida los datos al ejecutarse; la validación de entrada se puede añadir con DTOs y pipes.
