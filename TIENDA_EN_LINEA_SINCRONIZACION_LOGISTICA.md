# Tienda en Línea, Sincronización y Logística

## Funcionalidades

- Los clientes autenticados pueden consultar su carrito y agregar productos.
- El catálogo público lista productos activos con stock mayor que cero.
- Al agregar artículos al carrito se valida cantidad, estado activo y stock disponible.
- Al confirmar un pedido web, se vuelve a validar y descontar el stock dentro de una transacción. Si un producto ya no tiene unidades suficientes, la operación se revierte.
- Los pedidos web comienzan en estado `PENDIENTE`; el carrito se vacía después de confirmar.
- Los pedidos registrados manualmente por ventas cerradas en redes sociales comienzan en estado `PAGADO` y también descuentan inventario dentro de una transacción.
- Los pedidos guardan nombre, teléfono, dirección de destino y referencia opcional.
- El total se calcula a partir de los subtotales de productos. No se calcula ni se registra costo de envío.
- ADMIN y CAJERO pueden consultar la cola y cambiar estados mediante transiciones permitidas. Cancelar un pedido `PENDIENTE` o `PAGADO` restaura las unidades al stock.

## Rutas

| Método y ruta | Acceso | Función |
|---|---|---|
| `GET /cart` | CLIENTE con JWT | Consulta el carrito propio; lo crea si todavía no existe. |
| `POST /cart/items` | CLIENTE con JWT | Agrega unidades de un producto al carrito. |
| `POST /cart/checkout` | CLIENTE con JWT | Confirma el carrito y crea un pedido web. |
| `POST /orders/social` | ADMIN o CAJERO con JWT | Registra un pedido de una venta cerrada por redes sociales. |
| `GET /orders` | ADMIN o CAJERO con JWT | Consulta pedidos ordenados por fecha de creación. |
| `PATCH /orders/:id/status` | ADMIN o CAJERO con JWT | Cambia el estado si la transición está permitida. |

## Ciclo de estados

- `PENDIENTE` → `PAGADO` o `CANCELADO`
- `PAGADO` → `EN_CAMINO` o `CANCELADO`
- `EN_CAMINO` → `ENTREGADO`
- `CANCELADO` y `ENTREGADO` son estados finales.

No se permite cancelar pedidos que ya estén `EN_CAMINO`.

## Archivos relacionados

- `src/products/products.service.ts`: filtro de productos con stock disponible.
- `src/cart/cart.controller.ts` y `src/cart/cart.service.ts`: carrito de cliente y confirmación de pedidos web.
- `src/cart/cart.module.ts`: registro del módulo de carrito y sus dependencias.
- `src/orders/orders.controller.ts` y `src/orders/orders.service.ts`: cola, registro manual desde redes y ciclo de estados.
- `src/orders/orders.module.ts`: registro del módulo de pedidos.
- `src/auth/guards/cliente.guard.ts`: acceso de clientes al carrito.
- `src/auth/guards/operador.guard.ts`: acceso de ADMIN y CAJERO a la gestión de pedidos.
- `src/app.module.ts`: registro de los módulos de carrito y pedidos.

## Verificación de compilación

`npm run build` terminó correctamente después de implementar las rutas de carrito, checkout y pedidos.

## Pruebas funcionales registradas

- El cliente consultó un carrito inicialmente vacío, agregó 2 cables USB-C y comprobó que aparecieran en `GET /cart`.
- `POST /cart/checkout` creó una orden web en estado `PENDIENTE`, con total `240` por productos y datos de dirección/referencia.
- El stock del cable bajó de `30` a `28` en `GET /products`; el carrito quedó vacío después del checkout.
- La orden apareció en `GET /orders` y recorrió `PENDIENTE` → `PAGADO` → `EN_CAMINO` → `ENTREGADO`.
- Un pedido de redes se creó como `PAGADO`; al cancelarlo, el stock del cable volvió a `28`.
