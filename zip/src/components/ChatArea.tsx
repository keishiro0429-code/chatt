import React, { useState } from 'react';
import { 
  Lock, LockOpen, CheckCircle, Check, Download, 
  Image as ImageIcon, FileText 
} from 'lucide-react';

const Avatar = ({ src, alt, size = 'md', status, className = '' }: any) => {
  const sizeClasses: any = { sm: 'w-8 h-8', md: 'w-10 h-10', lg: 'w-12 h-12', xl: 'w-16 h-16' };
  const statusColors: any = { online: 'bg-green-500', busy: 'bg-red-500', away: 'bg-yellow-500' };
  
  return (
    <div className={`relative inline-block ${className}`}>
      <img 
        className={`${sizeClasses[size]} rounded-full object-cover border-2 border-slate-700 shadow-sm`} 
        src={src} 
        alt={alt} 
      />
      {status && (
        <span className={`absolute bottom-0 right-0 block h-3 w-3 rounded-full ring-2 ring-slate-800 ${statusColors[status]}`} />
      )}
    </div>
  );
};

export const ChatMessage = ({ message, sender, isCurrentUser }: any) => {
  const [isDecrypted, setIsDecrypted] = useState(!message.isEncrypted);
  const time = new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  const senderName = message.senderProfile?.name || sender.name;
  const senderAvatar = message.senderProfile?.avatarUrl || sender.avatarUrl;
  const isRead = (message.readBy ? message.readBy.length : 0) > 0;

  if (message.type === 'system') {
    return (
      <div className="flex justify-center my-6 animate-in fade-in duration-700">
        <div className="px-5 py-1.5 bg-white/[0.02] border border-white/5 rounded-full text-[8px] font-black text-slate-500 uppercase tracking-[0.4em] font-mono">
          <span className="opacity-40">&gt;</span> {message.text}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex gap-4 ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'} group animate-in slide-in-from-bottom-4 duration-500`}>
      <div className="flex-shrink-0 pt-1">
        <div className="relative">
          <Avatar 
            src={senderAvatar} 
            alt={senderName} 
            size="md" 
            className={`transition-all duration-500 border-2 ${isCurrentUser ? 'border-cyan-500/40' : 'border-white/5'} group-hover:scale-105 shadow-lg`}
          />
          {message.senderProfile?.isAdmin && (
            <div className="absolute -bottom-1 -right-1 bg-cyan-600 text-white p-1 rounded-full shadow-lg border border-slate-900">
              <div className="w-2 h-2" /> {/* Shield icon placeholder or use lucide icon if imported */}
            </div>
          )}
        </div>
      </div>
      
      <div className={`flex flex-col max-w-[75%] ${isCurrentUser ? 'items-end' : 'items-start'}`}>
        <div className={`flex items-center gap-2.5 mb-1 px-1 ${isCurrentUser ? 'flex-row-reverse' : ''}`}>
          <span className={`text-[10px] font-black uppercase tracking-widest font-cyber ${isCurrentUser ? 'text-cyan-400' : 'text-slate-400'}`}>
            {senderName}
          </span>
          <span className="text-[8px] text-slate-600 font-bold font-mono">{time}</span>
        </div>

        <div 
          className={`
            relative px-5 py-3.5 transition-all border shadow-xl
            ${isCurrentUser 
              ? 'bg-gradient-to-br from-cyan-600/10 to-blue-800/20 border-cyan-500/30 rounded-2xl rounded-tr-none' 
              : 'bg-white/[0.03] border-white/5 backdrop-blur-md rounded-2xl rounded-tl-none'}
            ${message.isEncrypted && !isDecrypted ? 'cursor-pointer hover:border-cyan-400/50' : ''}
          `}
          onClick={() => message.isEncrypted && setIsDecrypted(true)}
        >
          {message.attachment && (
            <div className="mb-3 overflow-hidden rounded-xl bg-black/40 border border-white/5">
              {message.attachment.type === 'image' || message.attachment.type === 'drawing' ? (
                <img 
                  src={message.attachment.url} 
                  alt="asset" 
                  className="max-w-full max-h-[350px] object-cover hover:scale-105 transition-transform duration-700"
                />
              ) : (
                <a 
                  href={message.attachment.url} 
                  download={message.attachment.name}
                  className="flex items-center gap-3 p-4 hover:bg-white/5 transition-all"
                >
                  <div className="p-2.5 bg-white/5 rounded-xl text-cyan-400">
                    <FileText size={18} />
                  </div>
                  <span className="text-[10px] font-black truncate font-mono uppercase">{message.attachment.name}</span>
                </a>
              )}
            </div>
          )}

          <div className={`text-sm leading-relaxed font-medium break-words flex items-start gap-2.5 ${message.isEncrypted ? 'font-mono text-cyan-400' : 'text-slate-100'}`}>
            {message.isEncrypted && (
              <div className={`mt-0.5 ${isDecrypted ? 'text-cyan-400' : 'text-cyan-500 animate-pulse'}`}>
                {isDecrypted ? <LockOpen size={14} /> : <Lock size={14} />}
              </div>
            )}
            <span className={message.isEncrypted && !isDecrypted ? 'text-cyan-500/20 blur-md select-none' : ''}>
              {isDecrypted ? message.text : '••••••••••••••••••••'}
            </span>
          </div>

          {message.expiresAt && (
            <div className="absolute -top-2.5 -right-2.5 bg-rose-600 text-white text-[9px] font-black w-6 h-6 rounded-full flex items-center justify-center border-2 border-slate-900 shadow-lg">
              <ClockIcon size={10} />
            </div>
          )}
        </div>

        {isCurrentUser && (
          <div className="flex flex-col items-end gap-1.5 mt-1 mr-1">
            <div className="flex items-center gap-1.5">
              {isRead ? (
                <>
                  <span className="text-[7px] font-black text-cyan-500 uppercase tracking-widest font-mono">既読</span>
                  <CheckCircle size={10} className="text-cyan-500" />
                </>
              ) : (
                <>
                  <span className="text-[7px] font-black text-slate-700 uppercase tracking-widest font-mono">送信済</span>
                  <Check size={10} className="text-slate-700" />
                </>
              )}
            </div>
            {message.readByTime && Object.keys(message.readByTime).length > 0 && (
              <div className="text-[6px] text-slate-600 font-mono">
                {Object.keys(message.readByTime).length} 人が読了
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Helper component for clock icon since it was used but not imported in the original large chunk
const ClockIcon = ({ size, className }: any) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);
