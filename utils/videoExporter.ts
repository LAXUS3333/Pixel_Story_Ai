import { StorySegment } from '../types';

/**
 * Wraps text into lines to fit within a maximum width.
 */
function getWrappedLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const width = ctx.measureText(currentLine + " " + word).width;
    if (width < maxWidth) {
      currentLine += " " + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  lines.push(currentLine);
  return lines;
}

/**
 * Exports the story segments and background video to a WebM Blob.
 */
export async function exportReelToVideo(
  segments: StorySegment[],
  backgroundVideoUrl: string | null,
  subtitleColor: string = '#fde047',
  onProgress: (progress: number) => void
): Promise<Blob> {
  // 1. Setup Canvas (1080x1920 Vertical HD)
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error("Could not get canvas context");

  // 2. Setup Audio Recording Context
  const recAudioCtx = new AudioContext();
  const dest = recAudioCtx.createMediaStreamDestination();

  // 3. Setup Background Video Element if provided
  const video = document.createElement('video');
  video.crossOrigin = "anonymous";
  video.src = backgroundVideoUrl || ''; 
  video.muted = true;
  video.playsInline = true;
  video.loop = true;

  let hasVideo = false;
  if (backgroundVideoUrl) {
    try {
        await video.play();
        hasVideo = true;
    } catch (e) {
        console.warn("Could not play background video for export", e);
    }
  }

  // 4. Setup MediaRecorder with supported mime types
  const canvasStream = canvas.captureStream(30); // 30 FPS
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks()
  ]);

  let mimeType = 'video/webm;codecs=vp9';
  if (!MediaRecorder.isTypeSupported(mimeType)) {
    mimeType = 'video/webm;codecs=vp8';
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      mimeType = 'video/webm';
    }
  }

  const recorder = new MediaRecorder(combinedStream, { mimeType });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  // 5. Main Render Loop
  return new Promise((resolve, reject) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      resolve(blob);
      
      // Cleanup
      recAudioCtx.close();
      if (hasVideo) video.pause();
      video.remove();
      canvas.remove();
    };

    recorder.start();

    // Visual Drawing Loop
    let animationId: number;
    let currentText = "";
    let frameCount = 0;

    const renderFrame = () => {
        frameCount++;
        
        if (hasVideo && video.readyState >= 2) {
            const scale = Math.max(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
            const w = video.videoWidth * scale;
            const h = video.videoHeight * scale;
            const x = (canvas.width - w) / 2;
            const y = (canvas.height - h) / 2;
            
            ctx.drawImage(video, x, y, w, h);
            
            // Dark overlay for text legibility
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else {
            // Procedural Cyberpunk Retro Grid Background
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Animated Stars / Pixels
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            for (let i = 0; i < 40; i++) {
              const sx = (i * 137 + frameCount * 2) % canvas.width;
              const sy = (i * 241 + Math.sin(frameCount * 0.05 + i) * 20) % canvas.height;
              ctx.fillRect(sx, sy, 6, 6);
            }

            // Synthwave Grid Perspective Lines at bottom
            const horizonY = canvas.height * 0.65;
            ctx.strokeStyle = '#f472b6';
            ctx.lineWidth = 3;

            // Horizon line
            ctx.beginPath();
            ctx.moveTo(0, horizonY);
            ctx.lineTo(canvas.width, horizonY);
            ctx.stroke();

            // Vertical perspective rays
            const perspectiveCenterX = canvas.width / 2;
            for (let x = -canvas.width; x <= canvas.width * 2; x += 120) {
              ctx.beginPath();
              ctx.moveTo(perspectiveCenterX, horizonY);
              ctx.lineTo(x, canvas.height);
              ctx.stroke();
            }

            // Moving horizontal grid lines
            const gridOffset = (frameCount * 4) % 80;
            for (let y = horizonY; y <= canvas.height; y += 40) {
              const animatedY = y + gridOffset;
              if (animatedY <= canvas.height) {
                ctx.beginPath();
                ctx.moveTo(0, animatedY);
                ctx.lineTo(canvas.width, animatedY);
                ctx.stroke();
              }
            }
        }

        // CRT Scanline Overlay
        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
        for (let y = 0; y < canvas.height; y += 8) {
          ctx.fillRect(0, y, canvas.width, 4);
        }

        // Text Overlay
        if (currentText) {
            ctx.font = 'bold 84px "VT323", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            // Text Stroke & Glow
            ctx.lineWidth = 10;
            ctx.strokeStyle = '#000000';
            ctx.fillStyle = subtitleColor;

            const lines = getWrappedLines(ctx, currentText, canvas.width * 0.85);
            const lineHeight = 100;
            const totalHeight = lines.length * lineHeight;
            const startY = (canvas.height - totalHeight) / 2;

            lines.forEach((line, i) => {
                const y = startY + (i * lineHeight);
                
                // Black Box Behind Text for Max Contrast
                const textMetrics = ctx.measureText(line);
                const boxWidth = textMetrics.width + 40;
                const boxHeight = lineHeight - 10;
                
                ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
                ctx.fillRect((canvas.width - boxWidth) / 2, y - boxHeight / 2, boxWidth, boxHeight);

                // Outline & Fill
                ctx.strokeText(line, canvas.width / 2, y);
                ctx.fillStyle = subtitleColor;
                ctx.fillText(line, canvas.width / 2, y);
            });
        }

        animationId = requestAnimationFrame(renderFrame);
    };
    renderFrame();

    // Audio Sequence Runner
    const runSequence = async () => {
        for (let i = 0; i < segments.length; i++) {
            const segment = segments[i];
            onProgress(Math.round(((i) / segments.length) * 100));
            
            currentText = segment.text;

            if (segment.audioBuffer) {
                const source = recAudioCtx.createBufferSource();
                source.buffer = segment.audioBuffer;
                source.connect(dest);
                source.start();
                
                // Wait for audio duration + small pause
                const durationMs = segment.audioBuffer.duration * 1000;
                await new Promise(r => setTimeout(r, durationMs + 180)); 
            } else {
                await new Promise(r => setTimeout(r, 2000));
            }
        }
        
        onProgress(100);
        cancelAnimationFrame(animationId);
        recorder.stop();
    };

    runSequence().catch(err => {
        cancelAnimationFrame(animationId);
        recorder.stop();
        reject(err);
    });
  });
}

