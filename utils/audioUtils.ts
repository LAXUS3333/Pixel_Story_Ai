/**
 * Decodes a base64 string into a Uint8Array of bytes.
 */
export function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Decodes raw PCM data from Gemini TTS into an AudioBuffer.
 * Gemini TTS typically returns 24kHz mono 16-bit PCM (little-endian).
 */
export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): Promise<AudioBuffer> {
  if (!data || data.byteLength === 0) {
    // Return 0.5s silent buffer if data is empty
    return ctx.createBuffer(numChannels, Math.floor(sampleRate * 0.5), sampleRate);
  }

  // Ensure byte length is a multiple of 2 (16-bit samples)
  const byteLength = Math.floor(data.byteLength / 2) * 2;
  const dataView = new DataView(data.buffer, data.byteOffset, byteLength);
  const totalSamples = byteLength / 2;
  const frameCount = Math.floor(totalSamples / numChannels);

  const buffer = ctx.createBuffer(numChannels, Math.max(1, frameCount), sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      const byteIdx = (i * numChannels + channel) * 2;
      if (byteIdx + 1 < byteLength) {
        const int16Sample = dataView.getInt16(byteIdx, true); // Little endian
        channelData[i] = int16Sample / 32768.0;
      }
    }
  }
  return buffer;
}
