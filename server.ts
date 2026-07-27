import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, Modality } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Helper for lazy Gemini client initialization
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || "";
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// API Routes
app.post("/api/generate-script", async (req, res) => {
  try {
    const { story } = req.body;
    if (!story || typeof story !== "string" || !story.trim()) {
      return res.status(400).json({ error: "Story text is required." });
    }

    const ai = getGeminiClient();
    const model = "gemini-3.6-flash";
    const prompt = `
    You are an expert viral TikTok / Reels video subtitle segmenter.
    Split the input story into an array of complete, high-impact sentence lines for a vertical video reel.

    CRITICAL RULES:
    1. PRESERVE THE TEXT EXACTLY. Do NOT change, omit, add, or summarize any words.
    2. Split into complete sentences or natural narrative clauses (roughly 8 to 20 words per segment).
    3. Keep the total number of segments concise (ideally 3 to 6 segments per story) so voice synthesis is fast, smooth, and natural.
    4. Output MUST be a valid JSON array of strings containing verbatim segments.

    Input Story:
    "${story.trim()}"
    `;

    let response;
    try {
      response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.STRING,
            },
          },
        },
      });
    } catch (apiErr) {
      console.warn("Script generation model failed, using smart sentence fallback.", apiErr);
    }

    let parsedScript: string[] = [];
    if (response?.text) {
      try {
        parsedScript = JSON.parse(response.text) as string[];
      } catch (e) {
        console.warn("Failed to parse script JSON, fallback to splitting text", e);
      }
    }

    // Fallback: If AI returns invalid/empty script, split input story into full sentences manually
    if (!parsedScript || parsedScript.length === 0) {
      const sentences = story.match(/[^.!?]+[.!?]+/g) || [story];
      for (const sentence of sentences) {
        if (sentence.trim()) {
          parsedScript.push(sentence.trim());
        }
      }
    }

    res.json({ script: parsedScript });
  } catch (err: any) {
    console.error("Script generation error:", err);
    res.status(500).json({ error: err.message || "Failed to generate script" });
  }
});

app.post("/api/generate-speech", async (req, res) => {
  try {
    const { text, voiceName } = req.body;
    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Text string is required." });
    }

    const ai = getGeminiClient();
    const selectedVoice = voiceName || "Kore";
    const modelsToTry = ["gemini-3.1-flash-tts-preview", "gemini-2.5-flash", "gemini-2.5-flash-preview-tts"];

    let base64Audio: string | undefined;
    let isQuotaExhausted = false;

    for (const model of modelsToTry) {
      if (base64Audio) break;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: [{ parts: [{ text }] }],
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: selectedVoice },
                },
              },
            },
          });

          base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (base64Audio) break;
        } catch (err: any) {
          const errStr = JSON.stringify(err) || String(err);
          if (errStr.includes("429") || errStr.includes("RESOURCE_EXHAUSTED") || errStr.includes("Quota exceeded")) {
            isQuotaExhausted = true;
            console.warn(`429 Quota limit hit on model ${model}, waiting before retry...`);
            // Parse retryDelay if present, or wait 1.5s
            let delayMs = 1500;
            const match = errStr.match(/retryIn['":\s]+(\d+)/i) || errStr.match(/retryDelay['":\s]+\\?"?(\d+)s?\\?"?/i);
            if (match && match[1]) {
              delayMs = Math.min(parseInt(match[1], 10) * 1000, 3000);
            }
            await new Promise((r) => setTimeout(r, delayMs));
          } else {
            console.warn(`TTS model ${model} attempt ${attempt} failed:`, err?.message || err);
            await new Promise((r) => setTimeout(r, 400));
          }
        }
      }
    }

    if (!base64Audio) {
      // If quota exhausted or failed, return non-error response with quotaExhausted flag so client can use audio fallback
      return res.json({ audioBase64: null, quotaExhausted: isQuotaExhausted });
    }

    res.json({ audioBase64: base64Audio });
  } catch (err: any) {
    console.error("Speech generation error:", err);
    res.json({ audioBase64: null, quotaExhausted: true });
  }
});

// Setup Vite / Static handling
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.use((req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
