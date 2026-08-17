const $ = (selector) => document.querySelector(selector);

let alabanzas = [];
let idEditando = null;

function token() {
  return localStorage.getItem(
    "coro_admin_token"
  );
}

function escapar(texto = "") {
  return String(texto).replace(
    /[&<>"']/g,
    (caracter) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      })[caracter]
  );
}

function mostrarAdmin() {
  $("#vista-login")
    .classList
    .add("oculto");

  $("#vista-admin")
    .classList
    .remove("oculto");

  cargarAlabanzas();
  cargarRecomendaciones();
}

function cerrarSesion() {
  localStorage.removeItem(
    "coro_admin_token"
  );

  window.location.reload();
}

$("#cerrar-sesion")
  .addEventListener(
    "click",
    cerrarSesion
  );

$("#form-login")
  .addEventListener(
    "submit",
    async (evento) => {

      evento.preventDefault();

      const mensaje =
        $("#login-mensaje");

      mensaje.textContent =
        "Ingresando...";

      const respuesta = await fetch(
        "/api/login",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json"
          },
          body: JSON.stringify({
            usuario:
              $("#login-usuario").value,
            password:
              $("#login-password").value
          })
        }
      );

      const datos =
        await respuesta.json();

      if (!respuesta.ok) {
        mensaje.textContent =
          datos.error ||
          "No se pudo iniciar sesión.";

        return;
      }

      localStorage.setItem(
        "coro_admin_token",
        datos.token
      );

      mostrarAdmin();
    }
  );

async function peticionAdmin(
  url,
  opciones = {}
) {

  const respuesta = await fetch(
    url,
    {
      ...opciones,
      headers: {
        "Content-Type":
          "application/json",
        Authorization:
          `Bearer ${token()}`,
        ...(opciones.headers || {})
      }
    }
  );

  if (respuesta.status === 401) {
    cerrarSesion();

    throw new Error(
      "La sesión terminó."
    );
  }

  const datos =
    await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(
      datos.error ||
      "Ocurrió un error."
    );
  }

  return datos;
}

async function cargarAlabanzas() {
  const respuesta =
    await fetch("/api/alabanzas");

  alabanzas =
    await respuesta.json();

  mostrarListaAdmin();
}

function mostrarListaAdmin() {
  const buscar =
    $("#buscar-admin")
      .value
      .toLowerCase()
      .trim();

  const filtradas =
    alabanzas.filter(
      (alabanza) =>
        alabanza.nombre
          .toLowerCase()
          .includes(buscar) ||
        (alabanza.artista || "")
          .toLowerCase()
          .includes(buscar)
    );

  $("#lista-admin").innerHTML =
    filtradas.length
      ? filtradas
          .map(
            (alabanza) => `
              <article class="item-admin">

                <div>

                  <h3>
                    ${escapar(alabanza.nombre)}
                  </h3>

                  <div class="meta">

                    ${escapar(alabanza.categoria)}

                    ·

                    ${escapar(
                      alabanza.tono ||
                      "Sin tono"
                    )}

                  </div>

                </div>

                <div class="acciones-item">

                  <button
                    class="boton boton-secundario"
                    onclick="editarAlabanza('${alabanza._id}')"
                  >
                    Editar
                  </button>

                  <button
                    class="boton boton-peligro"
                    onclick="eliminarAlabanza('${alabanza._id}')"
                  >
                    Eliminar
                  </button>

                </div>

              </article>
            `
          )
          .join("")
      : `
          <div class="estado-vacio">
            No hay alabanzas.
          </div>
        `;
}

$("#buscar-admin")
  .addEventListener(
    "input",
    mostrarListaAdmin
  );

function cambiarPanel(nombre) {
  document
    .querySelectorAll(".tab-admin")
    .forEach(
      (tab) => {

        tab.classList.toggle(
          "activo",
          tab.dataset.tab === nombre
        );
      }
    );

  document
    .querySelectorAll(".panel-admin")
    .forEach(
      (panel) =>
        panel.classList.add("oculto")
    );

  $(`#panel-${nombre}`)
    .classList
    .remove("oculto");
}

document
  .querySelectorAll(".tab-admin")
  .forEach(
    (tab) => {

      tab.addEventListener(
        "click",
        () =>
          cambiarPanel(
            tab.dataset.tab
          )
      );
    }
  );

