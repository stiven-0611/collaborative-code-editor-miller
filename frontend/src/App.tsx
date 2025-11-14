// frontend/src/App.tsx
import React, { useEffect, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { autocompletion, Completion, startCompletion } from "@codemirror/autocomplete";
import { keymap } from "@codemirror/view";
import { defaultKeymap } from "@codemirror/commands";
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { yCollab, yCursorPlugin } from "y-codemirror.next";
import axios from "axios";

// Simple debounce
function debounce<T extends (...args: any[]) => any>(fn: T, delay: number) {
  let timer: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// Extract room from query
function getRoomFromQuery(): string {
  const params = new URLSearchParams(window.location.search);
  return params.get("room") || "room1";
}

interface Collaborator {
  name: string;
  color: string;
}

export default function App() {
  const docRef = useRef<Y.Doc | null>(null);
  const providerRef = useRef<WebsocketProvider | null>(null);
  const editorViewRef = useRef<any>(null);

  const [ready, setReady] = useState(false);
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);

  const room = getRoomFromQuery();

  useEffect(() => {
    const doc = new Y.Doc();
    docRef.current = doc;

    const provider = new WebsocketProvider("ws://localhost:4000", room, doc);
    providerRef.current = provider;

    const color = `hsl(${Math.floor(Math.random() * 360)} 70% 60%)`;
    const name = `User-${Math.floor(Math.random() * 1000)}`;
    provider.awareness.setLocalStateField("user", { name, color });

    const updateCollaborators = () => {
      const states = Array.from(provider.awareness.getStates().values())
        .filter((s: any) => s.user)
        .map((s: any) => s.user);
      setCollaborators(states);
    };
    provider.awareness.on("change", updateCollaborators);

    setReady(true);

    return () => {
      try { provider.disconnect(); provider.destroy(); } catch {}
      try { doc.destroy(); } catch {}
    };
  }, [room]);

  // --- AI completion via backend
  const callCompleteApi = debounce(async (fullText: string, pos: number) => {
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL || "http://localhost:4000"}/api/complete`, {
        context: fullText,
        cursor: pos,
        language: "javascript"
      });
      return res.data.suggestions || [];
    } catch (err) {
      console.error("completion API error", err);
      return [];
    }
  }, 250);

  // --- Extract words from document for simple autocomplete
  const extractWordsCompletion = (context: any) => {
    const text = context.state.doc.toString();
    const words = Array.from(new Set(text.match(/\b\w+\b/g) || []));
    const options: Completion[] = words.map(w => ({ label: w, type: "variable" }));
    return { from: context.pos, to: context.pos, options };
  };

  // --- Combined completion source
  const completionSource = async (context: any) => {
    const aiSuggestions = await callCompleteApi(context.state.doc.toString(), context.pos);
    const aiCompletions: Completion[] = aiSuggestions.map((s) => ({
      label: s.label,
      type: "keyword",
      info: s.detail,
      apply: s.insertText
    }));

    const localWords = extractWordsCompletion(context);

    return { from: context.pos, to: context.pos, options: [...aiCompletions, ...localWords.options] };
  };

  // --- Keymap
  const cmKeymap = keymap.of([
    { key: "Ctrl-Space", run: (view) => { startCompletion(view); return true; } },
    ...defaultKeymap
  ]);

  return (
    <div style={{ padding: 20, fontFamily: "Arial, sans-serif", maxWidth: 900, margin: "0 auto" }}>
      <h1 style={{ textAlign: "center", color: "#333" }}>Real-time Collaborative Editor</h1>

      <div style={{ display: "flex", marginBottom: 10 }}>
        {collaborators.map((c, idx) => (
          <div
            key={idx}
            title={c.name}
            style={{
              width: 16,
              height: 16,
              borderRadius: "50%",
              backgroundColor: c.color,
              marginRight: 6,
              border: "1px solid #ccc"
            }}
          />
        ))}
        <span style={{ color: "#666", fontSize: 12 }}>
          {collaborators.length} user{collaborators.length !== 1 ? "s" : ""} online
        </span>
      </div>

      {ready && docRef.current && providerRef.current && (
        <CodeMirror
          height="500px"
          value=""
          theme="light"
          extensions={[
            javascript(),
            yCollab(docRef.current.getText("shared"), providerRef.current.awareness, { cursorColor: "red", userCursorRender: (user) => { return document.createTextNode(user.name); }}),
            autocompletion({ override: [completionSource], activateOnTyping: true }),
            cmKeymap
          ]}
          onCreateEditor={(view) => { editorViewRef.current = view; view.focus(); }}
          style={{
            border: "1px solid #ccc",
            borderRadius: 6,
            boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
            fontFamily: "monospace",
            fontSize: 14,
            padding: 8
          }}
        />
      )}

      <p style={{ marginTop: 12, color: "#666", fontSize: 12 }}>
        Open this URL in another tab to test collaboration:{" "}
        <code>{window.location.origin + window.location.pathname}?room={room}</code>
      </p>
    </div>
  );
}
