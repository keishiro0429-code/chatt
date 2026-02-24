import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Peer } from 'peerjs';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, GoogleAuthProvider, signInWithPopup, getRedirectResult, signInWithRedirect, onAuthStateChanged, signOut, updateProfile } from 'firebase/auth';
import { v4 as uuidv4 } from 'uuid';
import { 
  Settings, LogOut, Menu, Globe, Hash, Wifi, 
  ShoppingBag, Users, Zap, Search, Copy, Check, X,
  Plus, Trash2, Send, Paperclip, Image as ImageIcon,
  Lock, LockOpen, Timer, Palette, Sparkles,
  Monitor, Calendar, Key, AlertCircle,
  Play, Pause, RotateCcw, ZoomIn, ZoomOut,
  Eraser, PenTool, Move, RotateCw,
  UserPlus, MessageCircle, Phone,
  BarChart2, Dices, Heart, HelpCircle,
  FileText, Download, Smile, ThumbsUp,
  Cpu
} from 'lucide-react';

import { Sidebar } from './components/Sidebar';
import { ChatMessage } from './components/ChatArea';
import { MessageInput } from './components/MessageInput';
import { AdminModal, AvatarPickerModal, FriendsModal, NetworkStatsModal, OnlineUsersModal } from './components/Modals';
import { ShopView } from './components/ShopView';
import { pluginRegistry, quickReactionPlugin, timerPlugin, notesPlugin, searchPlugin, diceGamePlugin, themePlugin, habitTrackerPlugin } from './plugins';

// --- Constants ---
const DEFAULT_AVATAR = "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix";
const PEER_ID_PREFIX = "neon-v7-";
const STORAGE_KEYS = {
  USER: 'chat_app_local_user_v7',
  JOINED_ROOMS: 'chat_app_joined_rooms_v7',
  IS_ADMIN: 'chat_app_is_admin_v7',
  CREDITS: 'chat_app_credits_v7',
  FRIENDS: 'chat_app_friends_v7'
};

