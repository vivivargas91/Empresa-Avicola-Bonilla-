"use strict";

const CLAVES = {
  clientes: "aviar:clientes",
  clienteActivo: "aviar:clienteActivo",
  carritos: "aviar:carritos",   
  pedidos: "aviar:pedidos",     
  admin: "aviar:admin"          
};

const estado = {
  base: [],  
  clientes: [],    
  clienteActivo: null,          
  carritos: {},
  pedidos: {},
  admin: { agregados: [], ediciones: {} },
  filtros: { coleccion: "", oferta: false, stock: false }
};

function leer(clave, porDefecto) {
  try {
    const texto = localStorage.getItem(clave);
    return texto === null ? porDefecto : JSON.parse(texto);
  } catch (e) {
    return porDefecto;     
  }
}

function guardar(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch (e) {
    mostrarMensaje("No se pudo guardar en este navegador.", true);
  }
}

function cargarEstadoGuardado() {
  estado.clientes = leer(CLAVES.clientes, []);
  estado.clienteActivo = leer(CLAVES.clienteActivo, null);
  estado.carritos = leer(CLAVES.carritos, {});
  estado.pedidos = leer(CLAVES.pedidos, {});
  estado.admin = leer(CLAVES.admin, { agregados: [], ediciones: {} });
  if (!estado.clientes.some((c) => c.id === estado.clienteActivo)) {
    estado.clienteActivo = null;
  }
}

const $ = (selector) => document.querySelector(selector);

const formatoDolares = (n) => new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD",
  minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2
}).format(n);
const dinero = formatoDolares;

