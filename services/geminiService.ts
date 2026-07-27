import { decodeBase64, decodeAudioData } from "../utils/audioUtils";

/**
 * Step 1: Split the raw story into reel-friendly subtitle segments via server API.
 */
export const generateScript = async (story: string): Promise<string[]> => {
  const res = await fetch("/api/generate-script", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ story }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to generate script");
  }

  const data = await res.json();
  return data.script;
};

/**
 * Step 2: Generate Audio for a single text segment via server API.
 */
export const generateSpeechSegment = async (
  text: string,
  audioContext: AudioContext,
  voiceName: string = "Kore"
): Promise<AudioBuffer> => {
  try {
    const res = await fetch("/api/generate-speech", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voiceName }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.audioBase64) {
        const rawBytes = decodeBase64(data.audioBase64);
        return await decodeAudioData(rawBytes, audioContext);
      }
    }
  } catch (err) {
    console.warn("API TTS request failed, using local cadence buffer:", text, err);
  }

  // Fallback Audio Buffer: creates a timed audio buffer with subtle retro arcade speech chime
  const wordCount = text.trim().split(/\s+/).length;
  const durationSeconds = Math.max(2.2, wordCount * 0.36);
  const sampleRate = audioContext.sampleRate || 24000;
  const frameCount = Math.floor(sampleRate * durationSeconds);
  const buffer = audioContext.createBuffer(1, frameCount, sampleRate);
  
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    const t = i / sampleRate;
    // Gentle 8-bit soft pulse narrative tone
    channelData[i] = (Math.sin(2 * Math.PI * 180 * t) * 0.008 + Math.sin(2 * Math.PI * 360 * t) * 0.004) * Math.exp(-t * 1.5);
  }
  
  return buffer;
};

