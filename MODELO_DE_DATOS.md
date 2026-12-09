# Modelo de datos

El esquema Prisma define 11 tablas relacionales para usuarios, direcciones, catálogo, inventario, ventas POS, carritos, órdenes y caja. Este documento describe el modelo; tener una tabla en la base no significa que el endpoint o flujo de negocio asociado ya esté implementado.

## Conceptos del modelo

- **Llave primaria (`id`):** identifica de forma única cada registro. Los modelos usan UUID generados por Prisma. Se usan internamente; las personas pueden identificar productos por su SKU y categorías por su nombre.
- **Llave foránea:** conecta un registro con otro. Por ejemplo, `Producto.categoriaId` apunta a una categoría existente.
- **Uno a muchos (`1:N`):** una categoría puede tener muchos productos.
- **Uno a uno (`1:1`):** un usuario puede tener como máximo un carrito, porque `Carrito.usuarioId` es único.
- **Muchos a muchos (`N:M`):** una venta contiene varios productos y un producto puede aparecer en muchas ventas. Las tablas de detalle guardan cada combinación.

## Tablas

### Identidad

1. **`usuarios`**: almacena cuentas ADMIN, CAJERO y CLIENTE. Guarda nombre, email, hash de password, rol y estado activo.
2. **`direcciones`**: almacena etiquetas, calle, referencias, teléfono y dirección principal. Cada dirección pertenece a un usuario; un usuario puede tener varias.

### Catálogo e inventario

3. **`categorias`**: agrupa productos; el nombre es único.
4. **`productos`**: guarda SKU único, categoría, nombre, descripción, costo de compra, precio de venta, stock y estado activo. POS y tienda web deben operar sobre este mismo stock.

### POS y caja

5. **`cajas`**: registra quién abrió la caja, fecha de apertura, monto inicial, cierre, efectivo reportado, efectivo esperado, diferencia y estado.
6. **`ventas_pos`**: representa una venta de mostrador, con número único, caja, cajero, método de pago, total, estado y fecha.
7. **`detalle_ventas_pos`**: registra los productos de cada venta, cantidades, precio unitario, costo unitario y subtotal. Guarda el precio y costo de ese momento para conservar el historial si el producto cambia después.

### Carritos y órdenes

8. **`carritos`**: representa el carrito de un usuario; `usuarioId` es único, así que cada usuario puede tener como máximo uno.
9. **`detalle_carritos`**: guarda qué productos y cantidades contiene un carrito.
10. **`ordenes`**: representa un pedido web o registrado desde redes sociales. Guarda cliente opcional, datos de contacto y destino, origen, estado y total. El esquema no tiene un campo de costo de envío.
11. **`detalle_ordenes`**: guarda los productos, cantidades, precio unitario, costo unitario y subtotal de cada orden.

## Relaciones principales

| Relación | Cardinalidad | Uso |
|---|---|---|
| Usuario — Dirección | `1:N` | Un usuario puede guardar varias direcciones. |
| Usuario — Carrito | `1:1` | Un usuario tiene como máximo un carrito. |
| Usuario — Caja | `1:N` | Un usuario puede abrir distintos turnos de caja. |
| Usuario — Venta POS | `1:N` | Un cajero puede registrar muchas ventas. |
| Usuario — Orden | `1:N`, opcional desde la orden | Una orden puede estar asociada a un cliente web; las órdenes de redes pueden no tener cuenta. |
| Categoría — Producto | `1:N` | Una categoría agrupa productos. |
| Caja — Venta POS | `1:N` | Una caja agrupa las ventas de un turno. |
| Venta POS — Producto | `N:M` mediante `detalle_ventas_pos` | El detalle guarda cantidad y valores históricos. |
| Carrito — Producto | `N:M` mediante `detalle_carritos` | El detalle guarda las cantidades del carrito. |
| Orden — Producto | `N:M` mediante `detalle_ordenes` | El detalle guarda los artículos de un pedido. |

## Decisiones de negocio reflejadas

- `stock` vive en `productos` para que los canales compartan una única cantidad disponible.
- `costoCompra` y `precioVenta` son datos distintos; el costo de compra es interno y no debe incluirse en respuestas públicas.
- Los detalles de ventas y órdenes guardan copias de precio y costo para preservar el valor histórico.
- `Orden.total` corresponde a los productos; el envío lo gestiona y cobra un servicio externo.
- Los UUID son identificadores internos, no códigos que una persona deba memorizar. Un ID serial también habría sido válido para una base centralizada.

## Módulos de aplicación

El esquema incluye tablas para POS, caja, carritos y órdenes. La aplicación cuenta con módulos de autenticación, usuarios y catálogo de productos; los flujos de POS, e-commerce, logística y caja están pendientes de desarrollo.