function esc(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

let temporizadorMensaje;
function mostrarMensaje(texto, esError = false) {
  const caja = $("#mensaje");
  caja.textContent = texto;
  caja.classList.toggle("aviso-error", esError);
  caja.hidden = false;
  clearTimeout(temporizadorMensaje);
  temporizadorMensaje = setTimeout(() => { caja.hidden = true; }, 5000);
}

async function cargarProductosBase() {
  $("#estado-carga").hidden = false;
  $("#estado-error").hidden = true;
  try {
    const respuesta = await fetch("data/productos.json");
    if (!respuesta.ok) {
      throw new Error("El servidor respondió " + respuesta.status);
    }
    estado.base = await respuesta.json();
  } catch (e) {
    estado.base = [];
    const error = $("#estado-error");
    error.textContent = "No se pudo cargar el catálogo (" + e.message +
      "). Abrí el proyecto con un servidor local, como Live Server, y recargá la página.";
    error.hidden = false;
  } finally {
    $("#estado-carga").hidden = true;
  }
}

function obtenerProductos() {
  const { agregados, ediciones } = estado.admin;
  return [...estado.base, ...agregados].map((p) => ({ ...p, ...(ediciones[p.id] || {}) }));
}

const buscarProducto = (id) => obtenerProductos().find((p) => p.id === Number(id));
const enOferta = (p) => p.precioOferta !== null && p.precioOferta < p.precio;
const precioFinal = (p) => (enOferta(p) ? p.precioOferta : p.precio);
const obtenerColecciones = () => [...new Set(obtenerProductos().map((p) => p.coleccion))];


function precioHTML(p, conNota = false) {
  const nota = conNota && p.notaPrecio ? `<span class="nota-precio">${esc(p.notaPrecio)}</span>` : "";
  if (enOferta(p)) {
    const descuento = Math.round((1 - p.precioOferta / p.precio) * 100);
    return `<span class="precio-tachado">${dinero(p.precio)}</span>` +
           `<span class="precio-oferta">${dinero(p.precioOferta)}</span>` +
           `<span class="descuento">${descuento}% de descuento</span>` + nota;
  }
  return `<span class="precio">${dinero(p.precio)}</span>` + nota;
}

function tarjetaHTML(p) {
  const etiqueta = p.stock === 0
    ? `<span class="etiqueta etiqueta-agotado">Agotado</span>`
    : enOferta(p) ? `<span class="etiqueta">Oferta</span>` : "";
  return `
    <article class="card">
      <a class="card-media" href="#detalle/${p.id}" tabindex="-1" aria-hidden="true">
        ${etiqueta}
        <img src="${esc(p.imagen)}" alt="${esc(p.nombre)}" loading="lazy">
      </a>
      <div class="card-body">
        <h3><a href="#detalle/${p.id}">${esc(p.nombre)}</a></h3>
        <p class="precios">${precioHTML(p, true)}</p>
      </div>
    </article>`;
}

function pintarGrid(selector, productos, vacio) {
  $(selector).innerHTML = productos.length
    ? productos.map(tarjetaHTML).join("")
    : `<p>${vacio}</p>`;
}

function renderInicio() {
  const productos = obtenerProductos();

  $("#colecciones").innerHTML = obtenerColecciones().map((c) => {
    const items = productos.filter((p) => p.coleccion === c);
    return `
      <button type="button" class="coleccion-card" data-coleccion="${esc(c)}">
        <img src="${esc(items[0].imagen)}" alt="" loading="lazy">
        <span class="coleccion-info">
          <strong>${esc(c)}</strong>
          <span>${items.length} producto${items.length === 1 ? "" : "s"}</span>
        </span>
      </button>`;
  }).join("");

  const disponibles = productos.filter((p) => p.stock > 0);
  pintarGrid("#ofertas", disponibles.filter(enOferta).slice(0, 4), "Por ahora no hay ofertas.");
  pintarGrid("#destacados", disponibles.filter((p) => !enOferta(p)).slice(0, 4), "Todavía no hay productos disponibles.");

  renderCuentaInicio();
}

function renderCuentaInicio() {
  const cliente = estado.clientes.find((c) => c.id === estado.clienteActivo);
  $("#inicio-cliente-estado").textContent = cliente
    ? `Cliente activo: ${cliente.nombre}. Su carrito y sus pedidos son independientes de los demás clientes.`
    : estado.clientes.length
      ? "Elegí un cliente para empezar a comprar."
      : "Todavía no hay clientes. Creá uno para empezar a comprar.";
  $("#inicio-clientes").innerHTML = estado.clientes.map((c) =>
    `<button type="button" class="chip" data-cliente="${esc(c.id)}" aria-pressed="${c.id === estado.clienteActivo}">${esc(c.nombre)}</button>`
  ).join("");
  $("#inicio-renombrar").disabled = !cliente;
  $("#inicio-eliminar").disabled = !cliente;
}

function renderCatalogo() {
  const select = $("#filtro-coleccion");
  const opciones = ["", ...obtenerColecciones()];
  select.innerHTML = opciones
    .map((c) => `<option value="${esc(c)}">${c === "" ? "Todas las colecciones" : esc(c)}</option>`)
    .join("");
  select.value = opciones.includes(estado.filtros.coleccion) ? estado.filtros.coleccion : "";
  $("#filtro-oferta").checked = estado.filtros.oferta;
  $("#filtro-stock").checked = estado.filtros.stock;

  const { coleccion, oferta, stock } = estado.filtros;
  const resultado = obtenerProductos().filter((p) =>
    (!coleccion || p.coleccion === coleccion) &&
    (!oferta || enOferta(p)) &&
    (!stock || p.stock > 0)
  );
  pintarGrid("#catalogo-grid", resultado, "Ningún producto cumple esos filtros.");
}

function renderClientes() {
  const select = $("#cliente-select");
  select.innerHTML = `<option value="">Selecciona un cliente</option>` +
    estado.clientes.map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join("");
  select.value = estado.clienteActivo || "";
}

function seleccionarCliente(id) {
  estado.clienteActivo = id || null;
  guardar(CLAVES.clienteActivo, estado.clienteActivo);
  renderClientes();
  actualizarContador();
  enrutar();
}

function carritoActivo() {
  return estado.carritos[estado.clienteActivo] || [];
}

function actualizarContador() {
  const unidades = carritoActivo().reduce((suma, linea) => suma + linea.cantidad, 0);
  $("#carrito-contador").textContent = unidades;
}

const VISTAS = ["inicio", "catalogo", "detalle", "carrito", "admin"];


const renderizadores = {
  inicio: renderInicio,
  catalogo: renderCatalogo
};

function enrutar() {
  const [nombre, parametro] = location.hash.slice(1).split("/");
  let vista = VISTAS.includes(nombre) ? nombre : "inicio";

  if (vista === "carrito" && !estado.clienteActivo) {
    mostrarMensaje("Elegí o creá un cliente para ver el carrito.", true);
    vista = "inicio";
    history.replaceState(null, "", "#inicio");   // la URL también refleja la vista real
  }

  VISTAS.forEach((v) => { $("#vista-" + v).hidden = v !== vista; });
  document.querySelectorAll("[data-vista]").forEach((enlace) => {
    if (enlace.closest(".main-nav")) {
      enlace.toggleAttribute("aria-current", enlace.dataset.vista === vista);
      if (enlace.dataset.vista === vista) enlace.setAttribute("aria-current", "page");
    }
  });

  if (renderizadores[vista]) renderizadores[vista](parametro);
  window.scrollTo(0, 0);
}

function registrarEventos() {
  window.addEventListener("hashchange", enrutar);

  $("#colecciones").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-coleccion]");
    if (!boton) return;
    estado.filtros = { coleccion: boton.dataset.coleccion, oferta: false, stock: false };
    if (location.hash === "#catalogo") enrutar();
    else location.hash = "#catalogo";
  });

  $("#vista-inicio").addEventListener("click", (e) => {
    const enlace = e.target.closest("[data-filtro]");
    if (!enlace) return;
    estado.filtros = { coleccion: "", oferta: enlace.dataset.filtro === "oferta", stock: false };
  });

  $("#filtros").addEventListener("change", () => {
    estado.filtros = {
      coleccion: $("#filtro-coleccion").value,
      oferta: $("#filtro-oferta").checked,
      stock: $("#filtro-stock").checked
    };
    renderCatalogo();
  });
  $("#filtros").addEventListener("submit", (e) => e.preventDefault());

  $("#cliente-select").addEventListener("change", (e) => seleccionarCliente(e.target.value));

  $("#inicio-clientes").addEventListener("click", (e) => {
    const boton = e.target.closest("[data-cliente]");
    if (boton) seleccionarCliente(boton.dataset.cliente);
  });
}

async function iniciar() {
  cargarEstadoGuardado();
  registrarEventos();
  renderClientes();
  actualizarContador();
  await cargarProductosBase();
  enrutar();
}

document.addEventListener("DOMContentLoaded", iniciar);