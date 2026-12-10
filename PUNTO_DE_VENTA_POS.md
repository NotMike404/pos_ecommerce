# Punto de Venta (POS) — martes, 8 de diciembre de 2026

## Propósito

El POS permite que un cajero abra una caja, registre productos, cobre una venta y actualice el inventario.

## Funcionalidades

- Apertura de caja por un usuario autenticado con rol CAJERO. El monto inicial debe ser un valor válido y no negativo.
- Creación de una venta abierta asociada a la caja abierta del cajero.
- Incorporación de productos a la venta, validando que la cantidad sea un entero positivo y que el producto activo tenga stock suficiente.
- Cálculo del subtotal y total de la venta. Se conservan en el detalle los precios y costos unitarios usados al agregar el producto.
- Cobro con los métodos `EFECTIVO`, `TARJETA` y `TRANSFERENCIA_QR`.
- Descuento del inventario y cambio de estado de la venta a `COMPLETADA` dentro de una transacción. Si el stock no alcanza al cobrar, la operación se rechaza.
- Consulta de ventas completadas por fecha con formato `YYYY-MM-DD`.
- Protección de las operaciones POS con JWT y autorización del rol CAJERO.
- Cierre de caja por el cajero que la abrió o por ADMIN. El efectivo esperado se calcula como monto inicial más ventas completadas pagadas en efectivo; tarjeta y transferencia/QR no se suman al cajón.
- Conciliación de efectivo reportado contra el esperado; la diferencia se guarda como `reportado - esperado` (positiva si sobra, negativa si falta).
- No se permite pagar ventas de una caja cerrada.

## Rutas relacionadas

| Método y ruta | Función |
|---|---|
| `POST /pos/cajas` | Abre una caja para el cajero autenticado. |
| `PATCH /pos/cajas/{cajaId}/cerrar` | Cierra y concilia una caja; recibe `efectivoReportado`. |
| `POST /pos/ventas` | Crea una venta y recibe `cajaId`, obtenido de `POST /pos/cajas`. |
| `POST /pos/ventas/{ventaPosId}/items` | Agrega un producto. `ventaPosId` es el ID principal devuelto por `POST /pos/ventas`; `productoId` corresponde a un producto del catálogo. |
| `POST /pos/ventas/{ventaPosId}/pagar` | Cobra la misma venta, usando el ID principal de la venta, no el ID de una línea de detalle. |
| `GET /pos/ventas?fecha=YYYY-MM-DD` | Lista las ventas completadas de la fecha indicada. |

## Archivos relacionados

- `src/pos/pos.controller.ts`: rutas HTTP y esquemas documentados en Swagger.
- `src/pos/pos.service.ts`: validaciones, cálculos, persistencia y transacciones del flujo.
- `src/pos/pos.module.ts`: registro del módulo POS y sus dependencias.
- `src/auth/guards/cajero.guard.ts`: autorización del rol CAJERO.
- `src/app.module.ts`: incorporación de `PosModule` a la aplicación.

## Pruebas

- `npm run build` terminó correctamente; el comando también generó el cliente Prisma.
- En Swagger se completó una venta de prueba de 2 unidades: el total fue `700` y el stock del producto bajó de `15` a `13`.
- Se intentó agregar `15` unidades cuando el stock disponible era `13`. La API respondió `400 Bad Request` con el mensaje `La cantidad solicitada supera el stock disponible.`.
