import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function generateCompletion(code: string): Promise<string[]> {
  const model = genAI.getGenerativeModel({ model: "gemini-pro" });

  const prompt = `
  You are an AI coding assistant. Suggest the next few code lines based on the user's current context.
  Code so far:
  ${code}
  `;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  // Retornamos sugerencias separadas por líneas
  return text.split("\n").filter((s) => s.trim() !== "");
}
