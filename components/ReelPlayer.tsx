import React, { useEffect, useRef, useState, useCallback } from 'react';
import { StorySegment, SubtitleStyle } from '../types';
import { BackgroundLayer } from './YouTubeBackground';
import { PixelButton } from './PixelButton';
import { exportReelToVideo } from '../utils/videoExporter';
import { playPixelSound } from '../utils/retroSound';
import { Play, RotateCcw, Download, Volume2, VolumeX, Pause, Sparkles, ArrowLeft } from 'lucide-react';

interface ReelPlayerProps {
  segments: StorySegment[];
  onReset: () => void;
  backgroundVideoUrl?: string | null;
  selectedPresetId?: string;
  subtitleStyle?: SubtitleStyle;
}

export const ReelPlayer: React.FC<ReelPlayerProps> = ({ 
  segments, 
  onReset, 
  backgroundVideoUrl,
  selectedPresetId = 'minecraft',
  subtitleStyle = { textColor: 'yellow', boxBackground: true, fontSize: 'md', crtFilter: true }
}) => {
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  
  // Export State
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const timeoutRef = useRef<number | null>(null);

  // Initialize AudioContext
  useEffect(() => {
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    return () => {
      if (audioContextRef.current?.state !== 'closed') {
        audioContextRef.current?.close();
      }
    };
  }, []);

  const playSegment = useCallback((index: number) => {
    if (index >= segments.length) {
      setIsFinished(true);
      setIsPlaying(false);
      playPixelSound('success');
      setCurrentSegmentIndex(segments.length - 1);
      return;
    }

    const ctx = audioContextRef.current;
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();

    const segment = segments[index];
    if (!segment.audioBuffer) {
      playSegment(index + 1);
      return;
    }

    setCurrentSegmentIndex(index);

    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.stop(); } catch {}
    }

    const source = ctx.createBufferSource();
    source.buffer = segment.audioBuffer;

    if (!isMuted) {
      source.connect(ctx.destination);
    }
    
    source.onended = () => {
       timeoutRef.current = window.setTimeout(() => {
         playSegment(index + 1);
       }, 150); 
    };

    sourceNodeRef.current = source;
    source.start(0);
  }, [segments, isMuted]);

  const handleStart = () => {
    playPixelSound('start');
    setIsPlaying(true);
    setIsFinished(false);
    playSegment(0);
  };

  const handlePause = () => {
    handleStop();
    setIsPlaying(false);
  };

  const handleStop = () => {
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
      } catch {}
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  };

  const handleReplay = () => {
    handleStop();
    handleStart();
  };

  const toggleMute = () => {
    playPixelSound('blip');
    setIsMuted(!isMuted);
  };
  
  const handleDownload = async () => {
    playPixelSound('start');
    setIsExporting(true);
    setExportProgress(0);
    handleStop();

    const colorHexMap = {
      yellow: '#fde047',
      green: '#4ade80',
      pink: '#f472b6',
      cyan: '#38bdf8',
      white: '#ffffff',
    };

    try {
      const blob = await exportReelToVideo(
        segments, 
        backgroundVideoUrl, 
        colorHexMap[subtitleStyle.textColor] || '#fde047',
        (progress) => {
          setExportProgress(progress);
        }
      );
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pixel-reel-${Date.now()}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      playPixelSound('success');
    } catch (e) {
      console.error("Export failed", e);
      playPixelSound('error');
      alert("Failed to export video.");
    } finally {
      setIsExporting(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      handleStop();
    };
  }, []);

  const textColorClasses = {
    yellow: 'text-amber-300',
    green: 'text-emerald-400',
    pink: 'text-pink-400',
    cyan: 'text-cyan-300',
    white: 'text-white',
  }[subtitleStyle.textColor];

  const fontSizeClasses = {
    sm: 'text-3xl md:text-4xl',
    md: 'text-4xl md:text-5xl',
    lg: 'text-5xl md:text-6xl',
  }[subtitleStyle.fontSize];

  return (
    <div className="relative w-full max-w-sm md:max-w-md mx-auto aspect-[9/16] bg-slate-950 border-4 border-gray-100 rounded-lg shadow-[0_0_25px_rgba(74,222,128,0.3)] overflow-hidden flex flex-col">
      
      {/* Arcade Screen Frame Header */}
      <div className="bg-gray-900 border-b-2 border-gray-700 px-3 py-1.5 flex items-center justify-between text-xs font-pixel z-40">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
          <span className="text-emerald-400 font-bold tracking-wider">PIXEL.REEL 8-BIT</span>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={toggleMute}
            className="p-1 hover:bg-gray-800 text-gray-300 hover:text-white rounded transition"
            title={isMuted ? "Unmute Audio" : "Mute Audio"}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
          <span className="text-gray-400">FPS: 30</span>
        </div>
      </div>

      {/* Background Layer */}
      <BackgroundLayer 
        isPlaying={isPlaying} 
        customVideoUrl={backgroundVideoUrl}
        selectedPresetId={selectedPresetId}
        crtFilter={subtitleStyle.crtFilter}
      />

      {/* Interactive / Overlay Layer */}
      <div className="relative z-30 flex-1 flex flex-col w-full h-full">
        
        {/* Export Overlay */}
        {isExporting && (
           <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-8 z-50">
             <Sparkles className="w-12 h-12 text-emerald-400 animate-spin mb-4" />
             <h3 className="text-2xl text-emerald-400 font-pixel mb-4 animate-pulse">RENDER_REEL_HD.EXE</h3>
             <div className="w-full h-6 border-2 border-white bg-black p-1 mb-2">
                <div 
                  className="h-full bg-pink-500 transition-all duration-200"
                  style={{ width: `${exportProgress}%` }}
                />
             </div>
             <p className="text-gray-300 font-pixel text-lg">{exportProgress}% COMPLETE</p>
             <p className="text-xs text-gray-500 font-mono mt-4">Mixing audio channels & encoding WebM video...</p>
           </div>
        )}
        
        {/* Start Overlay */}
        {!isPlaying && !isFinished && !isExporting && currentSegmentIndex === -1 && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center p-6 backdrop-blur-xs transition-opacity duration-300">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center mb-6 animate-pulse">
              <Play className="w-8 h-8 text-emerald-400 fill-emerald-400 ml-1" />
            </div>
            <h2 className="text-3xl md:text-4xl text-emerald-400 mb-2 font-pixel text-center font-bold tracking-wider pixel-text-glow">
              REEL READY
            </h2>
            <p className="text-gray-300 text-sm font-mono text-center mb-8">
              {segments.length} SUBTITLE SEGMENTS GENERATED
            </p>
            <div className="w-full space-y-3 max-w-xs">
              <PixelButton onClick={handleStart} variant="primary" className="w-full py-3">
                <Play className="w-5 h-5 fill-black" /> START REEL
              </PixelButton>
              <PixelButton onClick={onReset} variant="secondary" className="w-full">
                <ArrowLeft className="w-4 h-4" /> EDIT STORY
              </PixelButton>
            </div>
          </div>
        )}

        {/* Finished Overlay */}
        {isFinished && !isExporting && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 backdrop-blur-xs animate-fadeIn">
            <h2 className="text-3xl md:text-4xl text-pink-400 mb-2 font-pixel text-center font-bold pixel-text-glow-pink">
              GAME OVER!
            </h2>
            <p className="text-emerald-400 text-sm font-pixel text-center mb-6">
              YOUR STORY REEL IS COMPLETE
            </p>
            
            <div className="w-full max-w-xs space-y-3">
              <PixelButton onClick={handleReplay} variant="yellow" className="w-full py-3">
                <RotateCcw className="w-5 h-5" /> REPLAY REEL
              </PixelButton>
              
              <PixelButton onClick={handleDownload} variant="cyan" className="w-full py-3">
                <Download className="w-5 h-5" /> DOWNLOAD MP4/WEBM
              </PixelButton>
              
              <PixelButton onClick={onReset} variant="secondary" className="w-full">
                CREATE NEW STORY
              </PixelButton>
            </div>
          </div>
        )}

        {/* Subtitles Area */}
        {isPlaying && currentSegmentIndex >= 0 && (
           <div className="absolute inset-0 flex items-center justify-center p-4 pointer-events-none">
             <div className="w-full text-center">
               <div 
                 className={`inline-block max-w-[92%] px-4 py-2 font-pixel leading-tight ${fontSizeClasses} ${textColorClasses} pixel-text-stroke transition-all duration-150 transform scale-105 ${
                   subtitleStyle.boxBackground ? 'bg-black/80 border-2 border-white/20 rounded shadow-lg' : ''
                 }`}
               >
                 {segments[currentSegmentIndex]?.text}
               </div>
             </div>
           </div>
        )}

        {/* Floating Controller Overlay when playing */}
        {isPlaying && (
          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 px-4 z-40">
            <button
              onClick={handlePause}
              className="bg-black/80 border border-white/40 text-white p-2 rounded-full hover:bg-gray-800 transition backdrop-blur-xs cursor-pointer active:scale-95"
              title="Pause"
            >
              <Pause className="w-5 h-5" />
            </button>
            <button
              onClick={handleReplay}
              className="bg-black/80 border border-white/40 text-white p-2 rounded-full hover:bg-gray-800 transition backdrop-blur-xs cursor-pointer active:scale-95"
              title="Restart"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>

      {/* Progress Bar */}
      {isPlaying && (
        <div className="absolute top-[37px] left-0 w-full h-2.5 bg-gray-950 z-50 border-b border-black">
           <div 
             className="h-full bg-emerald-400 transition-all duration-100 ease-linear shadow-[0_0_8px_#4ade80]"
             style={{ width: `${((currentSegmentIndex + 1) / segments.length) * 100}%` }}
           />
        </div>
      )}
    </div>
  );
};

