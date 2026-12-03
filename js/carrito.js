"use strict";

const CLAVE_ULTIMO_PEDIDO = "aviar:ultimoPedido";

function guardarCarritos() {
  guardar(CLAVES.carritos, estado.carritos);
}

function requiereCliente(accion) {
  if (estado.clienteActivo) return true;
  mostrarMensaje(`Elegí o creá un cliente para ${accion}.`, true);
  return false;
}

function cantidadEnCarrito(id) {
  const linea = carritoActivo().find((l) => l.id === id);
  return linea ? linea.cantidad : 0;
}

// Nunca deja pasar de las unidades disponibles
function agregarAlCarrito(id, cantidad) {
  if (!requiereCliente("agregar productos al carrito")) return;
  const producto = buscarProducto(id);
  if (!producto || producto.stock === 0) {
    mostrarMensaje("Este producto está agotado.", true);
    return;
  }
  if (!Number.isInteger(cantidad) || cantidad < 1) {
    mostrarMensaje("La cantidad debe ser un número entero mayor que 0.", true);
    return;
  }
  const enCarrito = cantidadEnCarrito(id);
  const disponibles = producto.stock - enCarrito;
  if (cantidad > disponibles) {
    mostrarMensaje(
      disponibles > 0
        ? `Solo podés agregar ${disponibles} unidad(es) más: el stock es ${producto.stock}.`
        : `Ya tenés en el carrito todo el stock disponible (${producto.stock}).`,
      true
    );
    return;
  }
  if (!estado.carritos[estado.clienteActivo]) estado.carritos[estado.clienteActivo] = [];
  const linea = estado.carritos[estado.clienteActivo].find((l) => l.id === id);
  if (linea) linea.cantidad += cantidad;
  else estado.carritos[estado.clienteActivo].push({ id, cantidad });

  guardarCarritos();
  actualizarContador();
  mostrarMensaje(`"${producto.nombre}" se agregó al carrito.`);
}

function ajustarCarritoAlStock() {
  const avisos = [];
  const ajustado = [];
  carritoActivo().forEach((linea) => {
    const p = buscarProducto(linea.id);
    if (!p || p.stock === 0) {
      avisos.push(`"${p ? p.nombre : "Un producto"}" ya no está disponible y se quitó del carrito.`);
    } else if (linea.cantidad > p.stock) {
      avisos.push(`La cantidad de "${p.nombre}" se ajustó a ${p.stock} por el stock disponible.`);
      ajustado.push({ id: linea.id, cantidad: p.stock });
    } else {
      ajustado.push(linea);
    }
  });
  if (avisos.length) {
    estado.carritos[estado.clienteActivo] = ajustado;
    guardarCarritos();
    actualizarContador();
  }
  return avisos;
}

function detalleCarrito() {
  return carritoActivo().map((linea) => {
    const p = buscarProducto(linea.id);
    return {
      producto: p,
      cantidad: linea.cantidad,
      unitario: precioFinal(p),
      subtotal: precioFinal(p) * linea.cantidad,
      ahorro: enOferta(p) ? (p.precio - p.precioOferta) * linea.cantidad : 0
    };
  });
}

function calcularTotales(lineas) {
  const total = lineas.reduce((suma, l) => suma + l.subtotal, 0);
  const ahorro = lineas.reduce((suma, l) => suma + l.ahorro, 0);
  return { subtotal: total + ahorro, ahorro, total };   // subtotal = a precio normal
}

