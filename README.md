# Mini Design Canvas

An interactive full-stack 2D design canvas editor built with **React**, **Tailwind CSS**, **React Konva**, **Node.js**, **Express.js**, and **MongoDB Atlas**.

Users can create, select, drag, resize, rotate, customize, save, reopen, and export graphical designs in a clean light-theme workspace.

---

## Features

### Core Features
- **Interactive 2D Canvas Editor (React Konva)**
  - Add **Rectangle**, **Circle**, **Triangle**, **Star**, **Text**, **Line**, **Freehand Pencil** (with automatic circle/rectangle/triangle shape detection), and **Image Import** (toolbar upload, drag-and-drop onto artboard, or `Ctrl+V` clipboard paste)
  - Click an element to select it with a `Transformer` bounding box
  - Drag inside a selection box to move the selected objects. Drag an edge or corner handle to resize, or the top rotation handle to rotate.
  - Shift-click to add or remove objects from the selection. Drag across empty artboard space to select several objects at once.
  - Click empty artboard area to deselect
  - Delete selected elements via toolbar button or `Delete` / `Backspace` key
- **Live Two-Way Properties Panel**
  - Edit `X`, `Y`, `Width`, `Height`, `Radius`, `Corner Radius`, `Rotation`, `Opacity`, `Fill Color` (24-color palette + custom picker), `Stroke` color & width, `Text` content, `Font Family`, `Font Style`, `Text Align`, and `Font Size`
  - Changes in the panel update the canvas immediately, and canvas interactions immediately update the panel
- **Canvas Management (MongoDB Atlas Persistence)**
  - Create named canvases, list saved canvases, open existing canvases, update/save changes, and delete canvases
  - Loading and error states with retry support

### Bonus Features Implemented
- **Undo / Redo** (`Ctrl+Z` / `Ctrl+Y` / `Ctrl+Shift+Z` and header buttons)
- **Layer Ordering** (`Bring Forward` and `Send Backward` controls in Properties Panel)
- **Export Canvas as PNG** (high-DPI `2x` export without selection handles)
- **Artboard Zoom Controls** (`50%` to `150%` zoom pill with quick reset)

---

## Application Architecture

```text
mini-design-canvas/
├── client/                         # React + Vite + Tailwind + React Konva
│   ├── .env.example
│   └── src/
│       ├── api/canvasApi.js        # Fetch wrapper for /api/canvases CRUD
│       ├── hooks/useCanvasHistory.js # Undo/Redo state stack
│       ├── utils/elementFactory.js # Default shape & text generators
│       ├── components/
│       │   ├── Header.jsx          # Title, Undo/Redo, Export PNG, New/Open/Save
│       │   ├── Toolbar.jsx         # Left tool rail (Rect, Circle, Text, Delete)
│       │   ├── CanvasWorkspace.jsx # Konva Stage, Layer, Transformer & Zoom
│       │   ├── CanvasShape.jsx     # Shape rendering + drag/transform normalization
│       │   ├── PropertiesPanel.jsx # Two-way inspector & layer ordering
│       │   ├── NewCanvasModal.jsx  # Named canvas creation dialog
│       │   └── SavedCanvasesModal.jsx # Saved canvas list, open & delete
│       └── App.jsx                 # Top-level state and API orchestration
└── server/                         # Node.js + Express + Mongoose
    ├── .env.example
    ├── config/db.js                # MongoDB Atlas connection
    ├── models/Canvas.js            # Canvas & Element Mongoose schemas
    ├── validators/canvasValidator.js # Payload validation helper
    ├── controllers/canvasController.js # CRUD route handlers
    ├── routes/canvasRoutes.js      # Express router for /api/canvases
    ├── middleware/errorHandler.js  # 404 & central error formatter
    ├── app.js                      # Express app & middleware setup
    └── server.js                   # Server entrypoint
```

### Key Design Decisions
- **Single Source of Truth in React State:** All shapes live in a normalized `elements` array (`id`, `type`, `x`, `y`, `width`, `height`, `radius`, `rotation`, `fill`, `text`, `fontSize`). Both React Konva and `PropertiesPanel` read from and update this same array, keeping two-way sync straightforward.
- **Resize and rotation:** The editor converts Konva transforms into saved element dimensions and positions. Each group transformation creates one undo step.

---

## Local Setup Instructions

### Prerequisites
- **Node.js** v18+ and **npm**
- A **MongoDB Atlas** cluster (or local MongoDB URI)

### 1. Clone the repository
```bash
git clone https://github.com/Vaibhav0527/mini-design-canvas.git
cd mini-design-canvas
```

### 2. Configure and start the Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env
```
Open `server/.env` and add your MongoDB Atlas connection string:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/mini-design-canvas?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
```
Start the backend server:
```bash
npm run dev
```

> **MongoDB Atlas Note:** Make sure your current IP address (or `0.0.0.0/0` for development) is added under **Network Access -> IP Access List** in your MongoDB Atlas dashboard, otherwise Atlas will block database connections.

### 3. Configure and start the Frontend (`client/`)
Open a new terminal:
```bash
cd client
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173` in your browser.

### Account registration

Choose **Sign in or register** to sign in or create a user account. The single administrator signs in as `admin@canvas.local` through the same form.
Run `npm run admin:setup` from `server/` once to create the private local admin password file. You can also supply a password through the server's `ADMIN_PASSWORD` environment variable. The setup command prints the file path.
Previously registered admin accounts are regular user accounts under this policy.

Accounts are stored under `server/.auth-data/` by default. Set `AUTH_DATA_DIR` to use another private, persistent directory. Sessions last up to 12 hours and are cleared when the API restarts. Account registration works independently of the canvas database.

User accounts can open the editor immediately after registration. Existing pending accounts also have access. Admins can suspend, restore, or delete user accounts from the dashboard. Deleting a user ends their access and frees their email for a new registration. Canvas files are shared among active accounts.

---

## API Documentation

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Success Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Check server & database connection | `200 OK` |
| `POST` | `/api/canvases` | Create a new canvas | `201 Created` |
| `GET` | `/api/canvases` | List all saved canvases (newest first) | `200 OK` |
| `GET` | `/api/canvases/:id` | Retrieve a single canvas by ID | `200 OK` |
| `PUT` | `/api/canvases/:id` | Update canvas name and/or elements | `200 OK` |
| `DELETE` | `/api/canvases/:id` | Delete a canvas by ID | `200 OK` |

### Sample Create / Update Payload (`POST /api/canvases`, `PUT /api/canvases/:id`)
```json
{
  "name": "Hero Banner",
  "elements": [
    {
      "id": "el_1732800000_ab12c",
      "type": "rect",
      "x": 120,
      "y": 100,
      "width": 160,
      "height": 100,
      "rotation": 0,
      "fill": "#3b82f6"
    },
    {
      "id": "el_1732800005_xy98z",
      "type": "text",
      "x": 160,
      "y": 160,
      "width": 220,
      "text": "Sample Text",
      "fontSize": 24,
      "rotation": 0,
      "fill": "#0f172a"
    }
  ]
}
```

### Error Responses
- `400 Bad Request` — Invalid canvas ID format or validation error (e.g., empty canvas name or invalid element dimensions)
- `404 Not Found` — Canvas ID does not exist or unknown route
- `500 Internal Server Error` — Unexpected server error

---

## Editor regression tests

From `client/`, run `npx playwright install chromium` followed by `npm test`. The suite starts a local Vite server and uses an isolated browser session with test API responses.

## Known Limitations
- Fixed artboard dimensions (`820 × 520` px)
