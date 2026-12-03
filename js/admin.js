"use strict";

let modoCliente = "nuevo";  

function validarNombreCliente(nombre, idActual) {
  const limpio = nombre.trim();
  if (limpio === "") return "El nombre es obligatorio.";
  if (limpio.length < 3 || limpio.length > 30) return "El nombre debe tener entre 3 y 30 caracteres.";
  const repetido = estado.clientes.some(
    (c) => c.id !== idActual && c.nombre.toLowerCase() === limpio.toLowerCase()
  );
  return repetido ? "Ya existe un cliente con ese nombre." : "";
}

function mostrarErrorCliente(mensaje) {
  $("#cliente-error").textContent = mensaje;
  $("#cliente-nombre").setAttribute("aria-invalid", mensaje ? "true" : "false");
}

function clienteActual() {
  return estado.clientes.find((c) => c.id === estado.clienteActivo);
}

function abrirDialogoCliente(modo) {
  if (modo === "renombrar" && !clienteActual()) {
    mostrarMensaje("Elegí un cliente para poder renombrarlo.", true);
    return;
  }
  modoCliente = modo;
  $("#dialogo-titulo").textContent = modo === "nuevo" ? "Nuevo cliente" : "Renombrar cliente";
  $("#cliente-nombre").value = modo === "renombrar" ? clienteActual().nombre : "";
  mostrarErrorCliente("");
  $("#dialogo-cliente").showModal();
  $("#cliente-nombre").focus();
}

function guardarCliente(e) {
  e.preventDefault();
  const nombre = $("#cliente-nombre").value;
  const idActual = modoCliente === "renombrar" ? estado.clienteActivo : null;
  const error = validarNombreCliente(nombre, idActual);
  mostrarErrorCliente(error);
  if (error) return;

  const limpio = nombre.trim();
  if (modoCliente === "nuevo") {
    const cliente = { id: "c" + Date.now(), nombre: limpio };
    estado.clientes.push(cliente);
    estado.clienteActivo = cliente.id;      // el cliente nuevo queda activo
  } else {
    clienteActual().nombre = limpio;
  }
  guardar(CLAVES.clientes, estado.clientes);
  guardar(CLAVES.clienteActivo, estado.clienteActivo);

  $("#dialogo-cliente").close();
  renderClientes();
  actualizarContador();
  enrutar();
  mostrarMensaje(modoCliente === "nuevo" ? "Cliente creado." : "Cliente renombrado.");
}

function eliminarCliente() {
  const cliente = clienteActual();
  if (!cliente) {
    mostrarMensaje("Elegí un cliente para poder eliminarlo.", true);
    return;
  }
  const seguro = confirm(
    `¿Eliminar a "${cliente.nombre}"? Se borrarán también su carrito y su historial de pedidos.`
  );
  if (!seguro) return;

  estado.clientes = estado.clientes.filter((c) => c.id !== cliente.id);
  delete estado.carritos[cliente.id];
  delete estado.pedidos[cliente.id];
  estado.clienteActivo = null;
  guardar(CLAVES.clientes, estado.clientes);
  guardar(CLAVES.clienteActivo, null);
  guardar(CLAVES.carritos, estado.carritos);
  guardar(CLAVES.pedidos, estado.pedidos);

  renderClientes();
  actualizarContador();
  enrutar();
  mostrarMensaje("Cliente eliminado.");
}

const numero = (valor) => (valor.trim() === "" ? NaN : Number(valor));

const validadores = {
  nombre: (d) => (d.nombre.trim() === "" ? "El nombre es obligatorio." : ""),
  precio: (d) => (numero(d.precio) > 0 ? "" : "El precio debe ser mayor que 0."),
  precioOferta: (d) => {
    if (d.precioOferta.trim() === "") return "";          // vacío = sin oferta
    const oferta = numero(d.precioOferta);
    if (!(oferta > 0)) return "La oferta debe ser mayor que 0.";
    if (!(oferta < numero(d.precio))) return "La oferta debe ser menor que el precio.";
    return "";
  },
  stock: (d) => {
    const s = numero(d.stock);
    return Number.isInteger(s) && s >= 0 ? "" : "El stock debe ser un entero mayor o igual a 0.";
  },
  coleccion: (d) => (obtenerColecciones().includes(d.coleccion) ? "" : "Elegí una colección de la lista."),
  imagen: (d) => (d.imagen.trim() === "" ? "La ruta de la imagen es obligatoria." : "")
};

function validar(datos, campos) {
  const errores = {};
  campos.forEach((campo) => {
    const mensaje = validadores[campo](datos);
    if (mensaje) errores[campo] = mensaje;
  });
  return errores;
}

function pintarErroresFormulario(errores) {
  const form = $("#form-producto");
  form.querySelectorAll("[data-error-for]").forEach((span) => {
    const campo = span.dataset.errorFor;
    span.textContent = errores[campo] || "";
    form.elements[campo].setAttribute("aria-invalid", errores[campo] ? "true" : "false");
  });
}

function esAgregado(id) {
  return estado.admin.agregados.some((p) => p.id === id);
}

