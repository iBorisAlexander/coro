import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (
  !process.env.MONGODB_URI ||
  !process.env.JWT_SECRET ||
  !process.env.ADMIN_USERNAME ||
  !process.env.ADMIN_PASSWORD
) {
  console.error("Faltan variables en el archivo .env.");
  process.exit(1);
}

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "../public")));

const seccionSchema = new mongoose.Schema(
  {
    tipo: {
      type: String,
      enum: ["estrofa", "coro", "puente", "otro"],
      default: "estrofa"
    },
    titulo: {
      type: String,
      trim: true,
      default: ""
    },
    texto: {
      type: String,
      required: true,
      trim: true
    }
  },
  { _id: false }
);

const alabanzaSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: true,
      trim: true
    },
    categoria: {
      type: String,
      enum: ["Nuestras", "Alabanza", "Adoración", "Comunión", "Especial"],
      default: "Nuestras"
    },
    tono: {
      type: String,
      trim: true,
      default: ""
    },
    artista: {
      type: String,
      trim: true,
      default: ""
    },
    enlaceReferencia: {
      type: String,
      trim: true,
      default: ""
    },
    secciones: {
      type: [seccionSchema],
      default: []
    }
  },
  { timestamps: true }
);

const recomendacionSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: true,
      trim: true
    },
    artista: {
      type: String,
      trim: true,
      default: ""
    },
    comentario: {
      type: String,
      trim: true,
      default: ""
    },
    estado: {
      type: String,
      enum: ["pendiente", "aprobada", "rechazada"],
      default: "pendiente"
    }
  },
  { timestamps: true }
);

const Alabanza = mongoose.model("Alabanza", alabanzaSchema);
const Recomendacion = mongoose.model("Recomendacion", recomendacionSchema);

function crearToken() {
  return jwt.sign(
    {
      usuario: process.env.ADMIN_USERNAME,
      rol: "admin"
    },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );
}

function autenticar(req, res, next) {
  const cabecera = req.headers.authorization || "";

  if (!cabecera.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "No autorizado."
    });
  }

  const token = cabecera.slice(7);

  try {
    const datos = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (datos.rol !== "admin") {
      return res.status(403).json({
        error: "Acceso denegado."
      });
    }

    req.admin = datos;
    next();
  } catch (error) {
    console.error("ERROR DE AUTENTICACIÓN:");
    console.error(error);

    return res.status(401).json({
      error: "Sesión vencida o inválida.",
      detalle: error.message
    });
  }
}

/* =========================
   LOGIN
========================= */

app.post("/api/login", (req, res) => {
  try {
    const { usuario, password } = req.body;

    const usuarioCorrecto =
      usuario === process.env.ADMIN_USERNAME;

    const passwordCorrecto =
      password === process.env.ADMIN_PASSWORD;

    if (
      !usuarioCorrecto ||
      !passwordCorrecto
    ) {
      return res.status(401).json({
        error: "Usuario o contraseña incorrectos."
      });
    }

    res.json({
      token: crearToken(),
      usuario
    });
  } catch (error) {
    console.error("ERROR EN LOGIN:");
    console.error(error);

    res.status(500).json({
      error: "No se pudo iniciar sesión.",
      detalle: error.message
    });
  }
});

/* =========================
   ALABANZAS PÚBLICAS
========================= */

app.get("/api/alabanzas", async (req, res) => {
  try {
    const {
      buscar = "",
      categoria = "",
      tono = ""
    } = req.query;

    const filtro = {};

    if (buscar) {
      filtro.$or = [
        {
          nombre: {
            $regex: buscar,
            $options: "i"
          }
        },
        {
          artista: {
            $regex: buscar,
            $options: "i"
          }
        }
      ];
    }

    if (categoria) {
      filtro.categoria = categoria;
    }

    if (tono) {
      filtro.tono = {
        $regex: `^${tono}$`,
        $options: "i"
      };
    }

    const alabanzas = await Alabanza
      .find(filtro)
      .sort({ nombre: 1 })
      .lean();

    res.json(alabanzas);

  } catch (error) {
    console.error(
      "ERROR AL CARGAR ALABANZAS:"
    );

    console.error(error);

    res.status(500).json({
      error:
        "No se pudieron cargar las alabanzas.",
      detalle: error.message
    });
  }
});

app.get("/api/alabanzas/:id", async (req, res) => {
  try {
    const alabanza =
      await Alabanza
        .findById(req.params.id)
        .lean();

    if (!alabanza) {
      return res.status(404).json({
        error: "Alabanza no encontrada."
      });
    }

    res.json(alabanza);

  } catch (error) {
    console.error(
      "ERROR AL CARGAR UNA ALABANZA:"
    );

    console.error(error);

    res.status(400).json({
      error: "ID de alabanza inválido.",
      detalle: error.message
    });
  }
});

/* =========================
   RECOMENDACIONES PÚBLICAS
========================= */

