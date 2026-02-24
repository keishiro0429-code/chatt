import React, { useState, useRef, useEffect } from 'react';
import { 
  X, Eraser, PenTool, Move, RotateCcw, Send, 
  ZoomIn, ZoomOut, RotateCw, Sparkles, Palette 
} from 'lucide-react';

const BRUSH_SIZES = [2, 4, 8, 16];

interface CanvasProps {
  isOpen: boolean;
  onClose: () => void;
  onSend: (dataUrl: string) => void;
}

export const Canvas: React.FC<CanvasProps> = ({ isOpen, onClose, onSend }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState("#FFFFFF");
  const [brushSize, setBrushSize] = useState(4);
  const [tool, setTool] = useState<'pen' | 'eraser' | 'hand'>('pen');
  const [neonMode, setNeonMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const lastPos = useRef({ x: 0, y: 0 });
  
  // History for undo
  const [history, setHistory] = useState<ImageData[]>([]);
  const [historyStep, setHistoryStep] = useState(-1);
  
  // For smoother drawing
  const points = useRef<{x: number, y: number, pressure: number}[]>([]);

  useEffect(() => {
    if (isOpen && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        // Initialize with dark background
        ctx.fillStyle = "#1e1e1e";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const initialState = ctx.getImageData(0, 0, canvas.width, canvas.height);
        setHistory([initialState]);
        setHistoryStep(0);
        setZoom(1);
        setPan({ x: 0, y: 0 });
        setTool('pen');
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const saveHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const newHistory = history.slice(0, historyStep + 1);
    newHistory.push(imageData);
    
    // Limit history size
    if (newHistory.length > 20) newHistory.shift();
    
    setHistory(newHistory);
    setHistoryStep(newHistory.length - 1);
  };

  const undo = () => {
    if (historyStep > 0) {
      const newStep = historyStep - 1;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx && history[newStep]) {
        ctx.putImageData(history[newStep], 0, 0);
        setHistoryStep(newStep);
      }
    }
  };

  const getCoordinates = (e: React.PointerEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      pressure: e.pressure || 0.5
    };
  };

  const startDrawing = (e: React.PointerEvent) => {
    e.preventDefault();
    if (tool === 'hand' || e.button === 1) {
      setIsPanning(true);
      lastPos.current = { x: e.clientX, y: e.clientY };
      containerRef.current && containerRef.current.setPointerCapture(e.pointerId);
      return;
    }

    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    canvas.setPointerCapture(e.pointerId);
    const coords = getCoordinates(e);
    points.current = [coords];
    
    const ctx = canvas.getContext('2d');
    if (ctx) {
      if (neonMode && tool === 'pen') {
        ctx.shadowBlur = 20;
        ctx.shadowColor = color;
      } else {
        ctx.shadowBlur = 0;
        ctx.shadowColor = 'transparent';
      }
      
      const size = tool === 'eraser' ? brushSize * 2 : Math.max(1, brushSize * coords.pressure * 1.5);
      ctx.fillStyle = tool === 'eraser' ? '#1e1e1e' : color;
      ctx.beginPath();
      ctx.arc(coords.x, coords.y, size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const stopDrawing = (e: React.PointerEvent) => {
    if (isPanning) {
      setIsPanning(false);
      containerRef.current && containerRef.current.releasePointerCapture(e.pointerId);
      return;
    }

    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (canvas) canvas.releasePointerCapture(e.pointerId);
    setIsDrawing(false);
    points.current = [];
    saveHistory();
  };

  const draw = (e: React.PointerEvent) => {
    e.preventDefault();
    
    if (isPanning) {
      const dx = e.clientX - lastPos.current.x;
      const dy = e.clientY - lastPos.current.y;
      setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
      lastPos.current = { x: e.clientX, y: e.clientY };
      return;
    }

    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coords = getCoordinates(e);
    points.current.push(coords);

    if (points.current.length < 3) {
      const b = points.current[points.current.length - 1];
      const a = points.current[points.current.length - 2] || b;
      
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = tool === 'eraser' ? '#1e1e1e' : color;
      ctx.lineWidth = tool === 'eraser' ? brushSize * 2 : Math.max(1, brushSize * a.pressure * 1.5);
      ctx.stroke();
      return;
    }

    const p1 = points.current[points.current.length - 3];
    const p2 = points.current[points.current.length - 2];
    const p3 = points.current[points.current.length - 1];

    const mid1 = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
    const mid2 = { x: (p2.x + p3.x) / 2, y: (p2.y + p3.y) / 2 };

    ctx.beginPath();
    ctx.moveTo(mid1.x, mid1.y);
    ctx.quadraticCurveTo(p2.x, p2.y, mid2.x, mid2.y);
    
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    const pressure = p2.pressure;
    const size = tool === 'eraser' ? brushSize * 2 : Math.max(1, brushSize * pressure * 2);
    
    ctx.lineWidth = size;
    ctx.strokeStyle = tool === 'eraser' ? '#1e1e1e' : color;
    
    if (neonMode && tool === 'pen') {
      ctx.shadowBlur = 20;
      ctx.shadowColor = color;
    } else {
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';
    }
    
    ctx.stroke();
  };

  const handleSend = () => {
    if (canvasRef.current) {
      const dataUrl = canvasRef.current.toDataURL('image/png');
      onSend(dataUrl);
      onClose();
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = "#1e1e1e";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        saveHistory();
      }
    }
  };

  const handleZoom = (delta: number) => {
    setZoom(prev => Math.min(Math.max(prev + delta, 0.5), 5));
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="bg-[#1e1e1e] border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-white/5 flex justify-between items-center bg-black/20 shrink-0 z-10">
          <div className="flex items-center gap-2">
            <h3 className="text-white font-black italic tracking-wider">CANVAS PRO</h3>
            <div className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 text-[10px] font-mono rounded border border-indigo-500/30">
              {Math.round(canvasRef.current ? canvasRef.current.width : 0)}x{Math.round(canvasRef.current ? canvasRef.current.height : 0)}
            </div>
          </div>
          <div className="flex items-center gap-2 bg-black/40 rounded-lg p-1">
            <button onClick={() => handleZoom(-0.2)} className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-white/10">
              <ZoomOut size={14} />
            </button>
            <span className="text-[10px] font-mono w-8 text-center text-slate-300">{Math.round(zoom * 100)}%</span>
            <button onClick={() => handleZoom(0.2)} className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-white/10">
              <ZoomIn size={14} />
            </button>
            <button onClick={resetView} className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-white/10 border-l border-white/10 ml-1">
              <RotateCcw size={14} />
            </button>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full text-slate-400">
            <X size={20} />
          </button>
        </div>

        {/* Canvas Area */}
        <div 
          ref={containerRef}
          className="relative w-full flex-1 bg-[#0A0A0A] touch-none overflow-hidden cursor-crosshair"
          style={{ cursor: tool === 'hand' || isPanning ? 'grab' : 'crosshair' }}
          onPointerDown={startDrawing}
          onPointerUp={stopDrawing}
          onPointerMove={draw}
          onPointerLeave={stopDrawing}
        >
          <div 
            className="origin-top-left transition-transform duration-75 ease-out"
            style={{ 
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              width: '100%',
              height: '100%'
            }}
          >
            <canvas 
              ref={canvasRef} 
              width={1200} 
              height={1200} 
              className="w-full h-full block bg-[#1e1e1e]"
            />
          </div>
          
          {zoom > 1 && (
            <div className="absolute bottom-4 right-4 bg-black/60 px-2 py-1 rounded text-[10px] text-white/50 pointer-events-none">
              {tool === 'hand' ? 'DRAG TO MOVE' : 'USE HAND TOOL TO PAN'}
            </div>
          )}
        </div>

        {/* Toolbar */}
        <div className="p-4 bg-black/20 space-y-4 shrink-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Color Picker */}
              <label className="relative cursor-pointer group">
                <input 
                  type="color" 
                  value={color} 
                  onChange={(e) => { setColor(e.target.value); setTool('pen'); }}
                  className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                />
                <div className="w-8 h-8 rounded-full border-2 border-white/20 shadow-lg group-hover:scale-110 transition-transform" style={{ backgroundColor: color }} />
                <div className="absolute -bottom-1 -right-1 bg-slate-800 p-0.5 rounded-full border border-slate-600">
                  <Palette size={8} className="text-white" />
                </div>
              </label>

              <div className="h-8 w-px bg-white/10 mx-1"></div>

              {/* Tools */}
              <div className="flex gap-1 bg-black/40 rounded-lg p-1">
                <button 
                  onClick={() => setNeonMode(!neonMode)}
                  className={`p-2 rounded transition-all ${neonMode ? 'bg-indigo-500 text-white shadow-[0_0_15px_rgba(99,102,241,0.5)]' : 'text-slate-400 hover:text-white'}`}
                  title="Neon Mode"
                >
                  <Sparkles size={16} />
                </button>
                <div className="w-px h-4 bg-white/10 my-auto mx-1"></div>
                <button 
                  onClick={() => setTool('pen')}
                  className={`p-2 rounded ${tool === 'pen' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                  title="Pen"
                >
                  <PenTool size={16} />
                </button>
                <button 
                  onClick={() => setTool('eraser')}
                  className={`p-2 rounded ${tool === 'eraser' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                  title="Eraser"
                >
                  <Eraser size={16} />
                </button>
                <button 
                  onClick={() => setTool('hand')}
                  className={`p-2 rounded ${tool === 'hand' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                  title="Pan/Move"
                >
                  <Move size={16} />
                </button>
              </div>
            </div>

            {/* Brush Size */}
            <div className="flex items-center gap-2">
              {BRUSH_SIZES.map(size => (
                <button
                  key={size}
                  onClick={() => setBrushSize(size)}
                  className={`w-8 h-8 rounded-full bg-white/5 flex items-center justify-center transition-all ${brushSize === size ? 'bg-indigo-500/50 border border-indigo-500' : 'hover:bg-white/10'}`}
                >
                  <div className="bg-white rounded-full" style={{ width: size / 2 + 2, height: size / 2 + 2 }} />
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <div className="flex gap-2">
              <button 
                onClick={undo}
                disabled={historyStep <= 0}
                className="px-3 py-2 text-xs font-bold bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <RotateCcw size={14} />
              </button>
              <button 
                onClick={clearCanvas}
                className="px-4 py-2 text-xs font-bold bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 rounded-lg transition-colors"
              >
                CLEAR
              </button>
            </div>
            <button 
              onClick={handleSend}
              className="px-6 py-2 text-xs font-bold bg-emerald-500 text-black hover:bg-emerald-400 rounded-lg flex items-center gap-2 transition-colors shadow-[0_0_15px_rgba(16,185,129,0.4)]"
            >
              <Send size={14} /> SEND
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
