
```markdown
# Collaborative Code Editor - Backend

This is the backend for the **real-time collaborative code editor**.  
It handles **WebSocket connections for collaboration** and **acts as a proxy for AI code completion** using the Google Gemini API.

## Features

- Real-time collaboration using **Yjs + y-websocket**.
- Provides a REST endpoint `/api/complete` to request AI-generated code suggestions.
- Protects the Gemini API key by keeping it server-side.

## Technologies

- Node.js + TypeScript
- Express.js
- ws (WebSocket server)
- Yjs (`yjs`, `y-websocket`)
- `@google/generative-ai` SDK
- dotenv (environment variable management)

## Setup

1. **Install dependencies**:

```bash
cd backend
npm install