app.post(
  "/api/recomendaciones",
  async (req, res) => {
    try {
      const {
        nombre,
        artista = "",
        comentario = ""
      } = req.body;

      if (!nombre?.trim()) {
        return res.status(400).json({
          error:
            "Debes escribir el nombre de la alabanza."
        });
      }

      const recomendacion =
        await Recomendacion.create({
          nombre: nombre.trim(),
          artista: artista.trim(),
          comentario: comentario.trim()
        });

      res.status(201).json({
        mensaje:
          "Recomendación enviada.",
        recomendacion
      });

    } catch (error) {
      console.error(
        "ERROR AL CREAR RECOMENDACIÓN:"
      );

      console.error(error);

      res.status(500).json({
        error:
          "No se pudo enviar la recomendación.",
        detalle: error.message
      });
    }
  }
);

/* =========================
   ADMIN - ALABANZAS
========================= */

app.post(
  "/api/admin/alabanzas",
  autenticar,
  async (req, res) => {
    try {
      console.log(
        "DATOS RECIBIDOS PARA NUEVA ALABANZA:"
      );

      console.log(req.body);

      const alabanza =
        await Alabanza.create(req.body);

      res
        .status(201)
        .json(alabanza);

    } catch (error) {
      console.error(
        "ERROR AL AGREGAR ALABANZA:"
      );

      console.error(error);

      res.status(400).json({
        error:
          "No se pudo agregar la alabanza.",
        detalle: error.message
      });
    }
  }
);

app.put(
  "/api/admin/alabanzas/:id",
  autenticar,
  async (req, res) => {
    try {
      console.log(
        "DATOS RECIBIDOS PARA EDITAR:"
      );

      console.log(req.body);

      const alabanza =
        await Alabanza.findByIdAndUpdate(
          req.params.id,
          req.body,
          {
            new: true,
            runValidators: true
          }
        ).lean();

      if (!alabanza) {
        return res.status(404).json({
          error:
            "Alabanza no encontrada."
        });
      }

      res.json(alabanza);

    } catch (error) {
      console.error(
        "ERROR AL EDITAR ALABANZA:"
      );

      console.error(error);

      res.status(400).json({
        error:
          "No se pudo editar la alabanza.",
        detalle: error.message
      });
    }
  }
);

app.delete(
  "/api/admin/alabanzas/:id",
  autenticar,
  async (req, res) => {
    try {
      const eliminada =
        await Alabanza.findByIdAndDelete(
          req.params.id
        );

      if (!eliminada) {
        return res.status(404).json({
          error:
            "Alabanza no encontrada."
        });
      }

      res.json({
        mensaje:
          "Alabanza eliminada."
      });

    } catch (error) {
      console.error(
        "ERROR AL ELIMINAR ALABANZA:"
      );

      console.error(error);

      res.status(400).json({
        error:
          "No se pudo eliminar la alabanza.",
        detalle: error.message
      });
    }
  }
);

/* =========================
   ADMIN - RECOMENDACIONES
========================= */

app.get(
  "/api/admin/recomendaciones",
  autenticar,
  async (req, res) => {
    try {
      const recomendaciones =
        await Recomendacion
          .find()
          .sort({ createdAt: -1 })
          .lean();

      res.json(recomendaciones);

    } catch (error) {
      console.error(
        "ERROR AL CARGAR RECOMENDACIONES:"
      );

      console.error(error);

      res.status(500).json({
        error:
          "No se pudieron cargar las recomendaciones.",
        detalle: error.message
      });
    }
  }
);

app.patch(
  "/api/admin/recomendaciones/:id",
  autenticar,
  async (req, res) => {
    try {
      const { estado } = req.body;

      if (
        ![
          "pendiente",
          "aprobada",
          "rechazada"
        ].includes(estado)
      ) {
        return res.status(400).json({
          error: "Estado inválido."
        });
      }

      const recomendacion =
        await Recomendacion.findByIdAndUpdate(
          req.params.id,
          { estado },
          {
            new: true,
            runValidators: true
          }
        ).lean();

      if (!recomendacion) {
        return res.status(404).json({
          error:
            "Recomendación no encontrada."
        });
      }

      res.json(recomendacion);

    } catch (error) {
      console.error(
        "ERROR AL ACTUALIZAR RECOMENDACIÓN:"
      );

      console.error(error);

      res.status(400).json({
        error:
          "No se pudo actualizar la recomendación.",
        detalle: error.message
      });
    }
  }
);

/* =========================
   FRONTEND
========================= */

app.get("/admin", (req, res) => {
  res.sendFile(
    path.join(
      __dirname,
      "../public/admin.html"
    )
  );
});

app.get("/alabanza", (req, res) => {
  res.sendFile(
    path.join(
      __dirname,
      "../public/alabanza.html"
    )
  );
});

/* =========================
   CONEXIÓN MONGODB
========================= */

console.log(
  "Intentando conectar a MongoDB..."
);

mongoose
  .connect(
    process.env.MONGODB_URI,
    {
      serverSelectionTimeoutMS: 10000
    }
  )
  .then(() => {

    console.log(
      "✅ MongoDB conectado correctamente."
    );

    app.listen(
      PORT,
      () => {
        console.log(
          `✅ Servidor funcionando en http://localhost:${PORT}`
        );
      }
    );
  })
  .catch((error) => {

    console.error(
      "❌ ERROR AL CONECTAR MONGODB:"
    );

    console.error(error);

    process.exit(1);
  });