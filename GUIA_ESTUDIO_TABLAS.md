# Guía Súper Sencilla: ¿Por qué existen estas 11 tablas y cómo se conectan?

> **Nota:** Este archivo es tu acordeón personal para entender la base de datos de cero a cien y responder con seguridad en el examen oral. Cuando termines el proyecto lo puedes borrar.

---

## Primero: 3 conceptos básicos que te pueden preguntar

1. **Llave Primaria (`PK` - `id`):** Es como el CURP de cada fila. Ningún registro se puede repetir. Usamos `uuid` (un código largo único como `a81bc81b-dead...`) para que nadie adivine cuántos usuarios o ventas tienes.
2. **Llave Foránea (`FK` - `algo_id`):** Es el "cable" que conecta una tabla con otra. Por ejemplo, si `productos` tiene `categoria_id`, significa que cada producto apunta a su categoría.
3. **Cardinalidad (¿Quién tiene a cuántos?):**
   - **Uno a Muchos (`1:N`):** Por ejemplo, **1** categoría tiene **muchos** productos.
   - **Uno a Uno (`1:1`):** Por ejemplo, **1** cliente web tiene **1** solo carrito activo al mismo tiempo.

---

## El recorrido paso a paso (Cómo viaja la información)

Imagina tu negocio como una historia de 4 capítulos. Así es como se conectan las **11 tablas**:

### Capítulo 1: ¿Quién entra al sistema? (Identidad)
1. **`usuarios`**  
   - **¿Para qué existe?** Guarda a todas las personas que inician sesión: el **Admin/Dueño**, el **Cajero** y el **Cliente Web**.  
   - **¿Por qué no hicimos 3 tablas separadas?** Porque todos inician sesión igual (con correo y contraseña). Solo los distinguimos con la columna `rol` (`ADMIN`, `CAJERO`, `CLIENTE`).
2. **`direcciones`** *(Se conecta con `usuarios` -> 1 usuario puede tener muchas direcciones)*  
   - **¿Para qué existe?** Cuando un cliente compra por internet, necesita decirnos a dónde mandar el paquete y sus referencias (*"casa azul frente al parque"*).  
   - **¿Por qué no poner la dirección dentro de `usuarios`?** Porque un cliente puede querer guardar su casa y su trabajo; y además, un Cajero o Admin no necesitan dirección de envío.

---

### Capítulo 2: ¿Qué vendemos? (El corazón del negocio)
3. **`categorias`**  
   - **¿Para qué existe?** Para agrupar productos (ejemplo: *Playeras*, *Tenis*, *Accesorios*) y poder filtrarlos fácil en la web y en caja.
4. **`productos`** *(Se conecta con `categorias` -> 1 categoría tiene muchos productos)*  
   - **¿Para qué existe?** Es la **única bodega digital** del negocio.  
   - **El secreto clave:** Aquí vive la columna **`stock`**. Tanto la tienda física (POS) como la tienda en línea miran y descuentan de **este mismo número**. Así jamás vendes por internet algo que ya se vendió hace 1 minuto en mostrador.
   - **Ojo para el examen:** Aquí guardamos `costo_compra` (lo que le costó al dueño) y `precio_venta` (a lo que se vende). Al cliente web **nunca** le mostramos `costo_compra`.

---

### Capítulo 3: Venta en la tienda física (Mostrador / POS)
5. **`cajas`** *(Se conecta con `usuarios` -> quién abrió la caja)*  
   - **¿Para qué existe?** Antes de empezar a cobrar en mostrador, alguien abre la caja con un fondo inicial (ej. \$500 pesos de cambio). Al final del día se cierra la caja, el cajero cuenta los billetes físicos (`efectivo_reportado`) y el sistema lo compara contra lo que sumaron las ventas en efectivo (`efectivo_esperado`) para ver si faltó o sobró dinero (`diferencia`).
6. **`ventas_pos`** *(Se conecta con `cajas` y con `usuarios`)*  
   - **¿Para qué existe?** Es el **ticket o comprobante** de la venta presencial.  
   - **¿Por qué se conecta con `cajas`?** Para saber a qué turno de caja pertenece ese dinero.  
   - **¿Por qué se conecta con `usuarios` (`cajero_id`)?** Para saber qué cajero hizo el cobro.  
   - **¿Por qué tiene `estado` (`ABIERTA`, `COMPLETADA`)?** Porque el cajero primero "abre" la venta como un carrito rápido en pantalla, va escaneando productos y al final cobra y la pasa a `COMPLETADA`.
7. **`detalle_ventas_pos`** *(Conecta a `ventas_pos` con `productos`)*  
   - **¿Para qué existe?** Un ticket puede tener 1 refresco, 2 papitas y 1 cargador. No podemos meter columnas `producto1`, `producto2`, `producto3` en `ventas_pos` porque sería infinito.  
   - Por eso existe esta tabla intermedia: cada fila es **"en este ticket se vendió X producto, tanta cantidad, a tal precio"**.
   - **Pregunta fija de examen:** *¿Por qué repetimos `precio_unitario` y `costo_unitario` aquí si ya están en `productos`?*  
     **Respuesta:** Porque si la próxima semana subes el precio de un producto en `productos`, el ticket de hoy no debe cambiar su total ni su ganancia histórica.

---

### Capítulo 4: Venta por internet y redes sociales (E-commerce y Logística)
8. **`carritos`** *(Se conecta `1:1` con `usuarios`)*  
   - **¿Para qué existe?** Es el carrito temporal donde el cliente web va guardando cosas mientras navega antes de pagar. Un cliente solo tiene un carrito activo.
9. **`detalle_carritos`** *(Conecta a `carritos` con `productos`)*  
   - **¿Para qué existe?** Guarda qué productos y qué cantidad tiene el cliente metidos en su carrito en este momento. *(Todavía no descuenta stock hasta que confirme la orden).*
10. **`ordenes`** *(Se conecta opcionalmente con `usuarios`)*  
    - **¿Para qué existe?** Cuando el cliente web da clic en "Confirmar pedido" (o cuando el dueño cierra una venta por Facebook Marketplace y la mete a mano), nace una **orden** en la cola de logística.
    - **¿Por qué `cliente_id` puede quedar vacío?** Porque si alguien te compró por Facebook Marketplace (`origen = REDES_SOCIALES`), no tiene cuenta en tu web, así que guardamos directo su nombre, teléfono, dirección y referencia en la orden.
    - **Regla de oro:** El `total` aquí **solo suma productos**. El envío (Uber/Yango) lo paga el cliente directo al repartidor, por eso NO existe columna de envío.
11. **`detalle_ordenes`** *(Conecta a `ordenes` con `productos`)*  
    - **¿Para qué existe?** Igual que en el POS: guarda la lista exacta de productos, cantidades y el precio/costo congelado en el momento en que se confirmó el pedido.

---

## Resumen en 10 segundos (Por si te trabas en el examen)

> *"Mi base de datos tiene 11 tablas divididas en 4 partes:*
> 1. *`usuarios` y `direcciones` para saber quién entra y a dónde enviar.*
> 2. *`categorias` y `productos` como único inventario centralizado.*
> 3. *`cajas`, `ventas_pos` y `detalle_ventas_pos` para cobrar en mostrador y cuadrar el efectivo.*
> 4. *`carritos`, `detalle_carritos`, `ordenes` y `detalle_ordenes` para las compras web, ventas de redes sociales y sus estados de entrega."*
