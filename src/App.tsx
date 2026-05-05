/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  Trash2, 
  Download, 
  CheckCircle2, 
  ShieldCheck, 
  Zap, 
  Image as ImageIcon,
  ChevronRight,
  Loader2,
  AlertCircle,
  Eye,
  Menu,
  X
} from 'lucide-react';
import { removeWatermark } from './services/gemini';

// --- Types ---
interface ProcessingState {
  isProcessing: boolean;
  error: string | null;
  progress: number;
}

interface ImageResult {
  original: string;
  processed: string | null;
  name: string;
  type: string;
}

// --- Components ---

const ComparisonSlider = ({ before, after }: { before: string; after: string }) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const position = ((x - rect.left) / rect.width) * 100;
    setSliderPosition(Math.max(0, Math.min(100, position)));
  };

  return (
    <div 
      ref={containerRef}
      className="relative w-full aspect-video rounded-3xl overflow-hidden cursor-ew-resize bg-white border border-slate-200 shadow-2xl"
      onMouseMove={handleMove}
      onTouchMove={handleMove}
    >
      {/* After Image */}
      <img src={after} alt="After" className="absolute inset-0 w-full h-full object-contain" />
      
      {/* Before Image (Clipped) */}
      <div 
        className="absolute inset-0 w-full h-full overflow-hidden" 
        style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
      >
        <img src={before} alt="Before" className="absolute inset-0 w-full h-full object-contain bg-slate-50" />
      </div>

      {/* Slider Bar */}
      <div 
        className="absolute top-0 bottom-0 w-px bg-slate-300 z-10"
        style={{ left: `${sliderPosition}%` }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-xl border border-slate-200">
          <div className="flex gap-1">
            <div className="w-1 h-4 bg-blue-600 rounded-full" />
            <div className="w-1 h-4 bg-blue-600 rounded-full" />
          </div>
        </div>
      </div>

      {/* Labels */}
      <div className="absolute bottom-6 left-6 px-3 py-1.5 bg-white/90 backdrop-blur-md border border-slate-200 rounded-lg text-[10px] uppercase tracking-widest font-extrabold text-slate-900 z-20 shadow-sm">Original</div>
      <div className="absolute bottom-6 right-6 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-[10px] uppercase tracking-widest font-extrabold z-20 shadow-lg shadow-blue-600/20">Cleaned</div>
    </div>
  );
};