function listaHTML(titulo, items) {
  if (!Array.isArray(items) || !items.length) return "";
  return `<h4>${titulo}</h4><ul class="lista-detalle">${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
}

function renderDetalle(parametro) {
  const p = buscarProducto(parametro);
  if (!p) {
    mostrarMensaje("Ese producto no existe.", true);
    location.hash = "#catalogo";
    return;
  }
  const agotado = p.stock === 0;
  $("#detalle-producto").innerHTML = `
    <img src="${esc(p.imagen)}" alt="${esc(p.nombre)}">
    <div class="detalle-info">
      <span class="coleccion-tag">Colección: ${esc(p.coleccion)}</span>
      <h3>${esc(p.nombre)}</h3>
      <p class="precios">${precioHTML(p, true)}</p>
      <p>${esc(p.descripcion)}</p>
      ${listaHTML("Características", p.caracteristicas)}
      ${listaHTML("Medidas y dimensiones", p.medidas)}
      <p><strong>Unidades disponibles:</strong> ${p.stock}</p>
      ${agotado ? `<span class="agotado">Agotado</span>` : ""}
      <div class="cantidad">
        <label for="cantidad-detalle">Cantidad</label>
        <input id="cantidad-detalle" type="number" min="1" max="${p.stock}" step="1" value="1" ${agotado ? "disabled" : ""}>
      </div>
      <div class="acciones-fila">
        <button type="button" class="btn btn-primary" data-accion="agregar" data-id="${p.id}" ${agotado ? "disabled" : ""}>Agregar al carrito</button>
        <a class="btn" href="#catalogo">Volver al catálogo</a>
      </div>
    </div>`;

  const relacionados = obtenerProductos()
    .filter((x) => x.coleccion === p.coleccion && x.id !== p.id)
    .slice(0, 4);
  pintarGrid("#relacionados", relacionados, "No hay más productos en esta colección.");
}

function renderCarrito() {
  $("#confirmacion").hidden = true;
  const avisos = ajustarCarritoAlStock();
  if (avisos.length) mostrarMensaje(avisos.join(" "), true);

  const lineas = detalleCarrito();
  $("#carrito-lista").innerHTML = lineas.length
    ? lineas.map((l) => `
        <div class="linea-carrito">
          <div class="linea-info">
            <strong>${esc(l.producto.nombre)}</strong><br>
            ${precioHTML(l.producto)} por unidad
          </div>
          <div class="controles">
            <button type="button" class="btn btn-small" data-accion="menos" data-id="${l.producto.id}" aria-label="Bajar cantidad de ${esc(l.producto.nombre)}">−</button>
            <span>${l.cantidad}</span>
            <button type="button" class="btn btn-small" data-accion="mas" data-id="${l.producto.id}" aria-label="Subir cantidad de ${esc(l.producto.nombre)}">+</button>
          </div>
          <div class="linea-total">
            <strong>${dinero(l.subtotal)}</strong>
            <button type="button" class="btn btn-small" data-accion="quitar" data-id="${l.producto.id}">Eliminar</button>
          </div>
        </div>`).join("")
    : `<p>Tu carrito está vacío. <a href="#catalogo">Ver el catálogo</a></p>`;

  const t = calcularTotales(lineas);
  $("#carrito-resumen").innerHTML = `
    <p><span>Subtotal</span><span>${dinero(t.subtotal)}</span></p>
    <p><span>Ahorro por ofertas</span><span>− ${dinero(t.ahorro)}</span></p>
    <p class="total"><span>Total</span><span>${dinero(t.total)}</span></p>
    <button type="button" class="btn btn-primary" data-accion="pagar">Pagar</button>`;

  renderHistorial();
}

function cambiarCantidad(id, cambio) {
  const linea = carritoActivo().find((l) => l.id === id);
  const producto = buscarProducto(id);
  if (!linea || !producto) return;
  const nueva = linea.cantidad + cambio;
  if (nueva > producto.stock) {
    mostrarMensaje(`No hay más unidades: el stock de "${producto.nombre}" es ${producto.stock}.`, true);
    return;
  }
  if (nueva < 1) return;                      
  guardarCarritos();
  actualizarContador();
  renderCarrito();
}

function quitarDelCarrito(id) {
  estado.carritos[estado.clienteActivo] = carritoActivo().filter((l) => l.id !== id);
  guardarCarritos();
  actualizarContador();
  renderCarrito();
}

function pagar() {
  if (!requiereCliente("pagar")) return;
  if (!carritoActivo().length) {
    mostrarMensaje("Tu carrito está vacío: agregá productos antes de pagar.", true);
    return;
  }
  const avisos = ajustarCarritoAlStock();
  if (avisos.length) {                       
    renderCarrito();
    mostrarMensaje("El stock cambió, revisá tu carrito antes de pagar. " + avisos.join(" "), true);
    return;
  }

  const lineas = detalleCarrito();
  const totales = calcularTotales(lineas);
  const consecutivo = leer(CLAVE_ULTIMO_PEDIDO, 0) + 1;
  const pedido = {
    numero: "P-" + String(consecutivo).padStart(4, "0"),
    fecha: new Date().toISOString(),
    lineas: lineas.map((l) => ({
      id: l.producto.id, nombre: l.producto.nombre, cantidad: l.cantidad,
      unitario: l.unitario, subtotal: l.subtotal
    })),
    ...totales
  };

  lineas.forEach((l) => {
    const id = l.producto.id;
    estado.admin.ediciones[id] = { ...(estado.admin.ediciones[id] || {}), stock: l.producto.stock - l.cantidad };
  });

  if (!estado.pedidos[estado.clienteActivo]) estado.pedidos[estado.clienteActivo] = [];
  estado.pedidos[estado.clienteActivo].push(pedido);
  estado.carritos[estado.clienteActivo] = [];

  guardar(CLAVE_ULTIMO_PEDIDO, consecutivo);
  guardar(CLAVES.admin, estado.admin);
  guardar(CLAVES.pedidos, estado.pedidos);
  guardarCarritos();
  actualizarContador();

  renderCarrito();
  const caja = $("#confirmacion");
  caja.innerHTML = `
    <h3>¡Pedido confirmado!</h3>
    <p>Número de pedido: <strong>${pedido.numero}</strong></p>
    <p>Total pagado: <strong>${dinero(pedido.total)}</strong></p>`;
  caja.hidden = false;
}

function renderHistorial() {
  const pedidos = [...(estado.pedidos[estado.clienteActivo] || [])].reverse();
  $("#historial").innerHTML = pedidos.length
    ? pedidos.map((p) => `
        <article class="pedido">
          <h3>${esc(p.numero)} · ${new Date(p.fecha).toLocaleString("es-CR")}</h3>
          <ul>${p.lineas.map((l) => `<li>${l.cantidad} × ${esc(l.nombre)} — ${dinero(l.subtotal)}</li>`).join("")}</ul>
          <p><strong>Total: ${dinero(p.total)}</strong></p>
        </article>`).join("")
    : `<p>Este cliente todavía no tiene pedidos.</p>`;
}

renderizadores.detalle = renderDetalle;
renderizadores.carrito = renderCarrito;

$("#detalle-producto").addEventListener("click", (e) => {
  const boton = e.target.closest('[data-accion="agregar"]');
  if (!boton) return;
  agregarAlCarrito(Number(boton.dataset.id), Number($("#cantidad-detalle").value));
});

$("#vista-carrito").addEventListener("click", (e) => {
  const boton = e.target.closest("[data-accion]");
  if (!boton) return;
  const id = Number(boton.dataset.id);
  switch (boton.dataset.accion) {
    case "mas": cambiarCantidad(id, 1); break;
    case "menos": cambiarCantidad(id, -1); break;
    case "quitar": quitarDelCarrito(id); break;
    case "pagar": pagar(); break;
  }
});