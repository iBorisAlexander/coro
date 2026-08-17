const $ = (selector) => document.querySelector(selector);

const estado = {
  buscar: "",
  categoria: "",
  tono: "",
  alabanzas: []
};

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

async function cargarAlabanzas() {
  const parametros = new URLSearchParams();

  if (estado.buscar) {
    parametros.set("buscar", estado.buscar);
  }

  if (estado.categoria) {
    parametros.set("categoria", estado.categoria);
  }

  if (estado.tono) {
    parametros.set("tono", estado.tono);
  }

  const respuesta = await fetch(
    `/api/alabanzas?${parametros.toString()}`
  );

  if (!respuesta.ok) {
    throw new Error(
      "No se pudieron cargar las alabanzas."
    );
  }

  estado.alabanzas = await respuesta.json();

  mostrarAlabanzas();
}

function mostrarAlabanzas() {
  const lista = $("#lista-alabanzas");

  const cantidad = estado.alabanzas.length;

  $("#contador").textContent =
    `${cantidad} ${cantidad === 1 ? "alabanza" : "alabanzas"}`;

  if (!cantidad) {
    lista.innerHTML = `
      <div class="estado-vacio">
        No encontramos alabanzas con esos filtros.
      </div>
    `;

    return;
  }

  lista.innerHTML = estado.alabanzas
    .map(
      (alabanza) => `
        <article class="tarjeta-alabanza">

          <h3>
            ${escapar(alabanza.nombre)}
          </h3>

          <div class="meta">
            ${escapar(
              alabanza.artista ||
              "Artista no indicado"
            )}
          </div>

          ${
            alabanza.tono
              ? `
                <div class="meta">
                  🎵 Tono:
                  ${escapar(alabanza.tono)}
                </div>
              `
              : ""
          }

          <span class="chip">
            ${escapar(alabanza.categoria)}
          </span>

          <a
            class="boton boton-principal"
            href="/alabanza?id=${encodeURIComponent(alabanza._id)}"
          >
            Ver alabanza
          </a>

        </article>
      `
    )
    .join("");
}

let temporizador;

$("#buscar").addEventListener(
  "input",
  (evento) => {

    clearTimeout(temporizador);

    estado.buscar =
      evento.target.value.trim();

    temporizador = setTimeout(
      cargarAlabanzas,
      250
    );
  }
);

$("#categoria").addEventListener(
  "change",
  (evento) => {

    estado.categoria =
      evento.target.value;

    cargarAlabanzas();
  }
);

$("#tono").addEventListener(
  "input",
  (evento) => {

    clearTimeout(temporizador);

    estado.tono =
      evento.target.value.trim();

    temporizador = setTimeout(
      cargarAlabanzas,
      250
    );
  }
);

$("#form-recomendacion").addEventListener(
  "submit",
  async (evento) => {

    evento.preventDefault();

    const mensaje =
      $("#mensaje-recomendacion");

    mensaje.textContent =
      "Enviando...";

    const respuesta = await fetch(
      "/api/recomendaciones",
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/json"
        },
        body: JSON.stringify({
          nombre:
            $("#recomendacion-nombre").value,
          artista:
            $("#recomendacion-artista").value,
          comentario:
            $("#recomendacion-comentario").value
        })
      }
    );

    const datos =
      await respuesta.json();

    if (!respuesta.ok) {
      mensaje.textContent =
        datos.error ||
        "No se pudo enviar.";

      return;
    }

    mensaje.textContent =
      "✅ Recomendación enviada.";

    evento.target.reset();
  }
);

cargarAlabanzas().catch(
  (error) => {

    $("#lista-alabanzas").innerHTML = `
      <div class="estado-vacio">
        ${escapar(error.message)}
      </div>
    `;
  }
);
