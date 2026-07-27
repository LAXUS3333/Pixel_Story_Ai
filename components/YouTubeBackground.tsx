import React, { useRef, useEffect } from 'react';

export const BACKGROUND_PRESETS = [
  { id: 'minecraft', name: 'Minecraft Parkour', type: 'youtube', youtubeId: 'n_Dv4JMiw0U', desc: 'Satisfying parkour gameplay' },
  { id: 'subway', name: 'Subway Runner', type: 'youtube', youtubeId: 'u7kdVe8q5zs', desc: 'Classic endless runner' },
  { id: 'synthwave', name: 'Synthwave Highway', type: 'youtube', youtubeId: '4xDzrJKXOOY', desc: 'Neon 80s grid drive' },
  { id: 'pixelart', name: 'Pixel Cyber City', type: 'youtube', youtubeId: 'L_LUpnjgPso', desc: 'Atmospheric pixel metropolis' },
];

interface BackgroundLayerProps {
  isPlaying: boolean;
  customVideoUrl?: string | null;
  selectedPresetId?: string;
  crtFilter?: boolean;
}

export const BackgroundLayer: React.FC<BackgroundLayerProps> = ({ 
  isPlaying, 
  customVideoUrl, 
  selectedPresetId = 'minecraft',
  crtFilter = true
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (customVideoUrl && videoRef.current) {
      if (isPlaying) {
        videoRef.current.play().catch(e => console.log("Autoplay prevented:", e));
      } else {
        videoRef.current.pause();
      }
    }
  }, [isPlaying, customVideoUrl]);

  const preset = BACKGROUND_PRESETS.find(p => p.id === selectedPresetId) || BACKGROUND_PRESETS[0];

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none z-0 bg-black">
      {customVideoUrl ? (
        <video
          ref={videoRef}
          src={customVideoUrl}
          loop
          muted
          playsInline
          className="w-full h-full object-cover opacity-70"
        />
      ) : (
        <div className="w-[300%] h-[300%] -translate-x-1/3 -translate-y-1/3 relative opacity-75">
          <iframe
            src={`https://www.youtube.com/embed/${preset.youtubeId}?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&loop=1&playlist=${preset.youtubeId}&playsinline=1&modestbranding=1&start=60`}
            className="w-full h-full object-cover"
            style={{ pointerEvents: 'none' }}
            allow="autoplay; encrypted-media"
            title="Background Gameplay"
          />
        </div>
      )}

      {/* Retro CRT Scanlines & Vignette */}
      {crtFilter && <div className="absolute inset-0 crt-scanlines z-10 opacity-80" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/60 z-10" />
    </div>
  );
};

