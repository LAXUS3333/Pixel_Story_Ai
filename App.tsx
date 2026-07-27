import React, { useState } from 'react';
import { generateScript, generateSpeechSegment } from './services/geminiService';
import { StorySegment, ProcessingState, VoiceOption, SubtitleStyle } from './types';
import { ReelPlayer } from './components/ReelPlayer';
import { PixelButton } from './components/PixelButton';
import { BACKGROUND_PRESETS } from './components/YouTubeBackground';
import { playPixelSound } from './utils/retroSound';
import { Sparkles, Gamepad2, Mic, Film, Type as TypeIcon, RefreshCw, Upload, Film as VideoIcon, Tv, Cpu } from 'lucide-react';

const PRESET_STORIES = [
  {
    id: 'arcade2099',
    title: '🕹️ 2099 Arcade',
    text: "In the year 2099, the last arcade machine flickered to life. A boy touched the joystick, and suddenly, the pixelated world around him dissolved. He wasn't playing the game anymore. The game was playing him."
  },
  {
    id: 'dungeon',
    title: '⚔️ Dungeon Glitch',
    text: "Deep in level 99 of the retro dungeon, the final boss dropped a mysterious glowing golden key. As the warrior turned the key, the entire reality unraveled into glowing 8-bit code, revealing the true level beyond max level."
  },
  {
    id: 'cyberpunk',
    title: '🌃 Cyber Heist',
    text: "The neon rain slicked the streets of Neo-Tokyo. Hackers breached the central vault, only to find an ancient floppy disk containing consciousness data from 1984. The AI spoke one word: WAKE UP."
  },
  {
    id: 'space',
    title: '🚀 Deep Space',
    text: "Outside the observation deck, a cluster of vibrant nebula clouds pulsed in rhythmic 8-bit waves. Astronaut Maya received a distress signal originating from a planet that didn't exist on stellar maps 5 minutes ago."
  }
];

const VOICE_OPTIONS: { id: VoiceOption; name: string; desc: string }[] = [
  { id: 'Kore', name: 'Kore (Storyteller)', desc: 'Clear, engaging narrative voice' },
  { id: 'Puck', name: 'Puck (Energetic)', desc: 'Dynamic, fast-paced voice' },
  { id: 'Fenrir', name: 'Fenrir (Dramatic)', desc: 'Deep, mysterious tone' },
  { id: 'Zephyr', name: 'Zephyr (Smooth)', desc: 'Calm, steady voice' },
  { id: 'Charon', name: 'Charon (Deep)', desc: 'Low, resonant voice' },
];

