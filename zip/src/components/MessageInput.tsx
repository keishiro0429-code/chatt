import React, { useState, useRef } from 'react';
import { 
  Paperclip, Palette, Lock, Timer, Send, Image as ImageIcon, 
  File, X 
} from 'lucide-react';
import { Canvas } from './Canvas';

const EXPIRATION_OPTIONS = [
  { label: '無効', value: 0 },
  { label: '10秒', value: 10 * 1000 },
  { label: '1分', value: 60 * 1000 },
  { label: '1時間', value: 3600 * 1000 },
];

interface MessageInputProps {
  onSendMessage: (text: string, attachment?: any, isEncrypted?: boolean, isSecret?: boolean, expiresAt?: number) => void;
  onTyping?: (isTyping: boolean) => void;
  disabled?: boolean;
}

export const MessageInput: React.FC<MessageInputProps> = ({ onSendMessage, onTyping, disabled }) => {
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState<any>(null);
  const [isEncrypted, setIsEncrypted] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [showCanvas, setShowCanvas] = useState(false);
  const [expirationIndex, setExpirationIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    if ((!text.trim() && !attachment) || disabled) return;
    
    const expiresAt = EXPIRATION_OPTIONS[expirationIndex].value > 0 
      ? Date.now() + EXPIRATION_OPTIONS[expirationIndex].value 
      : undefined;

    onSendMessage(text, attachment || undefined, false, isEncrypted, expiresAt);
    
    setText("");
    setAttachment(null);
    setIsEncrypted(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      setAttachment({
        type: file.type.startsWith('image/') ? 'image' : 'file',
        url: ev.target?.result,
        name: file.name
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="relative group/pod">
      <div className={`absolute -inset-1 bg-gradient-to-r from-cyan-600 to-blue-500 rounded-[28px] blur-2xl opacity-10 transition-opacity duration-700 ${isFocused ? 'opacity-25' : 'group-hover/pod:opacity-15'}`}></div>
      <div className={`
        relative flex flex-col gap-1 p-1.5 glass-panel rounded-[24px] border transition-all duration-500
        ${isFocused ? 'border-cyan-500/40 shadow-xl' : 'border-white/5'}
        ${isEncrypted ? 'border-cyan-400/50' : ''}
      `}>
        {attachment && (
          <div className="flex items-center gap-3 px-4 py-2 bg-white/5 rounded-xl mx-2 mt-2 animate-in slide-in-from-bottom-2">
            <div className="p-1.5 bg-cyan-500/20 rounded-lg">
              {attachment.type === 'image' ? <ImageIcon size={14} className="text-cyan-400" /> : <File size={14} className="text-slate-400" />}
            </div>
            <span className="text-[10px] font-mono text-white truncate max-w-[150px]">{attachment.name}</span>
            <button onClick={() => setAttachment(null)} className="ml-auto p-1 hover:bg-white/10 rounded-full text-slate-500 transition-colors">
              <X size={12} />
            </button>
          </div>
        )}
        
        <div className="flex items-center gap-1 pr-1.5">
          <div className="flex items-center gap-0.5 pl-1.5">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-3 text-slate-500 hover:text-cyan-400 transition-all"
              disabled={disabled}
            >
              <Paperclip size={20} />
            </button>
            <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" />
            
            <button 
              onClick={() => setShowCanvas(true)}
              className="p-3 text-slate-500 hover:text-blue-400 transition-all"
            >
              <Palette size={20} />
            </button>
          </div>

          <div className="w-px h-6 bg-white/5 mx-1"></div>

          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder={isEncrypted ? "暗号化通信中..." : "メッセージを入力..."}
            disabled={disabled}
            className={`flex-1 bg-transparent border-none focus:ring-0 px-3 py-4 text-sm font-medium placeholder:text-slate-700 ${isEncrypted ? 'text-cyan-400 font-mono tracking-widest' : 'text-slate-100'}`}
          />

          <div className="flex items-center gap-1.5">
            <button 
              onClick={() => setIsEncrypted(!isEncrypted)}
              className={`p-3 rounded-xl transition-all ${isEncrypted ? 'bg-cyan-500/20 text-cyan-400 shadow-lg' : 'text-slate-500 hover:text-cyan-400'}`}
              title="暗号化"
            >
              <Lock size={20} />
            </button>

            <button 
              onClick={() => setExpirationIndex((prev) => (prev + 1) % EXPIRATION_OPTIONS.length)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all ${EXPIRATION_OPTIONS[expirationIndex].value > 0 ? 'bg-rose-500/20 text-rose-400' : 'text-slate-500 hover:text-white'}`}
              title="自動消去"
            >
              <Timer size={18} />
              {EXPIRATION_OPTIONS[expirationIndex].value > 0 && (
                <span className="text-[9px] font-black font-mono">{EXPIRATION_OPTIONS[expirationIndex].label}</span>
              )}
            </button>

            <button 
              onClick={handleSend}
              disabled={(!text.trim() && !attachment) || disabled}
              className={`w-11 h-11 flex items-center justify-center rounded-2xl transition-all ${(!text.trim() && !attachment) ? 'bg-white/5 text-slate-700' : 'bg-cyan-600 text-white shadow-lg shadow-cyan-500/20 hover:scale-105 active:scale-95'}`}
            >
              <Send size={22} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>

      <Canvas 
        isOpen={showCanvas} 
        onClose={() => setShowCanvas(false)} 
        onSend={(dataUrl) => onSendMessage("", { type: 'drawing', url: dataUrl, name: 'drawing.png' })} 
      />
    </div>
  );
};
