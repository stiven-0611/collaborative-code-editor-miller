// frontend/src/components/Editor.tsx
import React, { useEffect, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { autocompletion, Completion, startCompletion } from "@codemirror/autocomplete";
import { EditorView, keymap } from "@codemirror/view";
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { yCollab } from "y-codemirror.next";
import axios from "axios";
import { debounce } from "lodash";

export default function Editor() {
  const [ready, setReady] = useState(false);
  const [ydoc] = useState(() => new Y.Doc());
  const providerRef = useRef<WebsocketProvider | null>(null);
  const ytextRef = useRef<Y.Text | null>(null);
  const editorViewRef = useRef<any>(null);

  const roomId = new URLSearchParams(window.location.search).get("room") || "document-demo";

  useEffect(() => {
    const provider = new WebsocketProvider("ws://localhost:4000", roomId, ydoc);
    providerRef.current = provider;

    const ytext = ydoc.getText("codemirror");
    ytextRef.current = ytext;

    const color = `hsl(${Math.floor(Math.random() * 360)} 70% 60%)`;
    provider.awareness.setLocalStateField("user", { name: `User-${Math.floor(Math.random() * 1000)}`, color });

    provider.on("status", (ev) => console.log("y-websocket status:", ev.status));
    setReady(true);

    return () => {
      provider.disconnect();
      provider.destroy();
      ydoc.destroy();
      setReady(false);
    };
  }, [roomId]);

  const callCompleteApi = debounce(async (fullText: string, pos: number) => {
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL || "http://localhost:4000"}/api/complete`, {
        context: fullText,
        cursor: pos,
        language: "javascript"
      });
      return res.data.suggestions || [];
    } catch (e) {
      console.error("completion api error", e);
      return [];
    }
  }, 250);

  const completionSource = async (context: any) => {
    const fullText = context.state.doc.toString();
    const pos = context.pos;

    const suggestions: any[] = await callCompleteApi(fullText, pos);
    const completions: Completion[] = suggestions.map((s) => ({
      label: s.label,
      type: "keyword",
      info: s.detail,
      apply: s.insertText
    }));

    return { from: context.pos, options: completions };
  };

  const cmKeymap = keymap.of([
    {
      key: "Ctrl-Space",
      run: (view: EditorView) => {
        startCompletion(view);
        return true;
      }
    }
  ]);

  return (
    <div style={{ height: "100vh" }}>
      {!ready && <div>Connecting...</div>}
      {ready && ytextRef.current && (
        <CodeMirror
          value={ytextRef.current.toString()}
          height="100%"
          extensions={[
            javascript(),
            yCollab(ytextRef.current, providerRef.current?.awareness),
            autocompletion({ override: [completionSource] }),
            cmKeymap
          ]}
          onCreateEditor={(view) => { editorViewRef.current = view; view.focus(); }}
        />
      )}
    </div>
  );
}
