# Arquitectura del Sistema — POS & E-commerce Híbrido

> Documento base de diseño, reglas de negocio y modelo de datos para el **Sistema Híbrido de Punto de Venta (POS) y Comercio Electrónico**.

---

## 1. Propósito del Sistema

Unificar la operación de un negocio en una sola **API RESTful (NestJS + PostgreSQL + Prisma)** para resolver tres problemas clave del caso de negocio:
1. **Evitar sobreventas (quiebres de inventario):** El mostrador físico y la tienda web consultan y descuentan del **mismo stock centralizado** mediante transacciones atómicas.
2. **Eliminar la ceguera financiera:** Registrar tanto el costo de adquisición como el precio de venta histórico en cada transacción y permitir el cuadre diario de caja.
3. **Generar confianza y orden logístico:** Contar con un catálogo digital público y una cola de órdenes estructurada (para pedidos web y cierres manuales de redes sociales como Facebook Marketplace).

---

## 2. Stack Tecnológico Obligatorio

| Capa | Tecnología | Función en el proyecto |
| :--- | :--- | :--- |
| **Backend / API** | **NestJS** (TypeScript) | Arquitectura modular (Modules, Controllers, Services, DTOs, Guards, Pipes). |
| **Base de Datos** | **PostgreSQL** | Base de datos relacional (local para desarrollo y **Supabase** en producción). |
| **ORM** | **Prisma** | Modelado en `schema.prisma`, migraciones, transacciones (`$transaction`) y seed. |
| **Autenticación** | **Passport + JWT** | Estrategia JWT (`@nestjs/passport`) y control de acceso por roles (`Guards`). |
| **Documentación** | **Swagger (OpenAPI)** | Interfaz interactiva para probar y documentar todos los endpoints y DTOs. |
| **Despliegue** | **Render + Supabase** | API publicada en la nube conectada a PostgreSQL gestionado. |

---

## 3. Roles y Control de Acceso

1. **`ADMIN` (Administrador / Dueño):**
   - Creado por otro Admin o mediante el seed inicial (no se autoregistra).
   - Crea cuentas de `CAJERO` y otros `ADMIN`.
   - Gestiona categorías, productos, costos de compra (`costo_compra`) y stock.
   - Realiza apertura/cierre de caja con conciliación de efectivo y gestiona estados de órdenes logísticas (incluyendo registro manual de ventas de redes sociales).
2. **`CAJERO` (Personal de Mostrador):**
   - Creado por el `ADMIN` (no se autoregistra).
   - Opera el módulo de Punto de Venta (POS): abre ventas, agrega productos, procesa pagos y consulta ventas del día.
   - Puede abrir/cerrar turno de caja (según flujo operativo) y ver catálogo sin necesidad de exponer reportes administrativos globales.
3. **`CLIENTE` (Cliente Web):**
   - Se autoregistra directamente desde la tienda en línea y queda activo de inmediato.
   - Gestiona sus direcciones de envío, consulta el catálogo público (donde **no** ve `costo_compra` ni productos con stock `0`), arma su carrito y confirma pedidos.

---

## 4. Modelo de Datos (11 Tablas Normalizadas)

> La rúbrica exige un mínimo de **9 tablas**. Nuestro modelo cuenta con **11 tablas** agrupadas en 4 dominios:

### Dominio A: Identidad y Clientes
1. **`usuarios`**: Almacena las cuentas del sistema (`ADMIN`, `CAJERO`, `CLIENTE`), credenciales encriptadas y estado activo.
2. **`direcciones`**: Almacena los teléfonos, direcciones y referencias de envío de los clientes web (normalizada para permitir múltiples direcciones por usuario).

### Dominio B: Catálogo e Inventario Centralizado
3. **`categorias`**: Agrupa los productos para facilitar la búsqueda en mostrador y el filtrado en la tienda web.
4. **`productos`**: Única fuente de verdad de la mercadería (`codigo_sku`, `costo_compra`, `precio_venta`, `stock`). Tanto POS como E-commerce operan sobre este mismo campo `stock`.

### Dominio C: Punto de Venta (POS) y Flujo de Caja
5. **`cajas`**: Registra la apertura y cierre de caja (monto inicial, efectivo esperado, efectivo reportado y diferencia) para conciliar el dinero físico contra las ventas en efectivo del POS.
6. **`ventas_pos`**: Representa cada venta presencial o comprobante de mostrador (`numero_venta`, `metodo_pago`, `total`, `estado`: `ABIERTA`, `COMPLETADA`, `CANCELADA`).
7. **`detalle_ventas_pos`**: Guarda los productos y cantidades de cada venta física, congelando `precio_unitario` y `costo_unitario` del momento de la venta para mantener el historial financiero real.

### Dominio D: E-commerce y Cola Logística
8. **`carritos`**: Carrito de compras activo vinculado 1 a 1 con un cliente web.
9. **`detalle_carritos`**: Ítems (producto y cantidad) agregados al carrito antes de confirmar el pedido.
10. **`ordenes`**: Cola unificada de pedidos web y pedidos registrados manualmente desde redes sociales (`WEB` / `REDES_SOCIALES`), con ciclo de vida (`PENDIENTE`, `PAGADO`, `EN_CAMINO`, `ENTREGADO`, `CANCELADO`) y dirección/referencias de envío.
11. **`detalle_ordenes`**: Guarda los productos, cantidades y precios/costos históricos congelados de cada orden confirmada.

---

## 5. Reglas de Negocio Críticas (Puntos Clave de Evaluación)

1. **Sincronización Bidireccional Transaccional:**
   - Al completar una venta en POS o confirmar una orden en E-commerce, la validación de stock suficiente, el descuento en `productos.stock` y la creación de registros se ejecutan dentro de una **transacción atómica** (`prisma.$transaction`). Si algo falla o el stock es insuficiente, nada se guarda.
2. **Bloqueo de Stock Cero en Tienda Web:**
   - El catálogo público oculta o bloquea la compra de productos con `stock <= 0`.
3. **Privacidad del Costo de Adquisición:**
   - El campo `costo_compra` nunca se expone en los endpoints públicos ni para el rol `CLIENTE`.
4. **Exclusión del Costo de Envío (Delivery Tercerizado):**
   - El envío (Yango, Uber, etc.) se cotiza y paga directamente al motorista fuera del sistema. El campo `total` en `ordenes` suma **estricta y únicamente** el valor de los productos.
5. **Precios Históricos:**
   - Si el precio o costo de un producto cambia hoy, las ventas y órdenes pasadas conservan su `precio_unitario` y `costo_unitario` original en `detalle_ventas_pos` y `detalle_ordenes`.

---

## 6. Arquitectura Modular en NestJS (Estructura Objetivo)

```text
src/
├── prisma/            # Conexión global de PrismaService y PrismaModule
├── auth/              # Login, registro de clientes, Passport JWT, RolesGuard
├── users/             # Gestión de usuarios (Admin crea cajeros/admins) y direcciones
├── categories/        # CRUD de categorías
├── products/          # CRUD de catálogo, filtro por categoría y vista pública vs admin
├── cash-registers/    # Apertura, cierre y conciliación de caja
├── pos/               # Flujo de venta presencial (abrir venta, carrito POS, cobro transaccional)
├── cart/              # Carrito de compras para clientes web
├── orders/            # Checkout web, registro manual redes sociales y cola de estados logísticos
├── app.module.ts
└── main.ts            # Configuración de ValidationPipe global y Swagger
```