$("#boton-nueva")
  .addEventListener(
    "click",
    () => {

      limpiarFormulario();
      cambiarPanel("agregar");
    }
  );

$("#cancelar-edicion")
  .addEventListener(
    "click",
    () => {

      limpiarFormulario();
      cambiarPanel("alabanzas");
    }
  );

function limpiarFormulario() {
  idEditando = null;

  $("#form-alabanza")
    .reset();

  $("#contenedor-secciones")
    .innerHTML = "";

  agregarSeccion({
    tipo: "estrofa",
    titulo: "Estrofa 1",
    texto: ""
  });

  agregarSeccion({
    tipo: "estrofa",
    titulo: "Estrofa 2",
    texto: ""
  });

  agregarSeccion({
    tipo: "coro",
    titulo: "Coro",
    texto: ""
  });

  agregarSeccion({
    tipo: "estrofa",
    titulo: "Estrofa 3",
    texto: ""
  });

  $("#mensaje-formulario")
    .textContent = "";
}

function agregarSeccion(
  datos = {}
) {

  const contenedor =
    $("#contenedor-secciones");

  const numero =
    contenedor.children.length + 1;

  const bloque =
    document.createElement("div");

  bloque.className =
    "editor-seccion";

  bloque.innerHTML = `
    <div class="editor-seccion-cabecera">

      <strong>
        Sección ${numero}
      </strong>

      <button
        type="button"
        class="boton boton-peligro quitar-seccion"
      >
        Quitar
      </button>

    </div>

    <div class="rejilla-seccion">

      <label>

        Tipo

        <select class="seccion-tipo">

          <option
            value="estrofa"
            ${datos.tipo === "estrofa" ? "selected" : ""}
          >
            Estrofa
          </option>

          <option
            value="coro"
            ${datos.tipo === "coro" ? "selected" : ""}
          >
            Coro
          </option>

          <option
            value="puente"
            ${datos.tipo === "puente" ? "selected" : ""}
          >
            Puente
          </option>

          <option
            value="otro"
            ${datos.tipo === "otro" ? "selected" : ""}
          >
            Otro
          </option>

        </select>

      </label>

      <label>

        Título

        <input
          class="seccion-titulo"
          value="${escapar(datos.titulo || "")}"
          placeholder="Ej. Estrofa 1"
        >

      </label>

    </div>

    <label>

      Letra

      <textarea
        class="seccion-texto"
        rows="7"
        placeholder="Escribe esta parte de la alabanza..."
      >${escapar(datos.texto || "")}</textarea>

    </label>
  `;

  bloque
    .querySelector(".quitar-seccion")
    .addEventListener(
      "click",
      () => {

        bloque.remove();
        renumerarSecciones();
      }
    );

  contenedor.appendChild(bloque);
}

function renumerarSecciones() {
  [
    ...$("#contenedor-secciones")
      .children
  ].forEach(
    (elemento, indice) => {

      elemento
        .querySelector("strong")
        .textContent =
          `Sección ${indice + 1}`;
    }
  );
}

$("#agregar-seccion")
  .addEventListener(
    "click",
    () => agregarSeccion()
  );

$("#form-alabanza")
  .addEventListener(
    "submit",
    async (evento) => {

      evento.preventDefault();

      const secciones =
        [
          ...document.querySelectorAll(
            ".editor-seccion"
          )
        ]
          .map(
            (elemento) => ({
              tipo:
                elemento.querySelector(
                  ".seccion-tipo"
                ).value,

              titulo:
                elemento.querySelector(
                  ".seccion-titulo"
                ).value,

              texto:
                elemento.querySelector(
                  ".seccion-texto"
                ).value
            })
          )
          .filter(
            (seccion) =>
              seccion.texto.trim()
          );

      const datos = {
        nombre:
          $("#alabanza-nombre").value,

        categoria:
          $("#alabanza-categoria").value,

        tono:
          $("#alabanza-tono").value,

        artista:
          $("#alabanza-artista").value,

        enlaceReferencia:
          $("#alabanza-enlace").value.trim(),

        secciones
      };

      try {

        if (idEditando) {

          await peticionAdmin(
            `/api/admin/alabanzas/${idEditando}`,
            {
              method: "PUT",
              body: JSON.stringify(datos)
            }
          );

          $("#mensaje-formulario")
            .textContent =
              "✅ Alabanza actualizada.";

        } else {

          await peticionAdmin(
            "/api/admin/alabanzas",
            {
              method: "POST",
              body: JSON.stringify(datos)
            }
          );

          $("#mensaje-formulario")
            .textContent =
              "✅ Alabanza agregada.";
        }

        await cargarAlabanzas();

        setTimeout(
          () => {
            cambiarPanel("alabanzas");
            limpiarFormulario();
          },
          450
        );

      } catch (error) {

        $("#mensaje-formulario")
          .textContent =
            error.message;
      }
    }
  );

