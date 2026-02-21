import React, { useState, useEffect, useMemo } from 'react';
import { HexColorPicker } from 'react-colorful';
import { 
  Copy, 
  Check, 
  RefreshCw, 
  Download, 
  Palette as PaletteIcon, 
  Eye, 
  Info,
  ExternalLink,
  Github,
  Moon,
  Sun,
  Zap,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import chroma from 'chroma-js';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { GoogleGenAI } from "@google/genai";
import { getHarmonies, getContrastRatio, getWCAGStatus, getBestContrastText, getGradient, type ColorHarmony } from './utils/colors';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const HARMONY_LABELS: Record<ColorHarmony, string> = {
  monochromatic: 'Monochromatic',
  analogous: 'Analogous',
  complementary: 'Complementary',
  triadic: 'Triadic',
  tetradic: 'Tetradic',
};

export default function App() {
  const [baseColor, setBaseColor] = useState('#6366f1');
  const [secondColor, setSecondColor] = useState('#ec4899');
  const [copiedColor, setCopiedColor] = useState<string | null>(null);
  const [activeHarmony, setActiveHarmony] = useState<ColorHarmony>('analogous');
  const [aiInfo, setAiInfo] = useState<{ name: string; mood: string } | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [gradientSteps, setGradientSteps] = useState(5);

  const harmonies = useMemo(() => getHarmonies(baseColor), [baseColor]);
  const gradient = useMemo(() => getGradient(baseColor, secondColor, gradientSteps), [baseColor, secondColor, gradientSteps]);
  const contrastWithWhite = useMemo(() => getContrastRatio(baseColor, '#FFFFFF'), [baseColor]);
  const contrastWithBlack = useMemo(() => getContrastRatio(baseColor, '#000000'), [baseColor]);
  const wcagWhite = useMemo(() => getWCAGStatus(contrastWithWhite), [contrastWithWhite]);
  const wcagBlack = useMemo(() => getWCAGStatus(contrastWithBlack), [contrastWithBlack]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAiInfo(baseColor);
    }, 1000);
    return () => clearTimeout(timer);
  }, [baseColor]);

  const fetchAiInfo = async (color: string) => {
    setIsAiLoading(true);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Given the hex color ${color}, provide a creative name for it and a 3-5 word description of the mood it evokes. Return only a JSON object like {"name": "...", "mood": "..."}.`,
        config: { responseMimeType: "application/json" }
      });
      const data = JSON.parse(response.text || '{}');
      setAiInfo(data);
    } catch (error) {
      console.error("AI Error:", error);
    } finally {
      setIsAiLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedColor(text);
    setTimeout(() => setCopiedColor(null), 2000);
  };

  const exportAsCSS = () => {
    const palette = harmonies[activeHarmony];
    const css = palette.map((c, i) => `--color-${activeHarmony}-${i + 1}: ${c};`).join('\n');
    const gradientCss = `background: linear-gradient(90deg, ${baseColor}, ${secondColor});`;
    const fullContent = `/* Palette */\n${css}\n\n/* Gradient */\n${gradientCss}`;
    const blob = new Blob([fullContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `huecraft-export.css`;
    a.click();
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#111827] font-sans selection:bg-indigo-100">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <Zap className="text-white w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">HueCraft</h1>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => {
                setBaseColor(chroma.random().hex());
                setSecondColor(chroma.random().hex());
              }}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              title="Random Colors"
            >
              <RefreshCw className="w-5 h-5 text-gray-600" />
            </button>
            <button 
              onClick={exportAsCSS}
              className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-all text-sm font-medium"
            >
              <Download className="w-4 h-4" />
              Export CSS
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Pickers & Info */}
          <div className="lg:col-span-4 space-y-8">
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                <PaletteIcon className="w-4 h-4" />
                Color Selection
              </h2>
              <div className="space-y-8">
                {/* Primary Color */}
                <div className="space-y-4">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Primary Color</label>
                  <div className="custom-picker">
                    <HexColorPicker color={baseColor} onChange={setBaseColor} className="!w-full" />
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
                    <div 
                      className="w-10 h-10 rounded-lg shadow-inner flex-shrink-0"
                      style={{ backgroundColor: baseColor }}
                    />
                    <input 
                      type="text" 
                      value={baseColor.toUpperCase()} 
                      onChange={(e) => {
                        if (chroma.valid(e.target.value)) setBaseColor(e.target.value);
                      }}
                      className="bg-transparent font-mono text-base font-semibold w-full focus:outline-none"
                    />
                    <button 
                      onClick={() => copyToClipboard(baseColor)}
                      className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
                    >
                      {copiedColor === baseColor ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4 text-gray-400" />}
                    </button>
                  </div>
                </div>

                {/* Secondary Color */}
                <div className="space-y-4">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Secondary Color (for Gradients)</label>
                  <div className="custom-picker">
                    <HexColorPicker color={secondColor} onChange={setSecondColor} className="!w-full" />
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200">
                    <div 
                      className="w-10 h-10 rounded-lg shadow-inner flex-shrink-0"
                      style={{ backgroundColor: secondColor }}
                    />
                    <input 
                      type="text" 
                      value={secondColor.toUpperCase()} 
                      onChange={(e) => {
                        if (chroma.valid(e.target.value)) setSecondColor(e.target.value);
                      }}
                      className="bg-transparent font-mono text-base font-semibold w-full focus:outline-none"
                    />
                    <button 
                      onClick={() => copyToClipboard(secondColor)}
                      className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
                    >
                      {copiedColor === secondColor ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4 text-gray-400" />}
                    </button>
                  </div>
                </div>

                {/* AI Insights */}
                <div className="pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-indigo-500" />
                    <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest">AI Insights (Primary)</span>
                  </div>
                  {isAiLoading ? (
                    <div className="h-12 flex items-center gap-2 animate-pulse">
                      <div className="w-24 h-4 bg-gray-100 rounded" />
                      <div className="w-32 h-4 bg-gray-100 rounded" />
                    </div>
                  ) : aiInfo ? (
                    <div className="space-y-1">
                      <p className="text-lg font-bold text-gray-900">{aiInfo.name}</p>
                      <p className="text-sm text-gray-500 italic">"{aiInfo.mood}"</p>
                    </div>
                  ) : null}
                </div>
              </div>
            </section>

            <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Eye className="w-4 h-4" />
                Accessibility (Primary)
              </h2>
              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-gray-100 bg-gray-50">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Contrast with White</span>
                    <span className={cn(
                      "text-xs px-2 py-0.5 rounded-full font-bold",
                      wcagWhite.AA_Normal ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    )}>
                      {contrastWithWhite.toFixed(2)}:1
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <WCAGBadge label="AA Normal" pass={wcagWhite.AA_Normal} />
                    <WCAGBadge label="AA Large" pass={wcagWhite.AA_Large} />
                    <WCAGBadge label="AAA Normal" pass={wcagWhite.AAA_Normal} />
                    <WCAGBadge label="AAA Large" pass={wcagWhite.AAA_Large} />
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-gray-100 bg-gray-900 text-white">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Contrast with Black</span>
                    <span className={cn(
                      "text-xs px-2 py-0.5 rounded-full font-bold",
                      wcagBlack.AA_Normal ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    )}>
                      {contrastWithBlack.toFixed(2)}:1
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <WCAGBadge label="AA Normal" pass={wcagBlack.AA_Normal} isDark />
                    <WCAGBadge label="AA Large" pass={wcagBlack.AA_Large} isDark />
                    <WCAGBadge label="AAA Normal" pass={wcagBlack.AAA_Normal} isDark />
                    <WCAGBadge label="AAA Large" pass={wcagBlack.AAA_Large} isDark />
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Harmonies & Gradients */}
          <div className="lg:col-span-8 space-y-8">
            {/* Harmonies Section */}
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                  <PaletteIcon className="w-4 h-4" />
                  Color Harmonies
                </h2>
                <div className="flex flex-wrap gap-1 bg-gray-100 p-1 rounded-xl">
                  {(Object.keys(HARMONY_LABELS) as ColorHarmony[]).map((h) => (
                    <button
                      key={h}
                      onClick={() => setActiveHarmony(h)}
                      className={cn(
                        "px-3 py-1.5 text-xs font-medium rounded-lg transition-all",
                        activeHarmony === h ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                      )}
                    >
                      {HARMONY_LABELS[h]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
                <AnimatePresence mode="wait">
                  {harmonies[activeHarmony].map((color, idx) => (
                    <motion.div
                      key={`${activeHarmony}-${color}-${idx}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: idx * 0.05 }}
                      className="group relative"
                    >
                      <div 
                        className="h-32 rounded-2xl shadow-sm border border-black/5 cursor-pointer overflow-hidden"
                        style={{ backgroundColor: color }}
                        onClick={() => copyToClipboard(color)}
                      >
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                          <Copy className={cn(
                            "w-6 h-6 opacity-0 group-hover:opacity-100 transition-opacity",
                            chroma(color).luminance() > 0.5 ? "text-black" : "text-white"
                          )} />
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between px-1">
                        <span className="font-mono text-xs font-bold text-gray-700 uppercase">{color}</span>
                        {copiedColor === color && (
                          <span className="text-[10px] font-bold text-green-600 uppercase">Copied!</span>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </section>

            {/* Gradient Section */}
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  Gradient Generator
                </h2>
                <div className="flex items-center gap-4">
                  <label className="text-xs font-bold text-gray-400 uppercase">Steps</label>
                  <input 
                    type="range" 
                    min="2" 
                    max="10" 
                    value={gradientSteps} 
                    onChange={(e) => setGradientSteps(parseInt(e.target.value))}
                    className="w-24 accent-indigo-600"
                  />
                  <span className="text-xs font-bold text-gray-700">{gradientSteps}</span>
                </div>
              </div>

              <div className="space-y-6">
                {/* Visual Gradient Bar */}
                <div 
                  className="h-24 rounded-2xl shadow-inner border border-black/5"
                  style={{ background: `linear-gradient(90deg, ${baseColor}, ${secondColor})` }}
                />

                {/* Gradient Steps */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-10 gap-2">
                  {gradient.map((color, idx) => (
                    <div key={`gradient-${idx}`} className="space-y-2">
                      <div 
                        className="h-16 rounded-xl border border-black/5 cursor-pointer hover:scale-105 transition-transform"
                        style={{ backgroundColor: color }}
                        onClick={() => copyToClipboard(color)}
                      />
                      <div className="text-[10px] font-mono font-bold text-center text-gray-500 uppercase">{color}</div>
                    </div>
                  ))}
                </div>

                {/* CSS Snippet */}
                <div className="p-4 bg-gray-900 rounded-xl relative group">
                  <div className="text-xs font-bold text-indigo-400 uppercase mb-2">CSS Gradient</div>
                  <code className="text-xs text-white font-mono break-all">
                    background: linear-gradient(90deg, {baseColor}, {secondColor});
                  </code>
                  <button 
                    onClick={() => copyToClipboard(`background: linear-gradient(90deg, ${baseColor}, ${secondColor});`)}
                    className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                  >
                    <Copy className="w-4 h-4 text-white" />
                  </button>
                </div>
              </div>
            </section>

            {/* Live Preview Section */}
            <section className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-6 flex items-center gap-2">
                <Eye className="w-4 h-4" />
                Live Preview
              </h2>
              
              <div className="space-y-8">
                {/* Card Preview */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="rounded-2xl border border-gray-200 overflow-hidden bg-white">
                    <div className="h-32" style={{ background: `linear-gradient(135deg, ${baseColor}, ${secondColor})` }} />
                    <div className="p-6">
                      <h3 className="text-lg font-bold mb-2">Gradient Header</h3>
                      <p className="text-gray-600 text-sm mb-4">
                        Gradients add depth and modern flair to UI components like headers and cards.
                      </p>
                      <button 
                        className="px-4 py-2 rounded-lg text-sm font-semibold transition-all shadow-lg"
                        style={{ 
                          background: `linear-gradient(90deg, ${baseColor}, ${secondColor})`,
                          color: '#FFFFFF'
                        }}
                      >
                        Gradient Button
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl p-6 flex flex-col justify-between shadow-xl" style={{ background: `linear-gradient(45deg, ${baseColor}, ${secondColor})` }}>
                    <div>
                      <h3 className="text-xl font-bold mb-2 text-white">
                        Immersive Background
                      </h3>
                      <p className="text-sm text-white/80">
                        Using gradients as full backgrounds can create a very strong brand identity.
                      </p>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md border border-white/30" />
                      <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/20" />
                    </div>
                  </div>
                </div>

                {/* Typography Preview */}
                <div className="p-6 rounded-2xl bg-gray-50 border border-gray-100">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Typography</h4>
                  <div className="space-y-4">
                    <h1 className="text-4xl font-extrabold tracking-tight" style={{ 
                      background: `linear-gradient(90deg, ${baseColor}, ${secondColor})`,
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent'
                    }}>
                      Gradient Text Effect
                    </h1>
                    <p className="text-lg leading-relaxed text-gray-700">
                      You can even apply gradients to text for a striking visual impact on hero sections.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-gray-200 mt-12">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-indigo-600" />
            <span className="font-bold text-gray-900">HueCraft</span>
            <span className="text-gray-400 text-sm">© 2026 Professional Color Tools</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#" className="text-gray-500 hover:text-gray-900 transition-colors"><Github className="w-5 h-5" /></a>
            <a href="#" className="text-gray-500 hover:text-gray-900 text-sm font-medium">Documentation</a>
            <a href="#" className="text-gray-500 hover:text-gray-900 text-sm font-medium">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function WCAGBadge({ label, pass, isDark }: { label: string; pass: boolean; isDark?: boolean }) {
  return (
    <div className={cn(
      "flex items-center justify-between px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider",
      pass 
        ? (isDark ? "bg-green-500/20 text-green-400" : "bg-green-100 text-green-700") 
        : (isDark ? "bg-red-500/20 text-red-400" : "bg-red-100 text-red-700")
    )}>
      <span>{label}</span>
      {pass ? <Check className="w-3 h-3" /> : <Zap className="w-3 h-3" />}
    </div>
  );
}
