import React from 'react';
import { 
  Zap, Clock, FileText, Search, Dices, Palette, CheckCircle, 
  Gamepad2, BarChart2, Heart, HelpCircle, X, Plus, Trash2, 
  Download, Image as ImageIcon, Smile, ThumbsUp, MessageCircle,
  Play, Pause, RotateCcw, Monitor, UserPlus, LogOut, Settings
} from 'lucide-react';

// --- Plugin System Types ---
export interface PluginContext {
  currentUser: any;
  activeRoomId: string;
  sendMessage: (text: string, attachment?: any, isEncrypted?: boolean, isSecret?: boolean, expiresAt?: number) => void;
  chatMessages: any[];
  pluginStorage: Storage;
}

export interface PluginComponentProps {
  isOpen?: boolean;
  onClose?: () => void;
  context?: PluginContext;
  onClick?: () => void;
  isActive?: boolean;
}

export interface Plugin {
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  onInit?: (context: PluginContext) => void;
  onDestroy?: () => void;
  components?: {
    sidebarButton?: React.FC<PluginComponentProps>;
    headerExtra?: React.FC<PluginComponentProps>;
    messageExtension?: React.FC<{ message: any, context: PluginContext }>;
    modal?: React.FC<PluginComponentProps>;
  };
  commandHandlers?: {
    [command: string]: (args: string, context: PluginContext) => Promise<any>;
  };
}

class PluginRegistry {
  private plugins: Map<string, Plugin> = new Map();
  private activePlugins: Set<string> = new Set();
  private context: PluginContext | null = null;

  register(plugin: Plugin) {
    if (this.plugins.has(plugin.id)) {
      console.warn(`Plugin "${plugin.id}" is already registered. Skipping duplicate.`);
      return;
    }
    this.plugins.set(plugin.id, plugin);
    console.log(`[PluginRegistry] Plugin registered: ${plugin.name} (v${plugin.version})`);
  }

  unregister(pluginId: string) {
    const plugin = this.plugins.get(pluginId);
    if (plugin?.onDestroy) plugin.onDestroy();
    this.plugins.delete(pluginId);
    this.activePlugins.delete(pluginId);
    console.log(`[PluginRegistry] Plugin unregistered: ${pluginId}`);
  }

  enable(pluginId: string) {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      console.error(`Plugin "${pluginId}" not found.`);
      return;
    }
    if (this.context && plugin.onInit) {
      plugin.onInit(this.context);
    }
    this.activePlugins.add(pluginId);
    console.log(`[PluginRegistry] Plugin enabled: ${pluginId}`);
  }

  disable(pluginId: string) {
    const plugin = this.plugins.get(pluginId);
    if (plugin?.onDestroy) plugin.onDestroy();
    this.activePlugins.delete(pluginId);
    console.log(`[PluginRegistry] Plugin disabled: ${pluginId}`);
  }

  getAll() { return Array.from(this.plugins.values()); }
  getActive() { return Array.from(this.activePlugins).map(id => this.plugins.get(id)!).filter(p => !!p); }
  get(id: string) { return this.plugins.get(id); }
  isActive(id: string) { return this.activePlugins.has(id); }
  
  setContext(context: PluginContext) {
    this.context = context;
  }

  getSidebarButtons() {
    return this.getActive()
      .filter(p => p.components?.sidebarButton)
      .map(p => ({ plugin: p, component: p.components!.sidebarButton! }));
  }

  getModals() {
    return this.getActive()
      .filter(p => p.components?.modal)
      .map(p => ({ plugin: p, component: p.components!.modal! }));
  }

  async executeCommand(pluginId: string, command: string, args: string) {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) throw new Error(`Plugin "${pluginId}" not found.`);
    const handler = plugin.commandHandlers?.[command];
    if (!handler) throw new Error(`Command "${command}" not found in plugin "${pluginId}".`);
    if (!this.context) throw new Error("Plugin context not set.");
    return handler(args, this.context);
  }
}

export const pluginRegistry = new PluginRegistry();

// --- Built-in Plugins ---

