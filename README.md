# Propuesta — Opción C
Nombre del estudiante: Viviana Vargas Villalobos 
Nombre del proyecto: Empresa Avícola Bonilla 
## 1. ¿Qué es?
Empresa Avícola Bonilla ofrece soluciones y productos especializados para el cuidado y manejo de aves, dirigidos principalmente a productores avícolas. Nuestro objetivo es contribuir al bienestar animal y mejorar la productividad de las granjas mediante equipos y herramientas de calidad. Contamos con una variedad de productos que incluyen jaulas, sistemas de alimentación y otros equipos que facilitan el manejo y la nutrición de las aves.
## 2. Vistas (mínimo 4)
- Vista 1: muestra como crear un cliente, renombrarlo, eliminarlo, pantalla de inicio, catalogo y administracion, asi como las categorias y ofertas.
- Vista 2: La coleccion se muestra por filtros mostrando precios.
- Vista 3: Muestra un producto y sus caracteristicas y se puede agregar al carrito o volver al catalogo. 
- Vista 4: Se muestra el carrito subtotal aplicando descuentos, asi como un historial de pedidos.
## 3. Entidad con CRUD completo
¿Qué crea, edita y elimina el usuario?
1. Crear un producto
El administrador completa un formulario con el nombre, precio, descripción, categoría, imagen y cantidad disponible. Al guardar, el producto aparece en el catálogo.
2. Leer o consultar productos
El administrador puede ver todos los productos registrados, sus precios, imágenes, categorías y disponibilidad.
3. Actualizar un producto
Si cambia el precio de EggSmart, por ejemplo, el administrador selecciona el producto, modifica el precio y guarda los cambios.
4. Eliminar un producto
Si un equipo ya no se vende, el administrador puede eliminarlo del catálogo, previa confirmación.
## 4. Lógica central
Administrar los productos de la tienda virtual y permitir que los clientes puedan consultarlos y conocer sus características.
La idea es que el sistema trabaje alrededor de un catálogo de productos que se pueda consultar y modificar desde el módulo de administración.
## 5. Datos externos
productos.json: Nombre, precio, descripción, categoría e imagen de los equipos, este Cargar el catálogo de productos.
Imágenes JPG: Fotografías de jaulas, bebederos, sistemas de alimentación y recolección de huevos. Mostrar los productos.
## 6. Qué se guarda en localStorage
localStorage: Productos agregados, modificados o eliminados.Conservar cambios en el navegador. 
## 7. Formulario con validación
el formulario con validación permitiría al administrador agregar o modificar productos, evitando que se guarde información incompleta o incorrecta.