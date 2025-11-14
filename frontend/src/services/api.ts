// src/services/api.ts
const API_URL = import.meta.env.VITE_API_URL;

export const testGemini = async (): Promise<string> => {
  const response = await fetch(`${API_URL}/api/test-gemini`);
  if (!response.ok) throw new Error("Error al conectar con el backend");
  const data = await response.json();
  return data.reply;
};