// 1. Quick Reaction Plugin
export const quickReactionPlugin: Plugin = {
  id: 'example-reaction',
  name: 'クイック反応',
  version: '1.0.0',
  author: 'Example Developer',
  description: 'メッセージにリアクション絵文字を追加',
  onInit: (ctx) => {
    const storage = ctx.pluginStorage;
    if (!storage.getItem('initialized')) {
      storage.setItem('initialized', 'true');
      storage.setItem('reactions', JSON.stringify({}));
    }
  },
  components: {
    sidebarButton: ({ onClick, isActive }) => (
      <button 
        onClick={onClick}
        className={`group w-full flex items-center gap-4 p-3.5 rounded-2xl transition-all border ${
          isActive 
            ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400' 
            : 'hover:bg-white/5 border-transparent text-slate-500'
        }`}
        title="クイック反応"
      >
        <Zap size={18} className={isActive ? "fill-current" : ""} />
        <span className="font-bold text-xs tracking-widest">反応</span>
      </button>
    ),
    modal: ({ isOpen, onClose, context }) => {
      const [selected, setSelected] = React.useState<string | null>(null);
      const emojis = ['👍', '❤️', '😂', '🔥', '💯', '⚡'];

      if (!isOpen) return null;

      return (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 backdrop-blur-xl p-8 animate-in fade-in duration-300">
          <div className="glass-panel p-10 rounded-[40px] border border-white/10 shadow-2xl relative flex flex-col items-center max-w-sm w-full">
            <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-full text-slate-500">
              <X size={20} />
            </button>
            <div className="text-center mb-8">
              <h3 className="text-xl font-black text-white italic font-cyber tracking-tight mb-2">😊 クイック反応</h3>
              <p className="text-[9px] text-yellow-400 font-black tracking-[0.4em] font-mono">絵文字を選んでリアクション</p>
            </div>
            <div className="grid grid-cols-3 gap-4 w-full">
              {emojis.map(emoji => (
                <button
                  key={emoji}
                  onClick={() => {
                    setSelected(emoji);
                    context?.sendMessage(`${emoji} ${emoji}`);
                    onClose?.();
                  }}
                  className="text-4xl p-4 rounded-xl bg-yellow-500/10 hover:bg-yellow-500/20 border border-yellow-500/30 transition-all active:scale-95"
                >
                  {emoji}
                </button>
              ))}
            </div>
            {selected && <p className="mt-6 text-[10px] text-yellow-400 font-black tracking-widest">選択済み: {selected}</p>}
          </div>
        </div>
      );
    }
  }
};

// 2. Timer Plugin
export const timerPlugin: Plugin = {
  id: 'timer-plugin',
  name: '⏱️ フォーカスタイマー',
  version: '1.0.0',
  author: 'Developer',
  description: 'ポモドーロ・テクニックを用いた集中力タイマー',
  components: {
    sidebarButton: ({ onClick, isActive }) => (
      <button 
        onClick={onClick}
        className={`group w-full flex items-center gap-4 p-3.5 rounded-2xl transition-all border ${
          isActive 
            ? 'bg-orange-500/10 border-orange-500/30 text-orange-400' 
            : 'hover:bg-white/5 border-transparent text-slate-500'
        }`}
        title="フォーカスタイマー"
      >
        <Clock size={18} />
        <span className="font-bold text-xs tracking-widest">タイマー</span>
      </button>
    ),
    modal: ({ isOpen, onClose }) => {
      const [timeLeft, setTimeLeft] = React.useState(0);
      const [isRunning, setIsRunning] = React.useState(false);
      const [duration, setDuration] = React.useState(25 * 60);
      const [showHelp, setShowHelp] = React.useState(false);

      React.useEffect(() => {
        let interval: any;
        if (isRunning && timeLeft > 0) {
          interval = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
        } else if (timeLeft === 0 && isRunning) {
          setIsRunning(false);
          alert("✨ フォーカスセッション完了!");
        }
        return () => clearInterval(interval);
      }, [isRunning, timeLeft]);

      const toggleTimer = () => {
        if (timeLeft === 0) setTimeLeft(duration);
        setIsRunning(!isRunning);
      };

      const resetTimer = () => {
        setIsRunning(false);
        setTimeLeft(0);
      };

      const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
      };

      if (!isOpen) return null;

      return (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 backdrop-blur-xl p-8 animate-in fade-in duration-300">
          <div className="glass-panel p-10 rounded-[40px] border border-white/10 shadow-2xl relative flex flex-col items-center max-w-sm w-full max-h-[90vh] overflow-auto">
            <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-full text-slate-500">
              <X size={20} />
            </button>
            
            <div className="text-center mb-8">
              <h3 className="text-xl font-black text-white italic font-cyber tracking-tight mb-2">⏱️ フォーカスタイマー</h3>
              <p className="text-[9px] text-orange-400 font-black tracking-[0.4em] font-mono">ポモドーロ・テクニック</p>
              <button onClick={() => setShowHelp(!showHelp)} className="text-[8px] text-slate-500 hover:text-orange-400 mt-2 transition-colors">
                {showHelp ? "▼ 閉じる" : "▶ 使い方を見る"}
              </button>
            </div>

            {showHelp && (
              <div className="w-full mb-6 p-3 bg-orange-500/10 border border-orange-500/30 rounded-lg text-[9px] text-slate-300 space-y-2 leading-relaxed">
                <p><span className="font-black text-orange-400">📝 手順：</span> 時間を選択 → スタート → カウントダウン開始</p>
                <p><span className="font-black text-orange-400">⏱️ 推奨設定：</span> 作業25分 → 休憩5分 (ポモドーロ・テクニック)</p>
                <p><span className="font-black text-orange-400">✨ 機能：</span> 一時停止・リセット可能、完了時に通知音</p>
              </div>
            )}

            <div className="text-6xl font-black text-orange-400 font-mono mb-8 tracking-wider drop-shadow-lg">
              {formatTime(timeLeft || duration)}
            </div>

            <div className="grid grid-cols-3 gap-2 w-full mb-6">
              {[25, 5, 1].map((min) => (
                <button
                  key={min}
                  onClick={() => { setDuration(min * 60); setTimeLeft(0); setIsRunning(false); }}
                  className={`p-3 rounded-lg font-black text-sm transition-all ${duration === min * 60 ? 'bg-orange-500/30 border border-orange-500 text-orange-400' : 'bg-white/5 border border-white/10 text-slate-400 hover:text-white'}`}
                  title={min === 25 ? "作業用（推奨）" : min === 5 ? "短休憩" : "クイック"}
                >
                  {min}m
                </button>
              ))}
            </div>

            <div className="flex gap-3 w-full">
              <button
                onClick={toggleTimer}
                className={`flex-1 p-3 rounded-lg font-black flex items-center justify-center gap-2 transition-all ${isRunning ? 'bg-orange-500/20 text-orange-400 border border-orange-500' : 'bg-orange-500/10 text-orange-400 border border-orange-500/30 hover:bg-orange-500/20'}`}
              >
                {isRunning ? <Pause size={16} /> : <Play size={16} />}
                {isRunning ? "一時停止" : "スタート"}
              </button>
              <button
                onClick={resetTimer}
                className="p-3 rounded-lg font-black bg-white/5 border border-white/10 text-slate-400 hover:text-white transition-all flex items-center justify-center"
                title="リセット"
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>
      );
    }
  }
};

