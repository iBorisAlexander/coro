# Sistema del Coro

Primera versión funcional del proyecto.

## Incluye

- Vista pública para coristas
- Diseño responsive para celular y PC
- Buscador y filtros
- Vista de cada alabanza por secciones/estrofas
- Formulario público de recomendaciones
- Login de administrador
- Panel privado
- Agregar, editar y eliminar alabanzas
- Aprobar o rechazar recomendaciones
- Backend con Node.js + Express
- Preparado para MongoDB Atlas

## 1. Requisitos

Instala Node.js 18 o superior.

## 2. Instalar

Abre una terminal dentro de la carpeta `backend` y ejecuta:

```bash
npm install
```

## 3. Configurar MongoDB

Copia:

```text
.env.example
```

y renómbralo como:

```text
.env
```

Luego reemplaza los datos con tu conexión de MongoDB Atlas.

## 4. Ejecutar

Dentro de `backend`:

```bash
npm run dev
```

Luego abre:

```text
http://localhost:3000
```

## Administrador

El usuario y contraseña se configuran en `.env`.

IMPORTANTE:
No subas `.env` a GitHub.