function renderAdmin() {
  const select = $("#p-coleccion");
  const elegida = select.value;
  select.innerHTML = `<option value="">Selecciona una colección</option>` +
    obtenerColecciones().map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
  select.value = elegida;

  $("#admin-tbody").innerHTML = obtenerProductos().map((p) => `
    <tr data-id="${p.id}">
      <td>${esc(p.nombre)}<span class="error" data-error-fila></span></td>
      <td>${esc(p.coleccion)}</td>
      <td><input type="number" min="0.01" step="0.01" data-campo="precio" value="${p.precio}"
                 aria-label="Precio de ${esc(p.nombre)}"></td>
      <td><input type="number" min="0.01" step="0.01" data-campo="precioOferta" value="${p.precioOferta ?? ""}"
                 aria-label="Precio de oferta de ${esc(p.nombre)}"></td>
      <td><input type="number" min="0" step="1" data-campo="stock" value="${p.stock}"
                 aria-label="Stock de ${esc(p.nombre)}"></td>
      <td>
        <div class="acciones-fila">
          <button type="button" class="btn btn-small" data-accion="guardar">Guardar</button>
          ${esAgregado(p.id)
            ? `<button type="button" class="btn btn-small" data-accion="eliminar">Eliminar</button>`
            : `<span class="coleccion-tag">Base</span>`}
        </div>
      </td>
    </tr>`).join("");
}

function agregarProducto(e) {
  e.preventDefault();
  const form = e.target;
  const datos = Object.fromEntries(new FormData(form));
  const errores = validar(datos, ["nombre", "precio", "precioOferta", "stock", "coleccion", "imagen"]);
  pintarErroresFormulario(errores);
  if (Object.keys(errores).length) return;

  const id = Math.max(0, estado.admin.ultimoId || 0, ...obtenerProductos().map((p) => p.id)) + 1;
  estado.admin.ultimoId = id;
  estado.admin.agregados.push({
    id,
    nombre: datos.nombre.trim(),
    precio: Number(datos.precio),
    precioOferta: datos.precioOferta.trim() === "" ? null : Number(datos.precioOferta),
    stock: Number(datos.stock),
    coleccion: datos.coleccion,
    imagen: datos.imagen.trim(),
    descripcion: datos.descripcion.trim()
  });
  guardar(CLAVES.admin, estado.admin);

  form.reset();
  pintarErroresFormulario({});
  renderAdmin();
  mostrarMensaje("Producto agregado.");
}

function guardarEdicion(fila, id) {
  const campos = fila.querySelectorAll("[data-campo]");
  const datos = {};
  campos.forEach((input) => { datos[input.dataset.campo] = input.value; });

  const errores = validar(datos, ["precio", "precioOferta", "stock"]);
  campos.forEach((input) => {
    input.setAttribute("aria-invalid", errores[input.dataset.campo] ? "true" : "false");
  });
  fila.querySelector("[data-error-fila]").textContent = Object.values(errores).join(" ");
  if (Object.keys(errores).length) return;

  estado.admin.ediciones[id] = {
    ...(estado.admin.ediciones[id] || {}),
    precio: Number(datos.precio),
    precioOferta: datos.precioOferta.trim() === "" ? null : Number(datos.precioOferta),
    stock: Number(datos.stock)
  };
  guardar(CLAVES.admin, estado.admin);
  renderAdmin();
  mostrarMensaje("Producto actualizado.");
}

function eliminarProducto(id) {
  if (!esAgregado(id)) return;                
  if (!confirm("¿Eliminar este producto? Se quitará también de los carritos.")) return;

  estado.admin.agregados = estado.admin.agregados.filter((p) => p.id !== id);
  delete estado.admin.ediciones[id];
  Object.keys(estado.carritos).forEach((clienteId) => {
    estado.carritos[clienteId] = estado.carritos[clienteId].filter((linea) => linea.id !== id);
  });
  guardar(CLAVES.admin, estado.admin);
  guardar(CLAVES.carritos, estado.carritos);

  actualizarContador();
  renderAdmin();
  mostrarMensaje("Producto eliminado.");
}

renderizadores.admin = renderAdmin;

$("#cliente-nuevo").addEventListener("click", () => abrirDialogoCliente("nuevo"));
$("#cliente-renombrar").addEventListener("click", () => abrirDialogoCliente("renombrar"));
$("#cliente-eliminar").addEventListener("click", eliminarCliente);
$("#inicio-nuevo").addEventListener("click", () => abrirDialogoCliente("nuevo"));
$("#inicio-renombrar").addEventListener("click", () => abrirDialogoCliente("renombrar"));
$("#inicio-eliminar").addEventListener("click", eliminarCliente);
$("#cliente-cancelar").addEventListener("click", () => $("#dialogo-cliente").close());
$("#form-cliente").addEventListener("submit", guardarCliente);

$("#form-producto").addEventListener("submit", agregarProducto);
$("#admin-tbody").addEventListener("click", (e) => {
  const boton = e.target.closest("[data-accion]");
  if (!boton) return;
  const fila = boton.closest("tr");
  const id = Number(fila.dataset.id);
  if (boton.dataset.accion === "guardar") guardarEdicion(fila, id);
  else eliminarProducto(id);
});