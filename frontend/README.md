# Collaborative Code Editor - Frontend

This is the frontend for a **real-time collaborative code editor** built with **React + TypeScript + CodeMirror 6**.  
It supports multiple users editing simultaneously and provides **AI-powered code completion**.

## Features

- Real-time collaboration via **Yjs + y-websocket**.
- Displays collaborator cursors with unique colors and names.
- AI code completion using a backend proxy to the **Google Gemini API**.
- Autocomplete suggestions include both AI suggestions and words present in the document.
- Keyboard shortcut `Ctrl+Space` triggers completion explicitly.
- Lightweight IDE-like interface.

## Technologies

- React + TypeScript
- CodeMirror 6 (`@uiw/react-codemirror`, `@codemirror/lang-javascript`, `@codemirror/autocomplete`)
- Yjs (`yjs`, `y-websocket`, `y-codemirror.next`)
- Axios (for API requests)
- Vite (build tool)

## Setup

1. **Install dependencies**:

```bash
cd frontend
npm install