// 3. Notes Plugin
export const notesPlugin: Plugin = {
  id: 'notes-plugin',
  name: '📝 メモ帳',
  version: '1.0.0',
  author: 'Developer',
  description: 'チャット内で簡単なメモ取得と保存',
  onInit: (ctx) => {
    const storage = ctx.pluginStorage;
    if (!storage.getItem('notes_initialized')) {
      storage.setItem('notes_initialized', 'true');
      storage.setItem('notes_data', JSON.stringify([]));
    }
  },
  components: {
    sidebarButton: ({ onClick, isActive }) => (
      <button 
        onClick={onClick}
        className={`group w-full flex items-center gap-4 p-3.5 rounded-2xl transition-all border ${
          isActive 
            ? 'bg-green-500/10 border-green-500/30 text-green-400' 
            : 'hover:bg-white/5 border-transparent text-slate-500'
        }`}
        title="メモ帳"
      >
        <FileText size={18} />
        <span className="font-bold text-xs tracking-widest">メモ</span>
      </button>
    ),
    modal: ({ isOpen, onClose, context }) => {
      const [notes, setNotes] = React.useState<any[]>([]);
      const [currentNote, setCurrentNote] = React.useState<any>(null);
      const [title, setTitle] = React.useState("");
      const [content, setContent] = React.useState("");
      const [showHelp, setShowHelp] = React.useState(false);

      React.useEffect(() => {
        const saved = context?.pluginStorage.getItem('notes_data');
        if (saved) setNotes(JSON.parse(saved));
      }, [isOpen]);

      const saveNote = () => {
        if (!title.trim() || !content.trim()) return;
        let newNotes;
        if (currentNote) {
          newNotes = notes.map(n => n.id === currentNote.id ? { ...n, title, content } : n);
        } else {
          const newNote = { id: Date.now().toString(), title, content, createdAt: Date.now() };
          newNotes = [...notes, newNote];
        }
        setNotes(newNotes);
        context?.pluginStorage.setItem('notes_data', JSON.stringify(newNotes));
        setTitle("");
        setContent("");
        setCurrentNote(null);
      };

      const deleteNote = (id: string) => {
        const newNotes = notes.filter(n => n.id !== id);
        setNotes(newNotes);
        context?.pluginStorage.setItem('notes_data', JSON.stringify(newNotes));
        if (currentNote?.id === id) setCurrentNote(null);
      };

      const selectNote = (note: any) => {
        setCurrentNote(note);
        setTitle(note.title);
        setContent(note.content);
      };

      if (!isOpen) return null;

      return (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 backdrop-blur-xl p-8 animate-in fade-in duration-300">
          <div className="glass-panel p-10 rounded-[40px] border border-white/10 shadow-2xl relative w-full max-w-2xl max-h-[90vh] overflow-auto flex flex-col">
            <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-full text-slate-500">
              <X size={20} />
            </button>

            <div className="text-center mb-8">
              <h3 className="text-xl font-black text-white italic font-cyber tracking-tight mb-2">📝 メモ帳</h3>
              <p className="text-[9px] text-green-400 font-black tracking-[0.4em] font-mono">個人用メモ</p>
              <button onClick={() => setShowHelp(!showHelp)} className="text-[8px] text-slate-500 hover:text-green-400 mt-2 transition-colors">
                {showHelp ? "▼ 使い方を閉じる" : "▶ 使い方を見る"}
              </button>
            </div>

            {showHelp && (
              <div className="w-full mb-4 p-3 bg-green-500/10 border border-green-500/30 rounded-lg text-[9px] text-slate-300 space-y-2 leading-relaxed">
                <p><span className="font-black text-green-400">📝 作成：</span> タイトルと内容を入力 → Saveボタンで保存</p>
                <p><span className="font-black text-green-400">✏️ 編集：</span> 左リストからメモを選択 → 内容編集 → Save</p>
                <p><span className="font-black text-green-400">🗑️ 削除：</span> メモ選択後、ゴミ箱ボタンで削除</p>
              </div>
            )}

            <div className="grid grid-cols-3 gap-4 flex-1">
              <div className="col-span-1 border border-white/10 rounded-xl p-4 bg-black/30 max-h-96 overflow-y-auto">
                <button 
                  onClick={() => { setCurrentNote(null); setTitle(""); setContent(""); }}
                  className="w-full mb-3 p-2 bg-green-500/20 text-green-400 rounded-lg font-bold text-xs flex items-center justify-center gap-2 hover:bg-green-500/30 transition-all"
                >
                  <Plus size={14} /> 新規作成
                </button>
                <div className="space-y-2">
                  {notes.map(note => (
                    <div 
                      key={note.id}
                      onClick={() => selectNote(note)}
                      className={`p-3 rounded-lg cursor-pointer transition-all text-xs ${currentNote?.id === note.id ? 'bg-green-500/20 border border-green-500 text-white' : 'bg-white/5 border border-white/10 text-slate-400 hover:text-white'}`}
                    >
                      <p className="font-black truncate">{note.title}</p>
                      <p className="text-[8px] opacity-70">{new Date(note.createdAt).toLocaleDateString('ja-JP')}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="col-span-2 space-y-3">
                <input 
                  type="text" 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)} 
                  placeholder="メモタイトル..." 
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white font-bold focus:outline-none focus:border-green-500/50"
                />
                <textarea 
                  value={content} 
                  onChange={(e) => setContent(e.target.value)} 
                  placeholder="メモ内容を入力..." 
                  className="w-full h-64 bg-black/40 border border-white/10 rounded-xl p-3 text-white text-sm focus:outline-none focus:border-green-500/50 resize-none"
                />
                <div className="flex gap-2">
                  <button 
                    onClick={saveNote}
                    className="flex-1 p-3 bg-green-500/20 text-green-400 border border-green-500/30 rounded-lg font-black transition-all hover:bg-green-500/30"
                  >
                    保存
                  </button>
                  {currentNote && (
                    <button 
                      onClick={() => deleteNote(currentNote.id)}
                      className="p-3 bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-lg font-black transition-all hover:bg-rose-500/30"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }
  }
};

// 4. Search Plugin
export const searchPlugin: Plugin = {
  id: 'search-plugin',
  name: '🔍 メッセージ検索',
  version: '1.0.0',
  author: 'Developer',
  description: '現在のルーム内のメッセージを検索',
  components: {
    sidebarButton: ({ onClick, isActive }) => (
      <button 
        onClick={onClick}
        className={`group w-full flex items-center gap-4 p-3.5 rounded-2xl transition-all border ${
          isActive 
            ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' 
            : 'hover:bg-white/5 border-transparent text-slate-500'
        }`}
        title="メッセージ検索"
      >
        <Search size={18} />
        <span className="font-bold text-xs tracking-widest">検索</span>
      </button>
    ),
    modal: ({ isOpen, onClose, context }) => {
      const [query, setQuery] = React.useState("");
      const [results, setResults] = React.useState<any[]>([]);

      const handleSearch = (q: string) => {
        setQuery(q);
        if (q.trim().length === 0) {
          setResults([]);
          return;
        }
        const filtered = context!.chatMessages.filter(m => 
          (m.text?.toLowerCase().includes(q.toLowerCase()) || 
           m.senderProfile?.name?.toLowerCase().includes(q.toLowerCase())) &&
          m.type === 'text'
        );
        setResults(filtered.slice(-20)); // Limit results
      };

      if (!isOpen) return null;

      return (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 backdrop-blur-xl p-8 animate-in fade-in duration-300">
          <div className="glass-panel p-10 rounded-[40px] border border-white/10 shadow-2xl relative w-full max-w-2xl max-h-[90vh] overflow-auto flex flex-col">
            <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-full text-slate-500">
              <X size={20} />
            </button>
            <div className="text-center mb-6">
              <h3 className="text-xl font-black text-white italic font-cyber tracking-tight mb-2">🔍 メッセージ検索</h3>
              <p className="text-[9px] text-purple-400 font-black tracking-[0.4em] font-mono">メッセージを見つける</p>
            </div>
            <div className="mb-4 p-2 bg-purple-500/10 border border-purple-500/30 rounded-lg text-[8px] text-slate-400">
              💡 <span className="font-black text-purple-400">ヒント：</span> テキストまたは送信者名で検索
            </div>
            <input 
              type="text" 
              value={query} 
              onChange={(e) => handleSearch(e.target.value)} 
              placeholder="メッセージを検索..." 
              autoFocus
              className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-white text-lg font-bold focus:outline-none focus:border-purple-500/50 mb-6"
            />
            <div className="space-y-3 flex-1 overflow-y-auto">
              {results.length === 0 && query && <p className="text-center text-slate-500 text-sm py-8">検索結果なし</p>}
              {results.map(msg => (
                <div key={msg.id} className="bg-white/5 border border-white/10 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <img src={msg.senderProfile?.avatarUrl || "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"} alt={msg.senderProfile?.name} className="w-6 h-6 rounded-full" />
                    <span className="font-black text-sm text-white">{msg.senderProfile?.name}</span>
                    <span className="text-[8px] text-slate-500">{new Date(msg.timestamp).toLocaleTimeString('ja-JP')}</span>
                  </div>
                  <p className="text-sm text-slate-300 break-words">{msg.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }
  }
};

// 5. Dice Game Plugin
export const diceGamePlugin: Plugin = {
  id: 'dice-game-plugin',
  name: '🎲 サイコロゲーム',
  version: '1.0.0',
  author: 'Developer',
  description: 'サイコロを振ってミニゲームで遊ぶ',
  components: {
    sidebarButton: ({ onClick, isActive }) => (
      <button 
        onClick={onClick}
        className={`group w-full flex items-center gap-4 p-3.5 rounded-2xl transition-all border ${
          isActive 
            ? 'bg-red-500/10 border-red-500/30 text-red-400' 
            : 'hover:bg-white/5 border-transparent text-slate-500'
        }`}
        title="サイコロゲーム"
      >
        <Dices size={18} />
        <span className="font-bold text-xs tracking-widest">ゲーム</span>
      </button>
    ),
    modal: ({ isOpen, onClose, context }) => {
      const [diceType, setDiceType] = React.useState(6);
      const [result, setResult] = React.useState<number | null>(null);
      const [history, setHistory] = React.useState<number[]>([]);
      const [isRolling, setIsRolling] = React.useState(false);
      const [showHelp, setShowHelp] = React.useState(false);

      const rollDice = () => {
        setIsRolling(true);
        setTimeout(() => {
          const res = Math.floor(Math.random() * diceType) + 1;
          setResult(res);
          setHistory(prev => [...prev, res].slice(-10));
          setIsRolling(false);
          context?.sendMessage(`🎲 ダイス結果: ${res} (${diceType}面体)`);
        }, 500);
      };

      const getDiceIcon = (num: number) => {
        const icons = ['⚪', '🎲', '🎯', '🔴', '🟠', '🟡'];
        return icons[num - 1] || '❓';
      };

      if (!isOpen) return null;

      return (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 backdrop-blur-xl p-8 animate-in fade-in duration-300">
          <div className="glass-panel p-10 rounded-[40px] border border-white/10 shadow-2xl relative flex flex-col items-center max-w-sm w-full">
            <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-full text-slate-500">
              <X size={20} />
            </button>

            <div className="text-center mb-8">
              <h3 className="text-xl font-black text-white italic font-cyber tracking-tight mb-2">🎲 サイコロゲーム</h3>
              <p className="text-[9px] text-red-400 font-black tracking-[0.4em] font-mono">ラッキーローラー</p>
              <button onClick={() => setShowHelp(!showHelp)} className="text-[8px] text-slate-500 hover:text-red-400 mt-2 transition-colors">
                {showHelp ? "▼ 使い方を閉じる" : "▶ 使い方を見る"}
              </button>
            </div>

            {showHelp && (
              <div className="w-full mb-6 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-[9px] text-slate-300 space-y-2 leading-relaxed">
                <p><span className="font-black text-red-400">🎲 ルール：</span> D4/D6/D20から選択 → ロール</p>
                <p><span className="font-black text-red-400">💬 共有：</span> 結果が自動的にチャットに投稿される</p>
                <p><span className="font-black text-red-400">📊 履歴：</span> 最新10回の結果が表示される</p>
              </div>
            )}

            <div className="mb-8 grid grid-cols-3 gap-2 w-full">
              {[4, 6, 20].map(d => (
                <button
                  key={d}
                  onClick={() => setDiceType(d)}
                  className={`p-3 rounded-lg font-black text-sm transition-all ${diceType === d ? 'bg-red-500/30 border border-red-500 text-red-400' : 'bg-white/5 border border-white/10 text-slate-400 hover:text-white'}`}
                >
                  D{d}
                </button>
              ))}
            </div>

            {result !== null && (
              <div className="mb-8 text-center">
                <p className="text-sm text-slate-400 mb-2">Latest Result</p>
                <div className="text-7xl font-black text-red-400 mb-4 drop-shadow-lg">
                  {getDiceIcon(result)}
                </div>
                <p className="text-2xl font-black text-red-400">{result}</p>
              </div>
            )}

            <button
              onClick={rollDice}
              disabled={isRolling}
              className={`w-full p-4 rounded-xl font-black text-lg uppercase mb-6 transition-all ${isRolling ? 'bg-red-500/20 text-red-400 border border-red-500 animate-pulse' : 'bg-red-500/20 text-red-400 border border-red-500 hover:bg-red-500/30'}`}
            >
              {isRolling ? "🎲 ロール中..." : "🎲 ロール!"}
            </button>

            {history.length > 0 && (
              <div className="w-full">
                <p className="text-xs text-slate-500 font-black mb-2">RECENT ROLLS</p>
                <div className="bg-black/30 border border-white/10 rounded-lg p-3 flex flex-wrap gap-2">
                  {history.map((h, i) => (
                    <span key={i} className="bg-red-500/20 text-red-400 border border-red-500/30 px-3 py-1 rounded-lg font-black text-sm">
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }
  }
};

// 6. Theme Plugin (Basic implementation - just sets CSS vars)
export const themePlugin: Plugin = {
  id: 'theme-plugin',
  name: '🎨 テーマ変更',
  version: '1.0.0',
  author: 'Developer',
  description: 'ダーク/ライトとネオンテーマを切り替え',
  onInit: (ctx) => {
    const savedTheme = ctx.pluginStorage.getItem('theme_preference') || 'neon';
    applyTheme(savedTheme);
  },
  components: {
    sidebarButton: ({ onClick, isActive }) => (
      <button 
        onClick={onClick}
        className={`group w-full flex items-center gap-4 p-3.5 rounded-2xl transition-all border ${
          isActive 
            ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' 
            : 'hover:bg-white/5 border-transparent text-slate-500'
        }`}
        title="テーマ設定"
      >
        <Palette size={18} />
        <span className="font-bold text-xs tracking-widest">テーマ</span>
      </button>
    ),
    modal: ({ isOpen, onClose, context }) => {
      const [currentTheme, setCurrentTheme] = React.useState('neon');

      React.useEffect(() => {
        const saved = context?.pluginStorage.getItem('theme_preference') || 'neon';
        setCurrentTheme(saved);
      }, [isOpen]);

      const changeTheme = (themeId: string) => {
        setCurrentTheme(themeId);
        context?.pluginStorage.setItem('theme_preference', themeId);
        applyTheme(themeId);
      };

      const themes = [
        { id: 'neon', name: 'ネオン シアン', icon: '🌃', colors: { accent: '#00f2ff', bg: '#020617', accent2: '#007eff' } },
        { id: 'dark', name: 'ダーク パープル', icon: '🌙', colors: { accent: '#d946ef', bg: '#0f0318', accent2: '#7c3aed' } },
        { id: 'ocean', name: 'オーシャン ブルー', icon: '🌊', colors: { accent: '#0ea5e9', bg: '#001a33', accent2: '#0369a1' } },
        { id: 'sunset', name: 'サンセット オレンジ', icon: '🌅', colors: { accent: '#f59e0b', bg: '#1a0f05', accent2: '#db2777' } },
      ];

      if (!isOpen) return null;

      return (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 backdrop-blur-xl p-8 animate-in fade-in duration-300">
          <div className="glass-panel p-10 rounded-[40px] border border-white/10 shadow-2xl relative max-w-lg w-full">
            <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-full text-slate-500">
              <X size={20} />
            </button>
            <div className="text-center mb-8">
              <h3 className="text-xl font-black text-white italic font-cyber tracking-tight mb-2">🎨 テーマ変更</h3>
              <p className="text-[9px] text-indigo-400 font-black tracking-[0.4em] font-mono">外観をカスタマイズ</p>
            </div>
            <div className="mb-4 p-2 bg-indigo-500/10 border border-indigo-500/30 rounded-lg text-[8px] text-slate-400">
              💡 <span className="font-black text-indigo-400">ヒント：</span> テーマをクリックで即座に適用
            </div>
            <div className="grid grid-cols-2 gap-3 mb-8">
              {themes.map(t => (
                <button
                  key={t.id}
                  onClick={() => changeTheme(t.id)}
                  className={`p-4 rounded-xl transition-all border-2 text-center ${currentTheme === t.id ? 'border-indigo-500 bg-indigo-500/10' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
                >
                  <div className="text-3xl mb-2">{t.icon}</div>
                  <p className="font-black text-sm text-white">{t.name}</p>
                  <div className="w-full h-2 rounded mt-2" style={{ background: `linear-gradient(90deg, ${t.colors.accent}, ${t.colors.accent2})` }}></div>
                </button>
              ))}
            </div>
            <div className="bg-black/30 border border-white/10 rounded-lg p-4">
              <p className="text-xs text-slate-500 font-black mb-3">設定の説明</p>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                テーマを切り替えると、アプリケーション全体の配色が変わります。設定はブラウザに保存され、次回訪問時も同じテーマが適用されます。
              </p>
            </div>
          </div>
        </div>
      );
    }
  }
};

function applyTheme(themeId: string) {
  const themes: any = {
    neon: { accent: '#00f2ff', bg: '#020617', accent2: '#007eff' },
    dark: { accent: '#d946ef', bg: '#0f0318', accent2: '#7c3aed' },
    ocean: { accent: '#0ea5e9', bg: '#001a33', accent2: '#0369a1' },
    sunset: { accent: '#f59e0b', bg: '#1a0f05', accent2: '#db2777' },
  };
  const t = themes[themeId] || themes.neon;
  document.documentElement.style.setProperty('--accent', t.accent);
  document.documentElement.style.setProperty('--bg-deep', t.bg);
  document.documentElement.style.setProperty('--accent-2', t.accent2);
}

// 7. Habit Tracker Plugin
export const habitTrackerPlugin: Plugin = {
  id: 'habit-tracker-plugin',
  name: '✅ 習慣トラッカー',
  version: '1.0.0',
  author: 'Developer',
  description: '日々の習慣と目標を追跡',
  onInit: (ctx) => {
    const storage = ctx.pluginStorage;
    if (!storage.getItem('habits_initialized')) {
      storage.setItem('habits_initialized', 'true');
      storage.setItem('habits_data', JSON.stringify([]));
    }
  },
  components: {
    sidebarButton: ({ onClick, isActive }) => (
      <button 
        onClick={onClick}
        className={`group w-full flex items-center gap-4 p-3.5 rounded-2xl transition-all border ${
          isActive 
            ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' 
            : 'hover:bg-white/5 border-transparent text-slate-500'
        }`}
        title="習慣トラッカー"
      >
        <CheckCircle size={18} />
        <span className="font-bold text-xs tracking-widest">習慣</span>
      </button>
    ),
    modal: ({ isOpen, onClose, context }) => {
      const [habits, setHabits] = React.useState<any[]>([]);
      const [newHabitName, setNewHabitName] = React.useState("");
      const [category, setCategory] = React.useState("health");

      React.useEffect(() => {
        const saved = context?.pluginStorage.getItem('habits_data');
        if (saved) setHabits(JSON.parse(saved));
      }, [isOpen]);

      const addHabit = () => {
        if (!newHabitName.trim()) return;
        const newHabit = {
          id: Date.now().toString(),
          name: newHabitName,
          category,
          completedDates: [],
          createdAt: Date.now()
        };
        const updated = [...habits, newHabit];
        setHabits(updated);
        context?.pluginStorage.setItem('habits_data', JSON.stringify(updated));
        setNewHabitName("");
      };

      const toggleHabit = (id: string) => {
        const today = new Date().toISOString().split('T')[0];
        const updated = habits.map(h => {
          if (h.id === id) {
            const isCompleted = h.completedDates.includes(today);
            return {
              ...h,
              completedDates: isCompleted 
                ? h.completedDates.filter((d: string) => d !== today)
                : [...h.completedDates, today]
            };
          }
          return h;
        });
        setHabits(updated);
        context?.pluginStorage.setItem('habits_data', JSON.stringify(updated));
      };

      const deleteHabit = (id: string) => {
        const updated = habits.filter(h => h.id !== id);
        setHabits(updated);
        context?.pluginStorage.setItem('habits_data', JSON.stringify(updated));
      };

      const today = new Date().toISOString().split('T')[0];
      const categories = [
        { id: 'health', name: '💪 健康', icon: '💪' },
        { id: 'study', name: '📚 学習', icon: '📚' },
        { id: 'work', name: '💼 仕事', icon: '💼' },
        { id: 'hobby', name: '🎨 趣味', icon: '🎨' },
      ];

      if (!isOpen) return null;

      return (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 backdrop-blur-xl p-8 animate-in fade-in duration-300">
          <div className="glass-panel p-10 rounded-[40px] border border-white/10 shadow-2xl relative w-full max-w-2xl max-h-[90vh] overflow-auto flex flex-col">
            <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-full text-slate-500">
              <X size={20} />
            </button>

            <div className="text-center mb-6">
              <h3 className="text-xl font-black text-white italic font-cyber tracking-tight mb-2">✅ 習慣トラッカー</h3>
              <p className="text-[9px] text-blue-400 font-black tracking-[0.4em] font-mono">日々の目標</p>
            </div>

            <div className="mb-4 p-2 bg-blue-500/10 border border-blue-500/30 rounded-lg text-[8px] text-slate-400">
              💡 <span className="font-black text-blue-400">ヒント：</span> 毎日同じ時間にチェック → 連続記録が増える！
            </div>

            <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
              <div className="flex gap-2 mb-2">
                {categories.map(c => (
                  <button
                    key={c.id}
                    onClick={() => setCategory(c.id)}
                    className={`text-xs font-bold px-2 py-1 rounded transition-all ${category === c.id ? 'bg-blue-500 text-white' : 'bg-white/10 text-slate-400 hover:text-white'}`}
                  >
                    {c.icon}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newHabitName}
                  onChange={(e) => setNewHabitName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addHabit()}
                  placeholder="習慣を追加..."
                  className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500/50"
                />
                <button
                  onClick={addHabit}
                  className="px-4 py-2 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-lg font-black hover:bg-blue-500/30 transition-all flex items-center gap-1"
                >
                  <Plus size={14} /> Add
                </button>
              </div>
            </div>

            <div className="space-y-2 flex-1 overflow-y-auto">
              {habits.length === 0 ? (
                <p className="text-center text-slate-500 py-8">習慣を追加して始めましょう</p>
              ) : (
                habits.map(habit => {
                  const isCompleted = habit.completedDates.includes(today);
                  const streak = calculateStreak(habit.completedDates);
                  const cat = categories.find(c => c.id === habit.category);
                  
                  return (
                    <div key={habit.id} className="bg-white/5 border border-white/10 rounded-lg p-4 flex items-center justify-between hover:bg-white/10 transition-all">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-lg">{cat?.icon}</span>
                          <p className="font-black text-white">{habit.name}</p>
                        </div>
                        <p className="text-xs text-slate-500">連続: {streak}日</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => toggleHabit(habit.id)}
                          className={`p-2 rounded-lg font-black transition-all ${isCompleted ? 'bg-green-500/20 text-green-400 border border-green-500' : 'bg-white/5 text-slate-500 hover:text-white border border-white/10'}`}
                        >
                          <CheckCircle size={16} />
                        </button>
                        <button
                          onClick={() => deleteHabit(habit.id)}
                          className="p-2 rounded-lg font-black bg-white/5 text-slate-500 hover:text-rose-400 border border-white/10 transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      );
    }
  }
};

function calculateStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const sortedDates = [...dates].sort().reverse();
  let streak = 0;
  const today = new Date();
  
  for (let i = 0; i < sortedDates.length; i++) {
    const date = new Date(sortedDates[i]);
    const diffTime = Math.abs(today.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    // Allow for today or yesterday to continue streak
    if (diffDays <= i + 1) { // Simplified logic
       streak++;
    } else {
      break;
    }
  }
  return streak;
}
