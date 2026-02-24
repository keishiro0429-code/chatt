import React, { useState } from 'react';
import { 
  ShoppingBag, Users, Zap, Hash, Trash2, LogOut, Settings, 
  ChevronRight, Plus 
} from 'lucide-react';
import { pluginRegistry } from '../plugins';

interface SidebarProps {
  currentUser: any;
  isOpen: boolean;
  onClose: () => void;
  joinedRooms: string[];
  activeRoomId: string;
  onSelectRoom: (roomId: string) => void;
  onAddRoom: (roomId: string) => void;
  onRemoveRoom: (roomId: string) => void;
  onOpenAdmin: () => void;
  onOpenAvatarPicker: () => void;
  onOpenFriendsModal: () => void;
  onOpenPluginModal: (pluginId: string) => void;
  credits?: number;
  friendsCount?: number;
}

export const Avatar = ({ src, alt, size = 'md', status, className = '' }: any) => {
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

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser, isOpen, onClose, joinedRooms, activeRoomId,
  onSelectRoom, onAddRoom, onRemoveRoom, onOpenAdmin,
  onOpenAvatarPicker, onOpenFriendsModal, onOpenPluginModal,
  credits = 0, friendsCount = 0
}) => {
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [newRoomId, setNewRoomId] = useState("");
  const [showPlugins, setShowPlugins] = useState(false);

  const handleSelectRoom = (id: string) => {
    onSelectRoom(id);
    if (window.innerWidth < 1024) onClose();
  };

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (newRoomId.trim()) {
      onAddRoom(newRoomId.trim());
      setNewRoomId("");
      setShowAddRoom(false);
    }
  };

  const handleRemoveRoom = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm(`ルーム「${id}」を削除してもよろしいですか？`)) {
      onRemoveRoom(id);
    }
  };

  return (
    <>
      <div 
        className={`fixed inset-0 bg-black/80 backdrop-blur-sm z-40 transition-opacity duration-500 lg:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#0a0f1e] border-r border-white/5 transform transition-all duration-500 lg:transform-none flex flex-col ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 shrink-0">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-600 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
              <img src="/assets/neon-icon.svg" className="w-8 h-8" alt="logo" />
            </div>
            <div>
              <h1 className="text-lg font-black text-white italic font-cyber tracking-tighter">チャットアプリ</h1>
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse"></div>
                <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest font-mono">Zero Core</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-4 custom-scrollbar space-y-4">
          <div className="space-y-2">
            <button 
              onClick={() => handleSelectRoom('SHOP')}
              className={`group w-full flex items-center gap-4 p-3.5 rounded-2xl transition-all border ${
                activeRoomId === 'SHOP' 
                  ? 'bg-cyan-600/10 border-cyan-500/30 text-cyan-400' 
                  : 'hover:bg-white/5 border-transparent text-slate-500'
              }`}
            >
              <ShoppingBag size={18} />
              <span className="font-bold text-xs tracking-widest uppercase">マーケット</span>
            </button>

            <button 
              onClick={onOpenFriendsModal}
              className="group w-full flex items-center gap-4 p-3.5 rounded-2xl transition-all border hover:bg-white/5 border-transparent text-slate-500"
            >
              <Users size={18} />
              <span className="font-bold text-xs tracking-widest uppercase">フレンド</span>
            </button>

            <button 
              onClick={() => setShowPlugins(!showPlugins)}
              className="group w-full flex items-center justify-between gap-4 p-3.5 rounded-2xl transition-all border hover:bg-white/5 border-transparent text-slate-500 hover:text-white"
            >
              <div className="flex items-center gap-4">
                <Zap size={18} />
                <span className="font-bold text-xs tracking-widest uppercase">プラグイン</span>
              </div>
              <ChevronRight size={16} className={`transition-transform ${showPlugins ? 'rotate-90' : ''}`} />
            </button>

            {showPlugins && (
              <div className="space-y-1 pl-2 animate-in slide-in-from-top-2 border-l border-white/5">
                {pluginRegistry.getSidebarButtons().map(({ plugin, component: Component }) => (
                  <div key={plugin.id} className="relative group" onClick={() => onOpenPluginModal?.(plugin.id)}>
                    <Component isActive={false} onClick={() => onOpenPluginModal?.(plugin.id)} />
                    <div className="absolute left-full ml-2 top-0 z-50 bg-[#0a0f1e] border border-cyan-500/30 rounded-lg p-3 w-50 shadow-xl shadow-cyan-500/20 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-opacity whitespace-nowrap">
                      <p className="font-black text-white text-xs mb-0.5">{plugin.name}</p>
                      <p className="text-[8px] text-cyan-400 leading-tight">{plugin.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between mb-4 px-1">
              <h3 className="text-[9px] font-black text-slate-600 uppercase tracking-widest">周波数 (ルーム)</h3>
              <button 
                onClick={() => setShowAddRoom(!showAddRoom)}
                className="text-slate-500 hover:text-white transition-all bg-white/5 p-1.5 rounded-lg hover:bg-cyan-600"
              >
                <Plus size={14} />
              </button>
            </div>

            {showAddRoom && (
              <form onSubmit={handleAddRoom} className="mb-4 animate-in slide-in-from-top-4">
                <input
                  type="text"
                  value={newRoomId}
                  onChange={(e) => setNewRoomId(e.target.value)}
                  placeholder="ルームID..."
                  autoFocus
                  className="w-full bg-black/40 border border-white/10 rounded-xl py-3 px-4 text-xs text-white focus:outline-none focus:border-cyan-500/50 transition-all font-mono"
                />
              </form>
            )}

            {joinedRooms.filter(id => id !== 'SHOP').map(roomId => (
              <div 
                key={roomId}
                onClick={() => handleSelectRoom(roomId)}
                className={`group w-full flex items-center justify-between p-3.5 rounded-xl transition-all border cursor-pointer ${
                  activeRoomId === roomId 
                    ? 'bg-cyan-600/10 border-cyan-500/30 text-white shadow-xl' 
                    : 'hover:bg-white/5 border-transparent text-slate-500 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Hash size={16} className={`shrink-0 ${activeRoomId === roomId ? 'text-cyan-400' : 'text-slate-600'}`} />
                  <p className="font-bold text-sm truncate tracking-tight">{roomId}</p>
                </div>
                <button 
                  onClick={(e) => handleRemoveRoom(e, roomId)}
                  className={`p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-all ${
                    activeRoomId === roomId 
                      ? 'text-cyan-500 hover:bg-cyan-500/20' 
                      : 'text-slate-600 hover:bg-white/10 hover:text-rose-400'
                  }`}
                  title="ルームを削除"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 bg-black/20 border-t border-white/5 space-y-3">
          <div 
            className="bg-white/[0.03] border border-white/5 rounded-2xl p-3 flex items-center gap-3 group/profile hover:bg-white/[0.06] transition-all cursor-pointer relative"
            onClick={onOpenAvatarPicker}
          >
            <Avatar 
              src={currentUser.avatarUrl} 
              alt={currentUser.name} 
              size="md" 
              className="ring-1 ring-white/10 group-hover/profile:ring-cyan-500/50 transition-all"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-black text-white truncate group-hover/profile:text-cyan-400 transition-colors uppercase tracking-tight">
                {currentUser.name}
              </p>
              <div className="text-[8px] font-mono text-slate-400 uppercase space-y-0.5">
                <p>ID: {currentUser.id.substring(0, 8)}</p>
                <div className="flex gap-2 text-slate-500">
                  <span>💎 {credits}</span>
                  <span>•</span>
                  <span>👥 {friendsCount}</span>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col gap-1 opacity-0 group-hover/profile:opacity-100 transition-all absolute right-3">
              <button 
                onClick={(e) => { e.stopPropagation(); onOpenAdmin(); }}
                className="p-1.5 text-slate-400 hover:text-cyan-400 bg-black/50 rounded-lg border border-white/5"
              >
                <Settings size={12} />
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); /* SignOut logic passed from parent or handled here via props if needed, but for now just reload */ window.location.reload(); }}
                className="p-1.5 text-slate-400 hover:text-rose-400 bg-black/50 rounded-lg border border-white/5"
              >
                <LogOut size={12} />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