window.editarAlabanza =
  function (id) {

    const alabanza =
      alabanzas.find(
        (item) =>
          item._id === id
      );

    if (!alabanza) {
      return;
    }

    idEditando = id;

    $("#alabanza-nombre").value =
      alabanza.nombre;

    $("#alabanza-categoria").value =
      alabanza.categoria;

    $("#alabanza-tono").value =
      alabanza.tono || "";

    $("#alabanza-artista").value =
      alabanza.artista || "";

    $("#alabanza-enlace").value =
      alabanza.enlaceReferencia || "";

    $("#contenedor-secciones")
      .innerHTML = "";

    const secciones =
      alabanza.secciones?.length
        ? alabanza.secciones
        : [
            {
              tipo: "estrofa",
              titulo: "",
              texto: ""
            }
          ];

    secciones.forEach(
      agregarSeccion
    );

    cambiarPanel("agregar");
  };

window.eliminarAlabanza =
  async function (id) {

    const alabanza =
      alabanzas.find(
        (item) =>
          item._id === id
      );

    if (!alabanza) {
      return;
    }

    const confirmar =
      window.confirm(
        `¿Seguro que quieres eliminar "${alabanza.nombre}"?`
      );

    if (!confirmar) {
      return;
    }

    try {

      await peticionAdmin(
        `/api/admin/alabanzas/${id}`,
        {
          method: "DELETE"
        }
      );

      await cargarAlabanzas();

    } catch (error) {

      alert(error.message);
    }
  };

async function cargarRecomendaciones() {
  try {

    const recomendaciones =
      await peticionAdmin(
        "/api/admin/recomendaciones"
      );

    mostrarRecomendaciones(
      recomendaciones
    );

  } catch (error) {

    $("#lista-recomendaciones")
      .innerHTML = `
        <div class="estado-vacio">
          ${escapar(error.message)}
        </div>
      `;
  }
}

function mostrarRecomendaciones(
  recomendaciones
) {

  $("#lista-recomendaciones")
    .innerHTML =
      recomendaciones.length
        ? recomendaciones
            .map(
              (recomendacion) => `
                <article class="item-admin">

                  <div>

                    <h3>
                      ${escapar(recomendacion.nombre)}
                    </h3>

                    <div class="meta">

                      ${
                        recomendacion.artista
                          ? `${escapar(recomendacion.artista)} · `
                          : ""
                      }

                      Estado:
                      ${escapar(recomendacion.estado)}

                    </div>

                    ${
                      recomendacion.comentario
                        ? `
                          <div class="meta">
                            ${escapar(recomendacion.comentario)}
                          </div>
                        `
                        : ""
                    }

                  </div>

                  <div class="acciones-item">

                    <button
                      class="boton boton-principal"
                      onclick="cambiarEstadoRecomendacion('${recomendacion._id}', 'aprobada')"
                    >
                      Aprobar
                    </button>

                    <button
                      class="boton boton-peligro"
                      onclick="cambiarEstadoRecomendacion('${recomendacion._id}', 'rechazada')"
                    >
                      Rechazar
                    </button>

                  </div>

                </article>
              `
            )
            .join("")
        : `
            <div class="estado-vacio">
              No hay recomendaciones todavía.
            </div>
          `;
}

window.cambiarEstadoRecomendacion =
  async function (
    id,
    estado
  ) {

    try {

      await peticionAdmin(
        `/api/admin/recomendaciones/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            estado
          })
        }
      );

      await cargarRecomendaciones();

    } catch (error) {

      alert(error.message);
    }
  };

limpiarFormulario();

if (token()) {
  mostrarAdmin();
}
