# Cierre de Caja, Despliegue y Demo

## Cierre y conciliación

El endpoint `PATCH /pos/cajas/{cajaId}/cerrar` recibe el efectivo contado y cierra una caja abierta. El efectivo esperado se calcula así:

```text
efectivo esperado = monto inicial + ventas POS completadas pagadas en efectivo
diferencia = efectivo reportado - efectivo esperado
```

Los pagos con tarjeta o transferencia/QR no se suman al efectivo de caja. El cajero puede cerrar su propia caja y ADMIN puede cerrar cualquiera. Después del cierre, no se puede cobrar una venta de esa caja.

## Seed de demostración

El seed se configura mediante `prisma.config.ts` y se ejecuta con `npm run db:seed`. Incluye:

- Usuarios de prueba ADMIN, CAJERO y CLIENTE.
- Dirección de ejemplo, categorías y productos con inventario.
- Una caja cerrada y una venta POS completada pagada en efectivo.
- Pedidos web y de redes en estados `PENDIENTE`, `PAGADO`, `EN_CAMINO` y `ENTREGADO`.

Los registros usan claves únicas para poder volver a ejecutar el seed sin duplicarlos ni reponer o descontar stock dos veces. El password común de las cuentas demo proviene de `SEED_TEST_PASSWORD`; requiere al menos 12 caracteres y no se guarda en el repositorio. La contraseña configurada debe mantenerse privada.

El seed no precarga carritos: el carrito de cada cliente se crea al consultar `GET /cart` y se vacía al confirmar una orden.

## Render y Neon

El servicio Node se creó manualmente desde el Dashboard de Render; no usa Blueprint ni `render.yaml`:

- `npm ci --include=dev && npm run build` instala también las herramientas de compilación.
- `npm run start:prod` inicia NestJS.
- `DATABASE_URL`, `JWT_SECRET` y `SEED_TEST_PASSWORD` se configuran como variables privadas en Render.
- Las migraciones deben ejecutarse conscientemente contra el proyecto y la rama correctos de Neon. El seed no se ejecuta automáticamente.
- Swagger se publica en `/api` bajo el dominio asignado al servicio.

El archivo de entorno local está excluido de Git. No copies credenciales de Neon, Render ni contraseñas de demostración en archivos versionados.

## Diagrama entidad-relación

El diagrama con las 11 tablas, sus campos y relaciones está en [Modelo de datos](./MODELO_DE_DATOS.md).

## Verificación

- `npx tsc` aplicado al seed terminó sin errores.
- `npm run build` terminó correctamente y generó Prisma Client.