export default function App() {
  const [activeView, setActiveView] = useState<'landing' | 'tool'>('landing');
  const [image, setImage] = useState<ImageResult | null>(null);
  const [state, setState] = useState<ProcessingState>({
    isProcessing: false,
    error: null,
    progress: 0
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setImage({
        original: event.target?.result as string,
        processed: null,
        name: file.name,
        type: file.type
      });
      setState({ ...state, error: null });
    };
    reader.readAsDataURL(file);
  };

  const processImage = async () => {
    if (!image) return;
    
    setState({ isProcessing: true, error: null, progress: 10 });
    
    try {
      // Simulate progress
      const interval = setInterval(() => {
        setState(s => ({ ...s, progress: Math.min(s.progress + 5, 90) }));
      }, 500);

      const base64 = image.original.split(',')[1];
      const result = await removeWatermark(base64, image.type);
      
      clearInterval(interval);
      
      if (result) {
        setImage({ ...image, processed: result });
        setState({ isProcessing: false, error: null, progress: 100 });
      } else {
        throw new Error("Failed to process image. No result returned.");
      }
    } catch (err) {
      console.error("Processing catch block:", err);
      const errorMessage = err instanceof Error ? err.message : "AI processing failed. Please try again or use a different image.";
      setState({ 
        isProcessing: false, 
        error: errorMessage.includes("No result returned") 
          ? "Our AI couldn't confidently identify overlays to remove in this image. Please try another one." 
          : errorMessage, 
        progress: 0 
      });
    }
  };

  const downloadImage = () => {
    if (!image?.processed) return;
    const link = document.createElement('a');
    link.href = image.processed;
    link.download = `cleandraft_${image.name}`;
    link.click();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-blue-600/10">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 border-b border-slate-200 bg-white/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => setActiveView('landing')}
          >
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center transform group-hover:rotate-6 transition-transform shadow-lg shadow-blue-600/20">
              <ShieldCheck className="text-white w-5 h-5" />
            </div>
            <span className="font-bold text-xl tracking-tight">CleanDraft<span className="text-blue-600">AI</span></span>
          </div>
          
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-semibold text-slate-500 hover:text-blue-600 transition-colors">Features</a>
            <a href="#pricing" className="text-sm font-semibold text-slate-500 hover:text-blue-600 transition-colors">Pricing</a>
            <button 
              onClick={() => setActiveView('tool')}
              className="px-5 py-2 bg-slate-900 text-white rounded-md text-sm font-bold hover:bg-slate-800 transition-all shadow-sm"
            >
              Start Free
            </button>
          </div>
          
          <button className="md:hidden text-slate-900">
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="pt-16">
        <AnimatePresence mode="wait">
          {activeView === 'landing' ? (
            <motion.div
              key="landing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative"
            >
              {/* Hero Section */}
              <section className="relative pt-24 pb-32 px-6 overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[500px] bg-blue-100/30 blur-[120px] rounded-full -z-10" />
                
                <div className="max-w-4xl mx-auto text-center space-y-8">
                  <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="inline-flex items-center gap-2 px-4 py-1 bg-white border border-slate-200 rounded-full text-xs font-bold text-blue-600 shadow-sm"
                  >
                    <Zap className="w-3 h-3 fill-current" />
                    Neural Vision Technology
                  </motion.div>
                  
                  <motion.h1 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                    className="text-5xl md:text-7xl font-extrabold tracking-tight leading-[0.95] text-slate-900"
                  >
                    Remove watermarks <br /> 
                    <span className="text-slate-400">from images instantly.</span>
                  </motion.h1>
                  
                  <motion.p 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="max-w-2xl mx-auto text-slate-500 text-lg md:text-xl font-medium leading-relaxed"
                  >
                    Powered by high-fidelity neural inpainting. Restore every detail 
                    and erase distractions without compromising original quality.
                  </motion.p>
                  
                  <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4"
                  >
                    <button 
                      onClick={() => setActiveView('tool')}
                      className="w-full sm:w-auto px-10 py-4 bg-blue-600 text-white rounded-xl font-bold text-lg hover:bg-blue-700 shadow-xl shadow-blue-600/20 transition-all flex items-center justify-center gap-2"
                    >
                      Detect and Erase
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <button className="w-full sm:w-auto px-10 py-4 bg-white text-slate-900 border border-slate-200 rounded-xl font-bold text-lg hover:bg-slate-50 shadow-sm transition-all">
                      View Showcase
                    </button>
                  </motion.div>
                </div>

                  {/* Feature Grid */}
                <div id="features" className="max-w-7xl mx-auto mt-32 grid md:grid-cols-3 gap-8">
                  {[
                    {
                      icon: <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-4"><Zap className="w-6 h-6 text-blue-600" /></div>,
                      title: "Neural Reconstruction",
                      desc: "Processes are handled by cloud GPU clusters ensuring sub-second restoration times."
                    },
                    {
                      icon: <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-4"><ShieldCheck className="w-6 h-6 text-blue-600" /></div>,
                      title: "High Fidelity",
                      desc: "Preserves fine textures, grain, and color accuracy while removing overlay artifacts."
                    },
                    {
                      icon: <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-4"><ImageIcon className="w-6 h-6 text-blue-600" /></div>,
                      title: "Batch Export",
                      desc: "Integration-ready API for WordPress and direct high-resolution 4K exports."
                    }
                  ].map((feature, idx) => (
                    <div key={idx} className="p-8 bg-white border border-slate-200 rounded-2xl hover:border-blue-400 hover:shadow-lg transition-all space-y-2">
                      {feature.icon}
                      <h3 className="text-xl font-bold tracking-tight text-slate-900">{feature.title}</h3>
                      <p className="text-slate-500 leading-relaxed font-medium">{feature.desc}</p>
                    </div>
                  ))}
                </div>

                {/* Pricing Section */}
                <section id="pricing" className="max-w-7xl mx-auto mt-40 pb-20">
                  <div className="text-center mb-16">
                    <h2 className="text-4xl font-extrabold tracking-tight text-slate-900 mb-4">Simple, Transparent Pricing</h2>
                    <p className="text-slate-500 font-medium">Choose the plan that fits your production workflow.</p>
                  </div>
                  <div className="grid md:grid-cols-3 gap-8">
                    {[
                      { name: "Starter", price: "$0", features: ["3 Credits/mo", "Standard Resolution", "Community Support"] },
                      { name: "Pro", price: "$29", featured: true, features: ["50 Credits/mo", "4K HD AI Cleanup", "WordPress Plugin", "Priority Support"] },
                      { name: "Enterprise", price: "Custom", features: ["Unlimited Credits", "Dedicated GPU Node", "Full API Access", "SLA Guarantee"] }
                    ].map((plan, idx) => (
                      <div key={idx} className={`p-8 rounded-3xl border ${plan.featured ? 'border-blue-600 bg-white ring-4 ring-blue-600/5' : 'border-slate-200 bg-white'} relative space-y-6 shadow-sm`}>
                        {plan.featured && (
                          <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-blue-600 text-white text-[10px] font-extrabold uppercase tracking-widest rounded-full">Most Popular</div>
                        )}
                        <h3 className="text-xl font-bold text-slate-900">{plan.name}</h3>
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-extrabold text-slate-900">{plan.price}</span>
                          {plan.price !== "Custom" && <span className="text-slate-400 font-bold">/mo</span>}
                        </div>
                        <ul className="space-y-4">
                          {plan.features.map((f, i) => (
                            <li key={i} className="flex items-center gap-3 text-sm font-medium text-slate-600">
                              <CheckCircle2 className="w-4 h-4 text-blue-600" />
                              {f}
                            </li>
                          ))}
                        </ul>
                        <button className={`w-full py-3 rounded-xl font-bold transition-all ${plan.featured ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-600/20' : 'bg-slate-900 text-white hover:bg-slate-800'}`}>
                          {plan.price === "Custom" ? "Contact Sales" : "Get Started"}
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </section>
            </motion.div>
          ) : (
            <motion.div
              key="tool"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-6xl mx-auto px-6 py-12"
            >
              <div className="flex items-center justify-between mb-10">
                <div>
                  <button 
                    onClick={() => setActiveView('landing')}
                    className="text-sm font-bold text-slate-400 hover:text-blue-600 transition-colors flex items-center gap-1 mb-2"
                  >
                    ← Dashboard
                  </button>
                  <h2 className="text-4xl font-extrabold tracking-tight text-slate-900">AI Workspace</h2>
                </div>
                {image && (
                  <button 
                    onClick={() => {
                      setImage(null);
                      setState({ isProcessing: false, error: null, progress: 0 });
                    }}
                    className="p-3 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-red-500 hover:border-red-200 transition-all shadow-sm"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>

              {!image ? (
                <div 
                  className="group relative bg-white border-2 border-dashed border-slate-300 rounded-3xl p-16 text-center transition-all hover:border-blue-400 hover:shadow-xl hover:shadow-blue-600/5"
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) {
                      const input = fileInputRef.current;
                      if (input) {
                        const dataTransfer = new DataTransfer();
                        dataTransfer.items.add(file);
                        input.files = dataTransfer.files;
                        handleFileUpload({ target: input } as any);
                      }
                    }
                  }}
                >
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    className="hidden" 
                    accept="image/*"
                  />
                  <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-8 group-hover:scale-105 transition-transform shadow-inner shadow-blue-100">
                    <Upload className="w-10 h-10 text-blue-600" />
                  </div>
                  <h3 className="text-2xl font-extrabold text-slate-900 mb-2">Drop your image here</h3>
                  <p className="text-slate-400 mb-10 max-w-sm mx-auto font-medium">
                    Supports JPG, PNG, WEBP (Max 25MB)
                  </p>
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="px-10 py-4 bg-blue-600 text-white rounded-xl font-bold text-lg hover:bg-blue-700 shadow-lg shadow-blue-600/20 transition-all"
                  >
                    Browse Local Files
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-12 gap-8 items-start">
                  {/* Left Column: Preview Area */}
                  <div className="col-span-12 lg:col-span-8 space-y-6">
                    {image.processed ? (
                      <ComparisonSlider before={image.original} after={image.processed} />
                    ) : (
                      <div className="relative aspect-video bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm group">
                        <img src={image.original} alt="Upload" className="w-full h-full object-contain" />
                        {!state.isProcessing && (
                           <div className="absolute inset-0 flex items-center justify-center bg-slate-900/10 opacity-0 group-hover:opacity-100 transition-opacity backdrop-sm">
                              <button 
                                onClick={processImage}
                                className="px-8 py-4 bg-blue-600 text-white rounded-xl font-bold shadow-xl shadow-blue-600/30 transform scale-90 group-hover:scale-100 transition-transform flex items-center gap-2"
                              >
                                <Zap className="w-5 h-5 fill-current" />
                                Detect Watermark
                              </button>
                           </div>
                        )}
                        
                        {state.isProcessing && (
                          <div className="absolute inset-0 bg-white/95 backdrop-blur-md flex flex-col items-center justify-center space-y-8 p-10">
                            <div className="relative">
                              <Loader2 className="w-20 h-20 text-blue-600 animate-spin" />
                              <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-blue-600 uppercase tracking-tight">
                                {state.progress}%
                              </div>
                            </div>
                            <div className="text-center space-y-3">
                              <h4 className="text-2xl font-extrabold text-slate-900">Neural Reconstruction...</h4>
                              <p className="text-slate-500 font-medium max-w-sm mx-auto">
                                Analyzing frequency domains and filling inmissing pixel data using GPT-Vision backend.
                              </p>
                            </div>
                            {/* Progress Bar */}
                            <div className="w-full max-w-md h-2 bg-slate-100 rounded-full overflow-hidden shadow-inner">
                              <motion.div 
                                className="h-full bg-blue-600 rounded-full"
                                initial={{ width: 0 }}
                                animate={{ width: `${state.progress}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right Column: Actions & Details */}
                  <div className="col-span-12 lg:col-span-4 space-y-6">
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center flex-shrink-0">
                          <ImageIcon className="w-7 h-7 text-slate-400" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">{image.name}</div>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Ready to clean</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-50">
                        {image.processed ? (
                          <div className="space-y-3">
                            <button 
                              onClick={downloadImage}
                              className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center gap-2"
                            >
                              <Download className="w-5 h-5" />
                              Export Full HD
                            </button>
                            <button 
                              onClick={() => setImage(null)}
                              className="w-full py-4 bg-slate-50 text-slate-600 border border-slate-200 rounded-xl font-bold hover:bg-slate-100 transition-all"
                            >
                              Process Another
                            </button>
                          </div>
                        ) : (
                          <button 
                            onClick={processImage}
                            disabled={state.isProcessing}
                            className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                          >
                            {state.isProcessing ? (
                              <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                Calculating...
                              </>
                            ) : (
                              <>
                                <Zap className="w-5 h-5 fill-current" />
                                Erase Watermarks
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl">
                      <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 mb-4">Neural Stats</p>
                      <ul className="space-y-4">
                        <li className="flex items-center gap-3 text-sm font-medium">
                          <div className="w-5 h-5 bg-blue-600/20 rounded flex items-center justify-center">
                            <CheckCircle2 className="w-3.5 h-3.5 text-blue-500" />
                          </div>
                          High-res object isolation
                        </li>
                        <li className="flex items-center gap-3 text-sm font-medium">
                          <div className="w-5 h-5 bg-blue-600/20 rounded flex items-center justify-center">
                            <CheckCircle2 className="w-3.5 h-3.5 text-blue-500" />
                          </div>
                          Zero-blur inpainting
                        </li>
                        <li className="flex items-center gap-3 text-sm font-medium">
                          <div className="w-5 h-5 bg-blue-600/20 rounded flex items-center justify-center">
                            <CheckCircle2 className="w-3.5 h-3.5 text-blue-500" />
                          </div>
                          API Sync for WordPress
                        </li>
                      </ul>
                    </div>

                    {state.error && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3 text-red-600 text-sm font-bold"
                      >
                        <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                        {state.error}
                      </motion.div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="mt-40 border-t border-slate-200 py-12 px-10 bg-white">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-slate-900 rounded flex items-center justify-center">
              <ShieldCheck className="text-white w-4 h-4" />
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-900">CleanDraft</span>
          </div>
          
          <div className="flex gap-8 text-xs font-bold uppercase tracking-widest text-slate-400">
            <a href="#" className="hover:text-blue-600 transition-colors">Documentation</a>
            <a href="#" className="hover:text-blue-600 transition-colors">Pricing</a>
            <a href="#" className="hover:text-blue-600 transition-colors">Terms</a>
            <a href="#" className="hover:text-blue-600 transition-colors">Privacy</a>
          </div>
          
          <div className="flex items-center gap-3 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-sm shadow-green-500/50"></span>
              Service Optimal
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-8 pt-8 border-t border-slate-50 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
           © 2026 CleanDraft AI. Restoring digital assets globally.
        </div>
      </footer>
    </div>
  );
}