export default function App() {
  const [storyText, setStoryText] = useState(PRESET_STORIES[0].text);
  const [selectedVoice, setSelectedVoice] = useState<VoiceOption>('Kore');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('minecraft');
  const [backgroundVideoUrl, setBackgroundVideoUrl] = useState<string | null>(null);
  
  const [subtitleStyle, setSubtitleStyle] = useState<SubtitleStyle>({
    textColor: 'yellow',
    boxBackground: true,
    fontSize: 'md',
    crtFilter: true
  });

  const [segments, setSegments] = useState<StorySegment[]>([]);
  const [processingState, setProcessingState] = useState<ProcessingState>({ status: 'idle', progress: 0 });

  const handleVideoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setBackgroundVideoUrl(url);
      playPixelSound('blip');
    }
  };

  const handleProcessStory = async () => {
    if (!storyText.trim()) return;
    
    playPixelSound('start');
    setProcessingState({ status: 'generating_script', progress: 10, message: 'Gemini 3.6 Flash parsing subtitle segments...' });
    
    try {
      // 1. Generate Script
      const scriptLines = await generateScript(storyText);
      setProcessingState({ status: 'synthesizing_audio', progress: 25, message: 'Gemini 3.1 TTS synthesizing voice narration...' });
      
      // 2. Synthesize Audio for each line
      const processedSegments: StorySegment[] = [];
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      let failedCount = 0;

      for (let i = 0; i < scriptLines.length; i++) {
         const line = scriptLines[i];
         const buffer = await generateSpeechSegment(line, audioContext, selectedVoice);
         processedSegments.push({ text: line, audioBuffer: buffer });
         
         // Small pacing delay between TTS API requests to avoid rate limits
         await new Promise((r) => setTimeout(r, 200));

         const progress = 25 + Math.floor(((i + 1) / scriptLines.length) * 75);
         setProcessingState({ 
           status: 'synthesizing_audio', 
           progress: Math.min(progress, 99),
           message: `Synthesizing audio segment ${i + 1} of ${scriptLines.length}...`
         });
      }

      if (processedSegments.length === 0) {
        throw new Error("Failed to generate voice narration segments. Please try again.");
      }

      setSegments(processedSegments);
      setProcessingState({ status: 'ready', progress: 100 });
      playPixelSound('success');
      audioContext.close();

    } catch (error: any) {
      console.error(error);
      playPixelSound('error');
      setProcessingState({ 
        status: 'error', 
        progress: 0, 
        message: error?.message || "Failed to generate reel. Please check your text or try again." 
      });
    }
  };

  const reset = () => {
    playPixelSound('blip');
    setProcessingState({ status: 'idle', progress: 0 });
    setSegments([]);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center selection:bg-emerald-500 selection:text-black">
      
      {/* Top Banner / Arcade Header */}
      <header className="w-full bg-gray-900 border-b-4 border-emerald-400 py-4 px-6 mb-6 shadow-[0_4px_20px_rgba(74,222,128,0.2)]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded bg-emerald-400 text-black flex items-center justify-center font-pixel text-2xl font-bold shadow-[2px_2px_0px_#000]">
              <Gamepad2 className="w-6 h-6 text-black" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-pixel text-emerald-400 tracking-wider pixel-text-glow">
                PIXEL.REEL_AI
              </h1>
              <p className="text-xs text-gray-400 font-mono">RETRO STORY TELLER & SHORT VIDEO GENERATOR</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-pixel">
            <div className="flex items-center gap-2 bg-gray-800 border border-gray-700 px-3 py-1.5 rounded">
              <Cpu className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span className="text-gray-300">SERVER: ONLINE</span>
            </div>
            <div className="flex items-center gap-2 bg-gray-800 border border-gray-700 px-3 py-1.5 rounded">
              <Tv className="w-4 h-4 text-pink-400" />
              <span className="text-gray-300">VOICE: {selectedVoice}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="w-full max-w-7xl px-4 pb-12 flex flex-col lg:flex-row gap-8 items-start justify-center">
        
        {/* Left Panel: Studio Control & Inputs */}
        <div className="w-full lg:w-3/5 flex flex-col gap-6">
          
          {processingState.status === 'idle' && (
            <div className="bg-gray-900 border-4 border-gray-100 p-5 md:p-6 shadow-[8px_8px_0px_0px_#4ade80] rounded-none">
              
              {/* Preset Story Selectors */}
              <div className="mb-5">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xl font-pixel text-pink-400 uppercase tracking-wider flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-pink-400" /> CHOOSE SAMPLE STORY
                  </label>
                  <span className="text-xs text-gray-400 font-mono">OR TYPE CUSTOM BELOW</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PRESET_STORIES.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => {
                        setStoryText(preset.text);
                        playPixelSound('blip');
                      }}
                      className={`text-xs font-pixel p-2 border-2 text-left transition-all cursor-pointer ${
                        storyText === preset.text 
                          ? 'border-emerald-400 bg-emerald-950/60 text-emerald-300 shadow-[2px_2px_0px_#4ade80]' 
                          : 'border-gray-700 bg-gray-800 hover:bg-gray-750 text-gray-300'
                      }`}
                    >
                      {preset.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* Story Textarea */}
              <div className="mb-5">
                <label className="block text-xl font-pixel text-emerald-400 mb-2 uppercase tracking-wider">
                  INPUT STORY TEXT
                </label>
                <textarea
                  className="w-full h-40 bg-slate-950 border-2 border-gray-700 p-4 text-lg md:text-xl text-emerald-300 focus:border-emerald-400 focus:outline-none resize-none font-pixel leading-relaxed placeholder:text-gray-600 rounded-none shadow-inner"
                  placeholder="Type or paste your short story, riddle, or creepypasta here..."
                  value={storyText}
                  onChange={(e) => setStoryText(e.target.value)}
                />
                <div className="flex justify-end text-xs text-gray-500 font-mono mt-1">
                  CHARS: {storyText.length}
                </div>
              </div>

              {/* Voice Selector */}
              <div className="mb-5 border-t-2 border-gray-800 pt-4">
                <label className="text-xl font-pixel text-amber-300 mb-2 uppercase tracking-wider flex items-center gap-2">
                  <Mic className="w-5 h-5 text-amber-300" /> SELECT AI VOICE NARRATOR
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
                  {VOICE_OPTIONS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVoice(v.id);
                        playPixelSound('blip');
                      }}
                      className={`p-2.5 border-2 text-left transition cursor-pointer font-pixel ${
                        selectedVoice === v.id
                          ? 'border-amber-300 bg-amber-950/40 text-amber-200 shadow-[2px_2px_0px_#facc15]'
                          : 'border-gray-700 bg-gray-800 hover:bg-gray-750 text-gray-400'
                      }`}
                    >
                      <div className="text-base font-bold">{v.name}</div>
                      <div className="text-[10px] font-mono text-gray-400 leading-tight mt-0.5">{v.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Gameplay Preset & Video Upload */}
              <div className="mb-5 border-t-2 border-gray-800 pt-4">
                <label className="text-xl font-pixel text-cyan-300 mb-2 uppercase tracking-wider flex items-center gap-2">
                  <Film className="w-5 h-5 text-cyan-300" /> BACKGROUND GAMEPLAY VIDEO
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-3">
                  {BACKGROUND_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedPresetId(p.id);
                        setBackgroundVideoUrl(null);
                        playPixelSound('blip');
                      }}
                      className={`p-2 border-2 text-left transition cursor-pointer font-pixel ${
                        selectedPresetId === p.id && !backgroundVideoUrl
                          ? 'border-cyan-300 bg-cyan-950/40 text-cyan-200 shadow-[2px_2px_0px_#38bdf8]'
                          : 'border-gray-700 bg-gray-800 hover:bg-gray-750 text-gray-400'
                      }`}
                    >
                      <div className="text-sm font-bold truncate">{p.name}</div>
                      <div className="text-[10px] font-mono text-gray-400 truncate mt-0.5">{p.desc}</div>
                    </button>
                  ))}
                </div>

                {/* Custom File Upload Option */}
                <div className="mt-3">
                  <label className="cursor-pointer bg-gray-800 border-2 border-dashed border-gray-600 px-4 py-3 hover:border-emerald-400 hover:bg-gray-750 transition w-full flex items-center justify-center gap-2 group">
                    <Upload className="w-5 h-5 text-gray-400 group-hover:text-emerald-400" />
                    <span className="text-gray-300 group-hover:text-emerald-300 font-pixel text-base uppercase">
                      {backgroundVideoUrl ? "CUSTOM MP4 LOADED (CLICK TO CHANGE)" : "OR UPLOAD YOUR OWN .MP4 FILE"}
                    </span>
                    <input 
                      type="file" 
                      accept="video/*" 
                      className="hidden" 
                      onChange={handleVideoUpload}
                    />
                  </label>
                  {backgroundVideoUrl && (
                    <p className="text-xs text-emerald-400 mt-1.5 font-mono">
                      &gt; CUSTOM_VIDEO_ATTACHED_SUCCESSFULLY
                    </p>
                  )}
                </div>
              </div>

              {/* Subtitle Customization */}
              <div className="mb-6 border-t-2 border-gray-800 pt-4">
                <label className="text-xl font-pixel text-pink-400 mb-2 uppercase tracking-wider flex items-center gap-2">
                  <TypeIcon className="w-5 h-5 text-pink-400" /> SUBTITLE STYLING
                </label>
                
                <div className="flex flex-wrap items-center gap-4 mt-2">
                  <div>
                    <span className="text-xs font-pixel text-gray-400 block mb-1">COLOR:</span>
                    <div className="flex gap-1.5">
                      {(['yellow', 'green', 'pink', 'cyan', 'white'] as const).map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => {
                            setSubtitleStyle(s => ({ ...s, textColor: color }));
                            playPixelSound('blip');
                          }}
                          className={`w-7 h-7 border-2 cursor-pointer transition ${
                            subtitleStyle.textColor === color ? 'border-white scale-110 shadow-md' : 'border-gray-700 opacity-60'
                          }`}
                          style={{
                            backgroundColor: {
                              yellow: '#fde047',
                              green: '#4ade80',
                              pink: '#f472b6',
                              cyan: '#38bdf8',
                              white: '#ffffff',
                            }[color]
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-xs font-pixel text-gray-400 block mb-1">BOX BACKDROP:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSubtitleStyle(s => ({ ...s, boxBackground: !s.boxBackground }));
                        playPixelSound('blip');
                      }}
                      className={`px-3 py-1 font-pixel text-sm border-2 cursor-pointer ${
                        subtitleStyle.boxBackground 
                          ? 'border-emerald-400 bg-emerald-950 text-emerald-300' 
                          : 'border-gray-700 bg-gray-800 text-gray-400'
                      }`}
                    >
                      {subtitleStyle.boxBackground ? "ON" : "OFF"}
                    </button>
                  </div>

                  <div>
                    <span className="text-xs font-pixel text-gray-400 block mb-1">CRT SCANLINES:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSubtitleStyle(s => ({ ...s, crtFilter: !s.crtFilter }));
                        playPixelSound('blip');
                      }}
                      className={`px-3 py-1 font-pixel text-sm border-2 cursor-pointer ${
                        subtitleStyle.crtFilter 
                          ? 'border-pink-400 bg-pink-950 text-pink-300' 
                          : 'border-gray-700 bg-gray-800 text-gray-400'
                      }`}
                    >
                      {subtitleStyle.crtFilter ? "ON" : "OFF"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex justify-end pt-2">
                 <PixelButton 
                   onClick={handleProcessStory} 
                   disabled={!storyText.trim()}
                   variant="primary"
                   className="w-full sm:w-auto px-8 py-3.5 text-2xl"
                 >
                   <Sparkles className="w-6 h-6" /> GENERATE REEL
                 </PixelButton>
              </div>
            </div>
          )}

          {/* Processing / Progress State */}
          {processingState.status !== 'idle' && processingState.status !== 'ready' && (
             <div className="bg-gray-900 border-4 border-gray-100 p-8 shadow-[8px_8px_0px_0px_#f472b6] text-center min-h-[420px] flex flex-col justify-center items-center">
                <div className="w-16 h-16 border-4 border-t-emerald-400 border-r-transparent border-b-pink-400 border-l-transparent rounded-full animate-spin mb-6" />
                <h3 className="text-3xl font-pixel mb-2 text-emerald-400 animate-pulse">
                  {processingState.status === 'generating_script' ? 'PARSING SUBTITLES...' : 'SYNTHESIZING AUDIO...'}
                </h3>
                <p className="text-gray-300 font-mono text-sm mb-6 max-w-md">{processingState.message || 'Processing story parameters...'}</p>
                
                {/* Progress Bar */}
                <div className="w-full max-w-md h-8 border-2 border-white bg-black p-1">
                  <div 
                    className="h-full bg-pink-500 transition-all duration-300 shadow-[0_0_10px_#f472b6]"
                    style={{ width: `${processingState.progress}%` }}
                  />
                </div>
                <p className="mt-2 text-right w-full max-w-md font-pixel text-xl text-pink-400">{processingState.progress}%</p>

                {processingState.status === 'error' && (
                   <div className="mt-8 bg-rose-950/80 border-2 border-rose-500 p-4 max-w-md">
                     <p className="text-rose-300 font-pixel text-xl mb-3">ERROR DETECTED</p>
                     <p className="text-xs font-mono text-gray-300 mb-4">{processingState.message}</p>
                     <PixelButton onClick={reset} variant="danger">RETRY GENERATION</PixelButton>
                   </div>
                )}
             </div>
          )}

          {/* Ready Confirmation */}
          {processingState.status === 'ready' && (
             <div className="bg-gray-900 border-2 border-emerald-400 p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
                  <p className="text-emerald-400 font-pixel text-2xl">REEL GENERATED SUCCESSFULLY!</p>
                </div>
                <p className="text-sm font-mono text-gray-300 mb-6">
                  {segments.length} narration audio tracks synthesized. Press play on the right monitor to preview or download!
                </p>
                <div className="flex flex-wrap gap-3">
                  <PixelButton onClick={reset} variant="secondary">
                    <RefreshCw className="w-4 h-4" /> CREATE ANOTHER REEL
                  </PixelButton>
                </div>
             </div>
           )}

        </div>

        {/* Right Panel: Arcade CRT Player */}
        <div className="w-full lg:w-2/5 flex flex-col items-center sticky top-6">
          <div className="w-full max-w-md">
            <div className="text-center mb-2 font-pixel text-gray-400 text-sm tracking-wider flex items-center justify-center gap-2">
              <VideoIcon className="w-4 h-4 text-emerald-400" /> PREVIEW MONITOR
            </div>

            {processingState.status === 'ready' ? (
              <ReelPlayer 
                segments={segments} 
                onReset={reset} 
                backgroundVideoUrl={backgroundVideoUrl}
                selectedPresetId={selectedPresetId}
                subtitleStyle={subtitleStyle}
              />
            ) : (
              <div className="w-full aspect-[9/16] border-4 border-gray-700 bg-slate-950 flex flex-col items-center justify-center p-8 relative rounded-lg shadow-2xl overflow-hidden">
                 {/* Show background preview if uploaded or preset */}
                 <div className="z-10 flex flex-col items-center text-center">
                   <div className="w-16 h-16 rounded-full bg-gray-900 border-2 border-gray-700 flex items-center justify-center text-gray-500 font-pixel text-3xl mb-4">
                     ?
                   </div>
                   <p className="text-gray-400 font-pixel text-2xl mb-1">STANDBY MODE</p>
                   <p className="text-xs text-gray-500 font-mono">ENTER STORY &amp; CLICK GENERATE REEL</p>
                 </div>
              </div>
            )}
          </div>
        </div>

      </main>

    </div>
  );
}

