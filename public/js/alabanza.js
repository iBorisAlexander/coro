const $ = (selector) => document.querySelector(selector);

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

function tituloAutomatico(seccion, indice) {
  if (seccion.titulo?.trim()) {
    return seccion.titulo;
  }

  switch (seccion.tipo) {
    case "coro":
      return "Coro";

    case "puente":
      return "Puente";

    case "otro":
      return "Sección";

    default:
      return `Estrofa ${indice + 1}`;
  }
}

function enlaceSeguro(url = "") {
  try {
    const enlace = new URL(url);

    if (
      enlace.protocol === "https:" ||
      enlace.protocol === "http:"
    ) {
      return enlace.href;
    }

    return "";
  } catch {
    return "";
  }
}

async function cargar() {
  const id =
    new URLSearchParams(
      window.location.search
    ).get("id");

  if (!id) {
    throw new Error(
      "No se indicó una alabanza."
    );
  }

  const respuesta = await fetch(
    `/api/alabanzas/${encodeURIComponent(id)}`
  );

  const alabanza =
    await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(
      alabanza.error ||
      "No se pudo cargar la alabanza."
    );
  }

  document.title =
    `${alabanza.nombre} | Coro`;

  const secciones =
    (alabanza.secciones || [])
      .map(
        (seccion, indice) => `
          <section class="bloque-letra">

            <h2>
              ${escapar(
                tituloAutomatico(
                  seccion,
                  indice
                )
              )}
            </h2>

            <div class="letra">
              ${escapar(seccion.texto)}
            </div>

          </section>
        `
      )
      .join("");

  const referencia = enlaceSeguro(
    alabanza.enlaceReferencia || ""
  );

  const botonReferencia = referencia
    ? `
        <div style="margin-top:18px;">
          <a
            class="boton boton-principal"
            href="${escapar(referencia)}"
            target="_blank"
            rel="noopener noreferrer"
          >
            ▶ Escuchar / ver referencia
          </a>
        </div>
      `
    : "";

  $("#detalle-alabanza").innerHTML = `
    <header class="detalle-cabecera">

      <span class="sobrelinea">
        ${escapar(alabanza.categoria)}
      </span>

      <h1>
        ${escapar(alabanza.nombre)}
      </h1>

      <div class="meta">

        ${escapar(
          alabanza.artista ||
          "Artista no indicado"
        )}

        ${
          alabanza.tono
            ? ` · 🎵 Tono: ${escapar(alabanza.tono)}`
            : ""
        }

      </div>

      ${botonReferencia}

    </header>

    ${
      secciones ||
      `
        <div class="estado-vacio">
          Esta alabanza todavía no tiene letra.
        </div>
      `
    }
  `;
}

cargar().catch(
  (error) => {

    $("#detalle-alabanza").innerHTML = `
      <div class="estado-vacio">
        ${escapar(error.message)}
      </div>
    `;
  }
);