// --- Firebase Config ---
const firebaseConfig = {
  apiKey: "AIzaSyB7rHOJ0nvYnRvg0lFHDPyxc4OySVVzbEY",
  authDomain: "chat-app-823ba.firebaseapp.com",
  projectId: "chat-app-823ba",
  storageBucket: "chat-app-823ba.firebasestorage.app",
  messagingSenderId: "676975805138",
  appId: "1:676975805138:web:cd5265055c5b4030cfa30b",
  measurementId: "G-77KDW7NHP0"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// --- Helper Functions ---
const googleSignIn = async () => {
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (error) {
    console.error("signInWithPopup failed", error);
    try {
      await signInWithRedirect(auth, googleProvider);
      return null; // Redirecting
    } catch (redirectError) {
      console.error("signInWithRedirect failed", redirectError);
      throw redirectError;
    }
  }
};

const handleRedirectResult = async () => {
  try {
    return await getRedirectResult(auth);
  } catch (error) {
    console.error("getRedirectResult error", error);
    return null;
  }
};

// --- Main App Component ---
export default function App() {
  // --- State ---
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGuestLoading, setIsGuestLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  
  // Login Form
  const [inputName, setInputName] = useState("");
  const [inputRoomId, setInputRoomId] = useState("");
  const [loginError, setLoginError] = useState("");
  const [avatarUrl, setAvatarUrl] = useState(DEFAULT_AVATAR);

  // Chat
  const [activeRoomId, setActiveRoomId] = useState("");
  const [joinedRooms, setJoinedRooms] = useState<string[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [credits, setCredits] = useState(0);
  
  // UI Toggles
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false);
  const [isFriendsModalOpen, setIsFriendsModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showReadReceipts, setShowReadReceipts] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'connecting'>('disconnected');
  const [activePluginModal, setActivePluginModal] = useState<string | null>(null);

  // Data
  const [friends, setFriends] = useState<any[]>([]);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<any[]>([]);
  const [networkStats, setNetworkStats] = useState({ connectedPeers: 0, roomMembers: 0, averageLatency: 0, lastUpdate: Date.now() });
  const [showNetworkStats, setShowNetworkStats] = useState(false);
  const [showOnlineUsers, setShowOnlineUsers] = useState(false);

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageHistory = useRef<any[]>([]);
  const connectedPeers = useRef<any[]>([]);
  const notificationSound = useRef(new Audio("https://assets.mixkit.co/active_storage/sfx/2346/2346-preview.mp3"));
  const currentRoomRef = useRef("");
  const currentRoomNameRef = useRef("");
  
  // PeerJS
  const [peer, setPeer] = useState<Peer | null>(null);
  const [peers, setPeers] = useState<any[]>([]);
  const [isPeerReady, setIsPeerReady] = useState(false);

  // --- Effects ---

  // Sync refs
  useEffect(() => { messageHistory.current = messages; }, [messages]);
  useEffect(() => { connectedPeers.current = peers; }, [peers]);
  useEffect(() => { currentRoomRef.current = activeRoomId; }, [activeRoomId]);
  useEffect(() => { currentRoomNameRef.current = inputRoomId; }, [inputRoomId]);

  // Initialize Plugins
  useEffect(() => {
    pluginRegistry.register(quickReactionPlugin);
    pluginRegistry.enable(quickReactionPlugin.id);
    pluginRegistry.register(timerPlugin);
    pluginRegistry.enable(timerPlugin.id);
    pluginRegistry.register(notesPlugin);
    pluginRegistry.enable(notesPlugin.id);
    pluginRegistry.register(searchPlugin);
    pluginRegistry.enable(searchPlugin.id);
    pluginRegistry.register(diceGamePlugin);
    pluginRegistry.enable(diceGamePlugin.id);
    pluginRegistry.register(themePlugin);
    pluginRegistry.enable(themePlugin.id);
    pluginRegistry.register(habitTrackerPlugin);
    pluginRegistry.enable(habitTrackerPlugin.id);
  }, []);

  // Update Plugin Context
  useEffect(() => {
    if (currentUser && activeRoomId) {
      const context = {
        currentUser,
        activeRoomId,
        sendMessage: handleSendMessage,
        chatMessages: messages,
        pluginStorage: localStorage
      };
      pluginRegistry.setContext(context);
    }
  }, [currentUser, activeRoomId, messages]);

  // Known Users Map
  const knownUsers = useMemo(() => {
    const map: any = {};
    messages.forEach(msg => {
      if (msg.senderProfile) {
        map[msg.senderId] = {
          name: msg.senderProfile.name,
          avatarUrl: msg.senderProfile.avatarUrl
        };
      }
    });
    return map;
  }, [messages]);

  // Auth & Init
  useEffect(() => {
    // Handle Redirect Result
    handleRedirectResult().then((result) => {
      if (result && result.user) {
        console.log("Google redirect sign-in result processed");
      }
    }).catch(error => console.error(error));

    // Check URL params for room
    const urlParams = new URLSearchParams(window.location.search);
    const roomParam = urlParams.get('room');
    if (roomParam) setInputRoomId(roomParam);

    // Auth State Listener
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        const isAdmin = localStorage.getItem(STORAGE_KEYS.IS_ADMIN) === 'true';
        const userData = {
          id: user.uid,
          name: user.displayName || "名無しのユーザー",
          email: user.email || "",
          avatarUrl: user.photoURL || DEFAULT_AVATAR,
          isBot: false,
          isAdmin: isAdmin,
          status: 'online'
        };
        setCurrentUser(userData);
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData));
        
        // Auto-join room if present
        joinRoom(userData, roomParam || currentRoomNameRef.current);
      } else {
        setCurrentUser(null);
      }
      setIsLoading(false);
    });

    // Load Local Storage Data
    const savedCredits = localStorage.getItem(STORAGE_KEYS.CREDITS);
    setCredits(savedCredits ? parseInt(savedCredits, 10) : 100);
    
    const savedFriends = localStorage.getItem(STORAGE_KEYS.FRIENDS);
    if (savedFriends) setFriends(JSON.parse(savedFriends));

    const savedMute = localStorage.getItem('chat_app_mute_notifications_v1');
    const savedReadReceipts = localStorage.getItem('chat_app_read_receipts_v1');
    setIsMuted(savedMute === 'true');
    setShowReadReceipts(savedReadReceipts !== 'false');

    return () => unsubscribe();
  }, []);

  // Update Settings Profile
  useEffect(() => {
    if (currentUser) {
      setInputName(currentUser.name || "");
      setAvatarUrl(currentUser.avatarUrl || DEFAULT_AVATAR);
    }
  }, [currentUser]);

  // Join Room Logic
  const joinRoom = (user: any, roomId: string) => {
    const savedRooms = localStorage.getItem(STORAGE_KEYS.JOINED_ROOMS);
    let rooms = savedRooms ? JSON.parse(savedRooms) : [];
    
    const targetRoom = roomId.trim();
    let roomToActivate = "NEON-PLAZA"; // Default

    if (targetRoom) {
      roomToActivate = targetRoom;
      if (!rooms.includes(targetRoom)) {
        rooms = [targetRoom, ...rooms];
      }
    } else if (rooms.length > 0) {
      roomToActivate = rooms[0];
    } else {
      rooms = [roomToActivate];
    }

    setJoinedRooms(rooms);
    localStorage.setItem(STORAGE_KEYS.JOINED_ROOMS, JSON.stringify(rooms));
    setActiveRoomId(roomToActivate);
  };

  const removeRoom = (roomId: string) => {
    const newRooms = joinedRooms.filter(r => r !== roomId);
    setJoinedRooms(newRooms);
    localStorage.setItem(STORAGE_KEYS.JOINED_ROOMS, JSON.stringify(newRooms));
    
    if (activeRoomId === roomId) {
      if (newRooms.length > 0) setActiveRoomId(newRooms[0]);
      else {
        const defaultRoom = "NEON-PLAZA";
        setJoinedRooms([defaultRoom]);
        localStorage.setItem(STORAGE_KEYS.JOINED_ROOMS, JSON.stringify([defaultRoom]));
        setActiveRoomId(defaultRoom);
      }
    }
  };

  // PeerJS Connection Management
  useEffect(() => {
    if (!currentUser || !activeRoomId || activeRoomId === 'SHOP') {
      if (peer) {
        try { peer.destroy(); } catch (e) { console.warn("Peer cleanup error", e); }
        setPeer(null);
      }
      setPeers([]);
      setConnectionStatus('disconnected');
      return;
    }

    const sanitizedRoomId = activeRoomId.replace(/[^a-zA-Z0-9]/g, '-');
    const peerId = `${PEER_ID_PREFIX}${sanitizedRoomId}`;
    
    setConnectionStatus('connecting');
    setPeers([]);
    setMessages([]);

    let mounted = true;
    let newPeer: Peer | null = null;

    const setupPeerEvents = (p: Peer, isHost: boolean) => {
      p.on('open', (id) => {
        if (!mounted) { p.destroy(); return; }
        setIsPeerReady(true);
        setConnectionStatus('connected');
        setPeer(p);
        
        if (isHost) {
          // I am the host
          p.on('connection', (conn) => {
            handleConnection(conn, true);
          });
        }
      });

      p.on('error', (err: any) => {
        if (mounted) {
          if (err.type === 'unavailable-id') {
            // Room host exists, connect to it as a client
            const clientPeer = new Peer({ debug: 1, secure: true });
            newPeer = clientPeer;
            
            clientPeer.on('open', (id) => {
              if (!mounted) { clientPeer.destroy(); return; }
              setIsPeerReady(false);
              setPeer(clientPeer);
              setConnectionStatus('connected');
              
              // Connect to the room host
              const conn = clientPeer.connect(peerId, { reliable: true });
              handleConnection(conn, false);
            });

            clientPeer.on('error', (e) => {
              console.warn("Client Peer Error", e);
              if (mounted) setConnectionStatus('disconnected');
            });
          } else {
            console.warn("Peer Error", err);
            if (mounted) setConnectionStatus('disconnected');
          }
        }
      });
    };

    const handleConnection = (conn: any, amIHost: boolean) => {
      conn.on('open', () => {
        if (!mounted) { conn.close(); return; }
        
        setPeers(prev => prev.find(p => p.peer === conn.peer) ? prev : [...prev, conn]);
        setConnectionStatus('connected');

        // If I am host, send history
        if (amIHost) {
          conn.send({
            id: uuidv4(),
            senderId: 'system',
            text: '同期完了',
            timestamp: Date.now(),
            type: 'history',
            historyPayload: messageHistory.current,
            roomId: activeRoomId
          });
        }
      });

      conn.on('data', (data: any) => {
        if (!mounted) return;
        handleData(data, conn, amIHost);
      });

      conn.on('close', () => {
        if (mounted) setPeers(prev => prev.filter(p => p.peer !== conn.peer));
      });

      conn.on('error', (err: any) => {
        console.warn("Connection Error:", err);
        if (mounted) setPeers(prev => prev.filter(p => p.peer !== conn.peer));
      });
    };

    const handleData = (data: any, conn: any, amIHost: boolean) => {
      // Handle different data types
      if (data.type === 'read' && data.targetId) {
        setMessages(prev => prev.map(msg => {
          if (msg.id === data.targetId) {
            const readBy = msg.readBy || [];
            if (!readBy.includes(data.senderId)) {
              return { ...msg, readBy: [...readBy, data.senderId] };
            }
          }
          return msg;
        }));
        return;
      }

      if (data.type === 'friend_request') {
        if (data.targetId === currentUser?.id) {
          setPendingRequests(prev => prev.some(r => r.id === data.senderId) ? prev : [...prev, {
            id: data.senderId,
            name: data.senderProfile?.name || 'Unknown',
            avatarUrl: data.senderProfile?.avatarUrl || DEFAULT_AVATAR
          }]);
        }
        return;
      }

      if (data.type === 'friend_accept') {
        if (data.targetId === currentUser?.id) {
          const newFriend = {
            id: data.senderId,
            name: data.senderProfile?.name || 'Unknown',
            avatarUrl: data.senderProfile?.avatarUrl || DEFAULT_AVATAR,
            addedAt: Date.now()
          };
          setFriends(prev => {
            const updated = [...prev, newFriend];
            localStorage.setItem(STORAGE_KEYS.FRIENDS, JSON.stringify(updated));
            return updated;
          });
        }
        return;
      }

      if (data.type === 'system') {
        setMessages(prev => [...prev, data]);
        return;
      }

      if (data.type === 'kick' && data.targetId === currentUser?.id) {
        alert("管理者によりキックされました");
        connectedPeers.current.forEach(p => { try { p.close(); } catch {} });
        try { peer?.destroy(); } catch {}
        setConnectionStatus('disconnected');
        return;
      }

      if (data.type === 'ban' && data.targetId === currentUser?.id) {
        alert("あなたはBANされました。ページをリロードします。");
        window.location.reload();
        return;
      }

      // Normal messages
      if (data.roomId && data.roomId !== currentRoomRef.current) return; // Ignore messages from other rooms if leaking

      if (data.type === 'history' && data.historyPayload) {
        setMessages(prev => {
          const combined = [...prev, ...data.historyPayload.filter((m: any) => m.type !== 'system' && m.type !== 'history')];
          // Deduplicate by ID and sort
          const unique = Array.from(new Map(combined.map(m => [m.id, m])).values());
          return unique.sort((a, b) => a.timestamp - b.timestamp);
        });
        return;
      }

      if ((data.type === 'text' || data.type === 'image') && !isMuted) {
        notificationSound.current.play().catch(() => {});
      }

      setMessages(prev => prev.find(m => m.id === data.id) ? prev : [...prev, data]);

      // If I am host, relay to others (simple star topology)
      if (amIHost) {
        connectedPeers.current.forEach(p => {
          if (p.open && p.peer !== conn.peer) {
            p.send(data);
          }
        });
      }

      // Send read receipt
      if (currentUser && data.senderId !== currentUser.id && data.type !== 'system') {
        const readReceipt = {
          id: uuidv4(),
          senderId: currentUser.id,
          text: '',
          timestamp: Date.now(),
          type: 'read',
          targetId: data.id,
          roomId: currentRoomRef.current
        };
        // Send back to sender (or host who relays)
        conn.send(readReceipt);
      }
    };

    // Start Peer
    try {
      const p = new Peer(peerId, { debug: 1, secure: true });
      newPeer = p;
      setupPeerEvents(p, true); // Try to be host first
    } catch (e) {
      console.error("Peer init failed", e);
      setConnectionStatus('disconnected');
    }

    return () => {
      mounted = false;
      if (newPeer) {
        try { newPeer.destroy(); } catch (e) { console.warn("Peer destroy error", e); }
      }
      setPeers([]);
      setPeer(null);
    };
  }, [activeRoomId, currentUser?.id]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // --- Actions ---
  const handleGuestLogin = async () => {
    if (!inputRoomId.trim()) {
      setLoginError("ルーム名を入力してください");
      return;
    }
    setLoginError("");
    setIsGuestLoading(true);
    try {
      const result = await signInAnonymously(auth);
      if (result.user) {
        if (inputName.trim()) {
           await updateProfile(result.user, { displayName: inputName.trim() });
           // Force update local state as onAuthStateChanged might have fired with old name
           setCurrentUser((prev: any) => ({ ...prev, name: inputName.trim() }));
        }
      }
    } catch (error: any) {
      console.error("Anonymous auth error", error);
      setLoginError(`ゲストログインに失敗しました: ${error.message}`);
    } finally {
      setIsGuestLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!inputRoomId.trim()) {
      setLoginError("ルーム名を入力してください");
      return;
    }
    setLoginError("");
    setIsGoogleLoading(true);
    try {
      await googleSignIn();
    } catch (error: any) {
      console.error("Google sign error", error);
      setLoginError(`Googleログインに失敗しました: ${error.message}`);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSendMessage = (text: string, attachment?: any, isEncrypted = false, isSecret = false, expiresAt?: number) => {
    if (!currentUser) return;

    const newMessage = {
      id: uuidv4(),
      senderId: currentUser.id,
      text: text,
      timestamp: Date.now(),
      type: attachment ? (attachment.type === 'image' || attachment.type === 'drawing' ? 'image' : 'file') : (isSecret ? 'sticker' : 'text'),
      attachment: attachment,
      isEncrypted: isEncrypted,
      expiresAt: expiresAt,
      senderProfile: {
        name: currentUser.name,
        avatarUrl: currentUser.avatarUrl,
        isBot: false,
        isAdmin: currentUser.isAdmin
      },
      roomId: activeRoomId,
      readBy: []
    };

    setMessages(prev => [...prev, newMessage]);
    
    // Broadcast
    connectedPeers.current.forEach(p => {
      if (p.open) p.send(newMessage);
    });
  };

  const handleSendFriendRequest = (targetId: string) => {
    if (!currentUser) return;
    const req = {
      id: uuidv4(),
      senderId: currentUser.id,
      text: '',
      timestamp: Date.now(),
      type: 'friend_request',
      targetId: targetId,
      senderProfile: {
        name: currentUser.name,
        avatarUrl: currentUser.avatarUrl,
        isBot: false
      }
    };
    connectedPeers.current.forEach(p => { if (p.open) p.send(req); });
  };

  const handleAcceptFriendRequest = (id: string, name: string, avatarUrl: string) => {
    if (!currentUser) return;
    const newFriend = { id, name, avatarUrl, addedAt: Date.now() };
    setFriends(prev => {
      const updated = [...prev, newFriend];
      localStorage.setItem(STORAGE_KEYS.FRIENDS, JSON.stringify(updated));
      return updated;
    });
    setPendingRequests(prev => prev.filter(r => r.id !== id));

    const acceptMsg = {
      id: uuidv4(),
      senderId: currentUser.id,
      text: '',
      timestamp: Date.now(),
      type: 'friend_accept',
      targetId: id,
      senderProfile: {
        name: currentUser.name,
        avatarUrl: currentUser.avatarUrl,
        isBot: false
      }
    };
    connectedPeers.current.forEach(p => { if (p.open) p.send(acceptMsg); });
  };

  const handleRejectFriendRequest = (id: string) => {
    setPendingRequests(prev => prev.filter(r => r.id !== id));
  };

  const handleRemoveFriend = (id: string) => {
    setFriends(prev => {
      const updated = prev.filter(f => f.id !== id);
      localStorage.setItem(STORAGE_KEYS.FRIENDS, JSON.stringify(updated));
      return updated;
    });
  };

  const handleExecuteCommand = (cmd: string, args: string) => {
    if (!currentUser || !currentUser.isAdmin) {
      alert("あなたは管理者ではありません");
      return;
    }
    const command = cmd.trim().toLowerCase();
    
    if (command === '/alert') {
      const msg = {
        id: uuidv4(),
        senderId: currentUser.id,
        text: args || "システム通知",
        timestamp: Date.now(),
        type: 'system',
        senderProfile: { name: 'System', avatarUrl: '', isBot: true },
        roomId: activeRoomId
      };
      setMessages(prev => [...prev, msg]);
      connectedPeers.current.forEach(p => { if (p.open) p.send(msg); });
      return;
    }

    if (command === '/kick' && args) {
      const msg = {
        id: uuidv4(),
        senderId: currentUser.id,
        text: 'kick',
        timestamp: Date.now(),
        type: 'kick',
        targetId: args,
        roomId: activeRoomId,
        senderProfile: { name: currentUser.name, avatarUrl: currentUser.avatarUrl, isBot: false }
      };
      connectedPeers.current.forEach(p => { if (p.open) p.send(msg); });
      setMessages(prev => [...prev, { ...msg, text: `ユーザー ${args} をキックしました`, type: 'system' }]);
      return;
    }

    if (command === '/ban' && args) {
      const msg = {
        id: uuidv4(),
        senderId: currentUser.id,
        text: 'ban',
        timestamp: Date.now(),
        type: 'ban',
        targetId: args,
        roomId: activeRoomId,
        senderProfile: { name: currentUser.name, avatarUrl: currentUser.avatarUrl, isBot: false }
      };
      connectedPeers.current.forEach(p => { if (p.open) p.send(msg); });
      setMessages(prev => [...prev, { ...msg, text: `ユーザー ${args} をBANしました`, type: 'system' }]);
      return;
    }

    alert("未知のコマンドです");
  };

  // --- Render ---
  if (isLoading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-6 bg-[#020617]">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-2 border-cyan-500/20"></div>
          <div className="absolute inset-0 rounded-full border-2 border-t-cyan-500 animate-spin"></div>
        </div>
        <p className="text-[10px] font-mono tracking-[0.4em] text-cyan-500 animate-pulse uppercase">Connecting Mesh...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="fixed inset-0 flex items-center justify-center p-6 z-50">
        <div className="w-full max-w-md glass-panel rounded-[24px] p-8 relative overflow-hidden border-white/5">
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-gradient-to-tr from-cyan-600 to-blue-600 mx-auto rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.25)] mb-4">
              <Cpu size={28} className="text-white" />
            </div>
            <h1 className="text-2xl font-black text-white italic tracking-tighter font-cyber">NEON CORE</h1>
            <p className="text-xs text-cyan-400 mt-1">Guest または Google でログインしてください</p>
          </div>

          <div className="space-y-4">
            <input
              type="text"
              value={inputName}
              onChange={(e) => setInputName(e.target.value)}
              placeholder="表示名 (任意)"
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white font-mono placeholder:text-slate-700 focus:outline-none focus:border-cyan-500/50"
            />
            <input
              type="text"
              value={inputRoomId}
              onChange={(e) => setInputRoomId(e.target.value)}
              placeholder="ルーム名を入力 (例: LOBBY)"
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white font-mono placeholder:text-slate-700 focus:outline-none focus:border-cyan-500/50"
            />
            
            <button
              type="button"
              onClick={handleGuestLogin}
              disabled={isGuestLoading || !inputRoomId.trim()}
              className={`w-full py-3.5 ${inputRoomId.trim() ? 'bg-white/5 hover:bg-white/10 text-slate-200' : 'bg-white/3 text-slate-400'} font-black rounded-xl text-sm transition-all border border-white/5 disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isGuestLoading ? "接続中..." : "ゲストとして入室"}
            </button>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isGoogleLoading || !inputRoomId.trim()}
              className={`w-full py-3.5 ${inputRoomId.trim() ? 'bg-blue-600 hover:bg-blue-700' : 'opacity-60 cursor-not-allowed'} disabled:opacity-60 disabled:cursor-wait text-white font-black rounded-xl text-sm transition-all`}
            >
              {isGoogleLoading ? "Googleでサインイン中..." : "Googleでログイン"}
            </button>

            {loginError && (
              <div className="mt-2 p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-400 text-sm text-center">
                {loginError}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-transparent text-slate-200 relative font-sans selection:bg-cyan-500/30 overflow-hidden">
      {/* Background & Effects */}
      <div className="fixed inset-0 z-[-1] bg-[#020617]"></div>
      <div className="fixed inset-0 z-[-1] bg-grid opacity-10 pointer-events-none"></div>
      
      {/* Sidebar */}
      <Sidebar 
        currentUser={currentUser}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        joinedRooms={joinedRooms}
        activeRoomId={activeRoomId}
        onSelectRoom={setActiveRoomId}
        onAddRoom={joinRoom.bind(null, currentUser)}
        onRemoveRoom={removeRoom}
        onOpenAdmin={() => setIsAdminModalOpen(true)}
        onOpenAvatarPicker={() => setIsAvatarPickerOpen(true)}
        onOpenFriendsModal={() => setIsFriendsModalOpen(true)}
        onOpenPluginModal={setActivePluginModal}
        credits={credits}
        friendsCount={friends.length}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col w-full bg-transparent">
        {/* Header */}
        <header className="h-20 lg:h-24 px-6 sm:px-10 flex items-center justify-between z-20 glass-panel border-0 border-b border-white/5 shrink-0">
          <div className="flex items-center gap-6">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-3 bg-white/5 rounded-xl border border-white/10 text-cyan-500">
              <Menu size={20} />
            </button>
            <div className="space-y-0.5">
              <div className="flex items-center gap-4">
                <h2 className="text-xl sm:text-2xl font-black text-white uppercase italic font-cyber tracking-tight drop-shadow-cyan">
                  # {activeRoomId}
                </h2>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}?room=${activeRoomId}`);
                    alert("招待リンクをコピーしました");
                  }}
                  className="p-1.5 bg-white/5 text-slate-400 hover:text-white rounded-lg transition-all"
                >
                  <Copy size={14} />
                </button>
              </div>
              <div className="flex items-center gap-3">
                <div className={`flex items-center gap-1.5 px-3 py-0.5 rounded-full border text-[8px] font-black font-mono tracking-widest ${connectionStatus === 'connected' ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'}`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${connectionStatus === 'connected' ? 'bg-cyan-400 shadow-[0_0_8px_#00f2ff]' : 'bg-rose-400'}`}></div>
                  {connectionStatus === 'connected' ? 'SECURE_LINK_ACTIVE' : 'OFFLINE'}
                </div>
                {peers.length > 0 && (
                  <button onClick={() => setShowNetworkStats(true)} className="text-[8px] font-black text-slate-500 font-mono uppercase hover:text-cyan-400 transition-colors cursor-pointer">
                    {peers.length} PEERS / 📡
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-6">
            <div className="text-right">
              <p className="text-[8px] text-slate-500 font-black tracking-[0.2em] uppercase">Core Credits</p>
              <p className="text-sm font-mono text-cyan-400 font-black drop-shadow-cyan">{credits.toLocaleString()} CR</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
              <Globe size={18} className="text-slate-400" />
            </div>
          </div>
        </header>

        {/* View Content */}
        {activeRoomId === 'SHOP' ? (
          <ShopView 
            credits={credits} 
            updateCredits={(amount) => {
              setCredits(prev => {
                const newCredits = prev + amount;
                localStorage.setItem(STORAGE_KEYS.CREDITS, newCredits.toString());
                return newCredits;
              });
            }} 
          />
        ) : (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto p-6 sm:p-10 space-y-10 custom-scrollbar">
              <div className="max-w-4xl mx-auto space-y-8">
                {messages.length === 0 && (
                  <div className="h-64 flex flex-col items-center justify-center opacity-20">
                    <Lock size={40} className="mb-4 text-cyan-500" />
                    <p className="text-[9px] font-cyber tracking-widest uppercase text-cyan-400">End-to-End Encryption Mesh Ready</p>
                  </div>
                )}
                {messages.map(msg => (
                  <ChatMessage 
                    key={msg.id} 
                    message={msg} 
                    sender={knownUsers[msg.senderId] ? {
                      ...knownUsers[msg.senderId],
                      id: msg.senderId,
                      avatarUrl: knownUsers[msg.senderId].avatarUrl,
                      name: knownUsers[msg.senderId].name,
                      isBot: false
                    } : {
                      name: msg.senderProfile?.name || "User",
                      avatarUrl: msg.senderProfile?.avatarUrl || DEFAULT_AVATAR,
                      id: msg.senderId,
                      isBot: false
                    }}
                    isCurrentUser={msg.senderId === currentUser.id}
                  />
                ))}
                <div ref={messagesEndRef} />
              </div>
            </div>
            <div className="max-w-4xl w-full mx-auto px-6 py-6 shrink-0">
              <MessageInput onSendMessage={handleSendMessage} disabled={connectionStatus !== 'connected'} />
            </div>
          </div>
        )}
      </div>

      {/* Settings Button */}
      <button 
        onClick={() => setIsSettingsOpen(true)}
        title="設定"
        className="fixed bottom-24 left-6 z-50 bg-white/6 text-white p-3 rounded-2xl shadow-lg hover:scale-105 active:scale-95 transition-all border border-white/10"
      >
        <Settings size={18} />
      </button>

      {/* Modals */}
      <AdminModal 
        isOpen={isAdminModalOpen} 
        onClose={() => setIsAdminModalOpen(false)} 
        isAdmin={currentUser.isAdmin || false}
        onLogin={(pass: string) => {
          if (pass === "keikei0429") {
            const updated = { ...currentUser, isAdmin: true };
            setCurrentUser(updated);
            localStorage.setItem(STORAGE_KEYS.IS_ADMIN, 'true');
            return true;
          }
          return false;
        }}
        onlineUsers={onlineUsers.map(u => u.id)} // Mock online users for now, or use peers
        knownUsers={knownUsers}
        onExecuteCommand={handleExecuteCommand}
        currentUserId={currentUser.id}
      />

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed top-12 left-0 right-0 z-[100] flex justify-center p-6 pointer-events-none">
          <div className="pointer-events-auto glass-panel p-6 rounded-2xl border border-white/10 max-w-sm w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-black">設定</h3>
              <button onClick={() => setIsSettingsOpen(false)} className="p-2 text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-slate-400">表示名</label>
                <input 
                  value={inputName} 
                  onChange={(e) => setInputName(e.target.value)} 
                  className="w-full mt-2 bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-white"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">アイコン</label>
                <div className="flex items-center gap-4 mt-2">
                  <img src={avatarUrl} alt="avatar" className="w-12 h-12 rounded-full object-cover" />
                  <button type="button" onClick={() => setIsAvatarPickerOpen(true)} className="py-2 px-3 bg-white/5 rounded-xl border border-white/10">
                    アイコンを選択
                  </button>
                </div>
              </div>
              <div className="pt-2 border-t border-white/5">
                <label className="text-xs text-slate-400">設定</label>
                <div className="mt-2 space-y-2">
                  <label className="flex items-center justify-between text-sm">
                    <span>通知をミュート</span>
                    <input 
                      type="checkbox" 
                      checked={isMuted} 
                      onChange={(e) => {
                        setIsMuted(e.target.checked);
                        localStorage.setItem('chat_app_mute_notifications_v1', e.target.checked ? 'true' : 'false');
                      }} 
                    />
                  </label>
                  <label className="flex items-center justify-between text-sm">
                    <span>既読を表示</span>
                    <input 
                      type="checkbox" 
                      checked={showReadReceipts} 
                      onChange={(e) => {
                        setShowReadReceipts(e.target.checked);
                        localStorage.setItem('chat_app_read_receipts_v1', e.target.checked ? 'true' : 'false');
                      }} 
                    />
                  </label>
                </div>
              </div>
            </div>
            <div className="flex gap-3 justify-end mt-4">
              <button onClick={() => setIsSettingsOpen(false)} className="py-2 px-4 bg-white/5 rounded-xl border border-white/10">キャンセル</button>
              <button 
                onClick={async () => {
                  const newName = inputName.trim() || currentUser.name;
                  const newAvatar = avatarUrl || currentUser.avatarUrl;
                  
                  const updated = { ...currentUser, name: newName, avatarUrl: newAvatar };
                  setCurrentUser(updated);
                  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updated));
                  setIsSettingsOpen(false);
                }} 
                className="py-2 px-4 bg-cyan-600 text-white rounded-xl"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      <AvatarPickerModal 
        isOpen={isAvatarPickerOpen} 
        onClose={() => setIsAvatarPickerOpen(false)} 
        currentAvatar={avatarUrl} 
        onSelect={(url: string) => {
          setAvatarUrl(url);
          if (!isSettingsOpen) {
             const updated = { ...currentUser, avatarUrl: url };
             setCurrentUser(updated);
             localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updated));
          }
        }} 
      />

      <FriendsModal 
        isOpen={isFriendsModalOpen} 
        onClose={() => setIsFriendsModalOpen(false)} 
        currentUser={currentUser}
        friends={friends}
        pendingRequests={pendingRequests}
        onSendRequest={handleSendFriendRequest}
        onAcceptRequest={handleAcceptFriendRequest}
        onRejectRequest={handleRejectFriendRequest}
        onRemoveFriend={handleRemoveFriend}
        onStartDm={(id: string) => {
          const dmRoomId = `DM-${id.substring(0, 5)}`;
          joinRoom(currentUser, dmRoomId);
          setIsFriendsModalOpen(false);
        }}
      />

      <NetworkStatsModal 
        isOpen={showNetworkStats} 
        onClose={() => setShowNetworkStats(false)} 
        connectedPeers={networkStats.connectedPeers} 
        roomMembers={networkStats.roomMembers} 
        averageLatency={networkStats.averageLatency} 
        lastUpdate={networkStats.lastUpdate} 
      />

      <OnlineUsersModal 
        isOpen={showOnlineUsers} 
        onClose={() => setShowOnlineUsers(false)} 
        onlineUsers={onlineUsers} 
        currentUserId={currentUser.id} 
      />

      {/* Plugin Modals */}
      {pluginRegistry.getModals().map(({ plugin, component: ModalComponent }) => (
        <ModalComponent 
          key={plugin.id}
          isOpen={activePluginModal === plugin.id}
          onClose={() => setActivePluginModal(null)}
          context={{
            currentUser,
            activeRoomId,
            sendMessage: handleSendMessage,
            chatMessages: messages,
            pluginStorage: localStorage
          }}
        />
      ))}
    </div>
  );
}
