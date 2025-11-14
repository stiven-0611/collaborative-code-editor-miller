import { Router } from "express";
import { generateCompletion } from "../services/geminiService";

const router = Router();

router.post("/complete", async (req, res) => {
  try {
    const { code } = req.body;
    const suggestions = await generateCompletion(code);
    res.json({ suggestions });
  } catch (err) {
    console.error("Error en /complete:", err);
    res.status(500).json({ error: "Error generating completion" });
  }
});

export default router;
