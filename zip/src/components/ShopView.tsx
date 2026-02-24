import React, { useState, useMemo, useEffect } from 'react';
import { 
  ShoppingBag, Zap, Shield, Calendar, Monitor, 
  Check, Lock, AlertCircle, Key, X 
} from 'lucide-react';

// --- Shop Data ---
export const SHOP_ITEMS = [
  { id: 'ext_voice_hq', title: 'HQ Voice Codec', price: 0, category: 'extensions', desc: '高音質ボイスコール機能を有効化。', longDesc: '軍事レベルの圧縮アルゴリズムを使用した高帯域幅音声コーデック。ノイズキャンセリング機能と3Dオーディオ処理を含み、まるで隣にいるかのような通話品質を提供します。', imageUrl: 'https://images.unsplash.com/photo-1555353540-64580b51c258?q=80&w=400&auto=format&fit=crop', rarity: 'common' },
  { id: 'ext_voting', title: 'Voting System Pro', price: 0, category: 'extensions', desc: 'チャット欄の投票ボタンを有効化。', longDesc: '分散型台帳技術を応用した改ざん不可能な投票システム。グループ内での意思決定を迅速かつ公正に行うための必須モジュール。', imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=400&auto=format&fit=crop', rarity: 'common' },
  { id: 'stamp_neon', title: 'Neon Emotion', price: 200, category: 'stickers', desc: '光る表情アイコンセット', longDesc: '夜の街に輝くネオンサインをモチーフにしたエモーションパック。感情を鮮烈な光で表現したいユーザー向け。', imageUrl: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Smilies/Star-Struck.png', rarity: 'common' },
  { id: 'stamp_pixel', title: 'Pixel Cat', price: 300, category: 'stickers', desc: '8bitスタイルの猫スタンプ', longDesc: 'レトロな8bitコンソールから抜け出してきたデジタルキャット。懐かしさと可愛さを兼ね備えたクラシックなデザイン。', imageUrl: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Animals/Cat%20Face.png', rarity: 'common' },
  { id: 'stamp_meme', title: 'Meme Face', price: 400, category: 'stickers', desc: 'インターネットで人気のミームたち', longDesc: 'ネットカルチャーの歴史を彩る有名な表情集。言葉では伝えきれない皮肉やユーモアを表現するのに最適。', imageUrl: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Smilies/Clown%20Face.png', rarity: 'common' },
  { id: 'stamp_cyber', title: 'Cyber Punk', price: 500, category: 'stickers', desc: '未来的なリアクション集', longDesc: 'サイバネティックな改造を受けたキャラクターやドロイドたちのスタンプ。無機質な中にも確かな感情が宿る。', imageUrl: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Smilies/Robot.png', rarity: 'rare' },
  { id: 'stamp_animals_3d', title: '3D Animals', price: 600, category: 'stickers', desc: '立体的な動物たちのスタンプ', longDesc: '最新のレンダリング技術で描かれた、ふわふわで立体的な動物たち。触れそうなほどの質感がチャットを和ませる。', imageUrl: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Animals/Dog%20Face.png', rarity: 'rare' },
  { id: 'stamp_retro_2', title: 'Retro Pixel', price: 350, category: 'stickers', desc: '懐かしいゲーム風アイコン', longDesc: '古き良き時代のガジェットやアイテムをピクセルアートで再現。フロッピーディスクを知らない世代にも。', imageUrl: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Floppy%20Disk.png', rarity: 'common' },
  { id: 'stamp_ghost', title: 'Spooky', price: 777, category: 'stickers', desc: 'ちょっと不気味で可愛いお化けたち', longDesc: 'デジタル世界を彷徨うゴーストたちのパック。ハロウィンシーズンに限らず、ちょっとした悪戯心に。', imageUrl: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Smilies/Ghost.png', rarity: 'epic' },
  { id: 'stamp_gamer', title: 'Gamer Life', price: 800, category: 'stickers', desc: 'ゲーマーのためのスタンプ', longDesc: '「GG」「AFK」などのゲーマー用語や象徴的なアイテムを詰め込んだパック。戦友とのコミュニケーションに。', imageUrl: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Activities/Video%20Game.png', rarity: 'rare' },
  { id: 'stamp_anime', title: 'Anime Style', price: 450, category: 'stickers', desc: 'アニメ調の豊かな表情', longDesc: '日本のアニメーションスタイルにインスパイアされた、感情表現豊かなキャラクターセット。オーバーリアクション気味なあなたに。', imageUrl: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Smilies/Face%20with%20Peeking%20Eye.png', rarity: 'common' },
  { id: 'stamp_vapor', title: 'Vapor Wave', price: 666, category: 'stickers', desc: '美的・AESTHETIC', longDesc: '90年代のWebデザイン、パステルカラー、そして彫刻。ノスタルジックでシュールなヴェイパーウェイヴの世界観。', imageUrl: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Gem%20Stone.png', rarity: 'rare' },
  { id: 'stamp_crypto', title: 'Crypto Bro', price: 999, category: 'stickers', desc: 'To The Moon!', longDesc: '相場の変動に一喜一憂するトレーダーのためのスタンプ。ロケット、ダイヤモンドハンド、そして暴落。', imageUrl: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Money%20Bag.png', rarity: 'epic' },
  { id: 'wp_matrix', title: 'Matrix Rain', price: 800, category: 'wallpapers', desc: '流れるデジタルコードの背景', longDesc: '緑色のコードが無限に降り注ぐ、伝説的なサイバー空間の入り口。システムへの没入感を高める。', imageUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=400&auto=format&fit=crop', rarity: 'rare' },
  { id: 'wp_sunset', title: 'Synthwave Sunset', price: 800, category: 'wallpapers', desc: 'レトロフューチャーな夕日', longDesc: '80年代の想像した未来。紫色の空とグリッド状の大地、そして沈まない太陽。ドライブのお供に。', imageUrl: 'https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?q=80&w=400&auto=format&fit=crop', rarity: 'rare' },
  { id: 'wp_space', title: 'Deep Space', price: 1000, category: 'wallpapers', desc: '動く星空のライブ壁紙', longDesc: '高解像度でキャプチャされた深宇宙の星雲。静寂と無限の可能性を感じさせる落ち着いたテーマ。', imageUrl: 'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?q=80&w=400&auto=format&fit=crop', rarity: 'epic' },
  { id: 'wp_city_night', title: 'Cyber City', price: 1200, category: 'wallpapers', desc: 'ネオン輝く未来都市の夜景', longDesc: '雨に濡れたアスファルトと乱立する高層ビル、そしてネオンサイン。サイバーパンクの王道を行く夜景。', imageUrl: 'https://images.unsplash.com/photo-1555680202-c86f0e12f086?q=80&w=400&auto=format&fit=crop', rarity: 'epic' },
  { id: 'wp_nature_zen', title: 'Zen Garden', price: 1500, category: 'wallpapers', desc: '静寂な日本庭園の風景', longDesc: 'デジタルデトックスのための空間。枯山水と苔の緑が、情報の洪水を中和する。', imageUrl: 'https://images.unsplash.com/photo-1584792601734-d03da2b80053?q=80&w=400&auto=format&fit=crop', rarity: 'legendary' },
  { id: 'wp_glitch', title: 'Glitch Art', price: 2000, category: 'wallpapers', desc: 'カオスでアーティスティックな歪み', longDesc: '意図的なデータ破損が生み出す美。システムエラーすらもアートに変える前衛的な背景。', imageUrl: 'https://images.unsplash.com/photo-1592609931095-54a2168ae893?q=80&w=400&auto=format&fit=crop', rarity: 'legendary' },
  { id: 'wp_circuit', title: 'Blue Circuit', price: 900, category: 'wallpapers', desc: '青く発光する回路図', longDesc: 'マザーボードの深層部をイメージした回路パターン。論理的思考を加速させる。', imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=400&auto=format&fit=crop', rarity: 'rare' },
  { id: 'wp_void', title: 'The Void', price: 2500, category: 'wallpapers', desc: '完全なる虚無', longDesc: '光すら脱出できないブラックホールの事象の地平線。圧倒的な黒がチャットの文字を際立たせる。', imageUrl: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?q=80&w=400&auto=format&fit=crop', rarity: 'legendary' },
  { id: 'wp_arcade', title: 'Arcade Hall', price: 700, category: 'wallpapers', desc: 'ゲームセンターの喧騒', longDesc: '90年代のゲームセンターの雰囲気を再現。ブラウン管の走査線と薄暗い店内の空気感。', imageUrl: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=400&auto=format&fit=crop', rarity: 'common' },
  { id: 'wp_biolab', title: 'Bio Lab', price: 1100, category: 'wallpapers', desc: '怪しく光る実験室', longDesc: '危険な緑色の液体と培養槽。マッドサイエンティストのためのワークスペース。', imageUrl: 'https://images.unsplash.com/photo-1530026405186-ed1f139313f8?q=80&w=400&auto=format&fit=crop', rarity: 'epic' },
  { id: 'sys_admin_key', title: 'Root Access Key', price: 99999, category: 'system', desc: '管理者パネルへのアクセスコード。', longDesc: 'システムの最深部「Root」へのアクセス権を付与する暗号化キー。このアイテムの所持自体がステータスとなる。', isSpecial: true, secretContent: 'Code: keikei0429', rarity: 'legendary' }
];

interface ShopViewProps {
  credits: number;
  updateCredits: (amount: number) => void;
  onEquipItem?: (id: string, category: string, imageUrl: string) => void;
}

export const ShopView: React.FC<ShopViewProps> = ({ credits, updateCredits, onEquipItem }) => {
  const [unlockedItems, setUnlockedItems] = useState<string[]>([]);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  useEffect(() => {
    const saved = localStorage.getItem('chat_app_unlocked_items_v1');
    if (saved) {
      setUnlockedItems(JSON.parse(saved));
    }
  }, []);

  const sections = useMemo(() => {
    // Simple pseudo-random daily rotation based on date
    const today = new Date().toISOString().slice(0, 10);
    const seed = parseInt(today.replace(/-/g, ''));
    const random = (seed: number) => {
      const x = Math.sin(seed++) * 10000;
      return x - Math.floor(x);
    };

    const extensions = SHOP_ITEMS.filter(i => i.category === 'extensions' || i.category === 'system');
    
    // Shuffle non-extension items for daily rotation
    let others = [...SHOP_ITEMS.filter(i => i.category !== 'extensions' && i.category !== 'system')];
    let m = others.length, t, i;
    let currentSeed = seed;
    while (m) {
      i = Math.floor(random(currentSeed) * m--);
      currentSeed++;
      t = others[m];
      others[m] = others[i];
      others[i] = t;
    }
    
    const dailyItems = others.slice(0, 10); // Show 10 random items daily

    return [
      {
        title: "機能拡張 (Extensions)",
        id: "extensions",
        icon: <Monitor className="text-cyan-400" size={18} />,
        color: "cyan",
        description: "システムの機能を追加・強化します",
        items: extensions.filter(i => i.category === 'extensions')
      },
      {
        title: "本日のピックアップ (Daily)",
        id: "daily",
        icon: <Calendar className="text-amber-400" size={18} />,
        color: "amber",
        description: "24時間限定のラインナップ",
        items: dailyItems
      },
      {
        title: "システム権限",
        id: "system",
        icon: <Key className="text-rose-500" size={18} />,
        color: "rose",
        description: "高度なアクセス権限",
        items: extensions.filter(i => i.category === 'system')
      }
    ];
  }, []);

  const handlePurchase = (item: any) => {
    if (unlockedItems.includes(item.id)) return;

    const currentCredits = Number(credits);
    const price = Number(item.price);

    if (price === 0) {
      const newUnlocked = [...unlockedItems, item.id];
      setUnlockedItems(newUnlocked);
      localStorage.setItem('chat_app_unlocked_items_v1', JSON.stringify(newUnlocked));
      alert(`「${item.title}」を有効化しました！`);
      return;
    }

    if (currentCredits < price) {
      const missing = price - currentCredits;
      alert(`残高不足です！\n\n現在の所持金: ${currentCredits.toLocaleString()} CR\n必要金額: ${price.toLocaleString()} CR\n不足: ${missing.toLocaleString()} CR\n\nミニゲームでクレジットを稼いでください。`);
      return;
    }

    if (window.confirm(`「${item.title}」を購入しますか？\n消費: ${price.toLocaleString()} CR`)) {
      updateCredits(-price);
      const newUnlocked = [...unlockedItems, item.id];
      setUnlockedItems(newUnlocked);
      localStorage.setItem('chat_app_unlocked_items_v1', JSON.stringify(newUnlocked));
      
      if (item.category === 'stickers') {
        alert(`購入完了！\nスタンプ「${item.title}」がチャット欄に追加されました。`);
      } else if (item.category === 'wallpapers') {
        alert(`購入完了！\n壁紙「${item.title}」を装備可能です。`);
      } else {
        alert(`購入完了！\n「${item.title}」を入手しました。`);
      }
      setSelectedItem(null);
    }
  };

  const handleEquip = (item: any) => {
    if (onEquipItem && item.imageUrl) {
      onEquipItem(item.id, item.category || 'unknown', item.imageUrl);
      setSelectedItem(null);
    }
  };

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar animate-in fade-in duration-700 relative">
      {/* Shop Header / Nav */}
      <div className="sticky top-0 z-30 w-full backdrop-blur-md border-b border-white/5 bg-[#050505]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar mask-gradient-right max-w-[60%] sm:max-w-none">
              <button onClick={() => scrollToSection('games')} className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase text-slate-400 hover:text-white hover:bg-white/5 transition-all flex items-center gap-1.5 whitespace-nowrap">
                <Zap size={12} /> Games
              </button>
              <div className="w-px h-3 bg-white/10 mx-1"></div>
              {sections.map(section => (
                <button 
                  key={section.id}
                  onClick={() => scrollToSection(section.id)}
                  className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase text-slate-400 hover:text-white hover:bg-white/5 transition-all flex items-center gap-1.5 whitespace-nowrap"
                >
                  {section.icon} {section.title.split(' ')[0]}
                </button>
              ))}
            </div>
            
            <div className="bg-slate-900 border border-amber-500/30 px-4 py-2 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.5)] flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
              <span className="text-amber-500 font-black text-lg font-mono tracking-widest">{credits.toLocaleString()} CR</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 pb-32 pt-12">
        <div className="mb-16">
          <h2 className="text-4xl sm:text-6xl font-black text-white italic tracking-tighter mb-4 flex items-center gap-4">
            <ShoppingBag className="w-10 h-10 sm:w-14 sm:h-14 text-indigo-500" />
            NEON MARKET
          </h2>
          <p className="text-slate-500 font-bold uppercase tracking-[0.3em] text-xs sm:text-sm font-mono">
            Digital Assets & System Upgrades
          </p>
        </div>

        {/* Sections */}
        <div className="space-y-24">
          {sections.map((section) => (
            <div key={section.id} id={section.id} className="scroll-mt-32">
              <div className="sticky top-20 z-20 bg-black/80 backdrop-blur-xl py-4 mb-6 border-b border-white/5 flex items-center gap-3">
                <div className={`p-2.5 rounded-xl border border-white/5 ${
                  section.color === 'amber' ? 'bg-amber-500/10 text-amber-500' :
                  section.color === 'emerald' ? 'bg-emerald-500/10 text-emerald-500' :
                  section.color === 'violet' ? 'bg-violet-500/10 text-violet-500' :
                  section.color === 'cyan' ? 'bg-cyan-500/10 text-cyan-500' :
                  'bg-rose-500/10 text-rose-500'
                }`}>
                  {section.icon}
                </div>
                <div>
                  <h3 className="text-lg font-black text-white uppercase tracking-wider">{section.title}</h3>
                  <p className="text-[10px] text-slate-500 font-bold tracking-widest">{section.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {section.items.map((item) => {
                  const isUnlocked = unlockedItems.includes(item.id);
                  const canAfford = Number(credits) >= Number(item.price);
                  const isFree = Number(item.price) === 0;

                  return (
                    <div key={item.id} className={`bg-[#0A0A0A] border p-5 rounded-[24px] transition-all group relative overflow-hidden flex flex-col hover:-translate-y-1 hover:shadow-2xl ${
                      item.isSpecial ? 'border-rose-500/30 shadow-[0_0_20px_rgba(244,63,94,0.05)] hover:border-rose-500/60' :
                      item.rarity === 'legendary' ? 'border-amber-500/30 hover:border-amber-500/60 shadow-[0_0_20px_rgba(245,158,11,0.1)]' :
                      'border-white/5 hover:border-indigo-500/40'
                    }`}>
                      {item.isSpecial && (
                        <div className="absolute top-0 right-0 bg-rose-500 text-white text-[9px] font-black px-3 py-1 rounded-bl-xl uppercase tracking-widest z-10 shadow-lg">SECRET</div>
                      )}
                      {item.rarity && item.rarity !== 'common' && (
                        <div className={`absolute top-0 right-0 text-[9px] font-black px-3 py-1 rounded-bl-xl uppercase tracking-widest z-10 shadow-lg ${
                          item.rarity === 'legendary' ? 'bg-amber-500 text-black' :
                          item.rarity === 'epic' ? 'bg-purple-600 text-white' :
                          'bg-indigo-500 text-white'
                        }`}>
                          {item.rarity}
                        </div>
                      )}

                      {item.imageUrl && (
                        <div className="w-full aspect-[4/3] mb-4 rounded-xl overflow-hidden bg-black border border-white/5 relative group-hover:border-white/10 transition-all">
                          <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-80 group-hover:opacity-100" />
                          {isUnlocked && (
                            <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-[2px]">
                              <div className="bg-emerald-500 text-black p-2 rounded-full shadow-[0_0_20px_rgba(16,185,129,0.5)]">
                                <Check size={20} strokeWidth={3} />
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex justify-between items-start mb-1.5">
                        <h4 className={`text-base font-black italic ${item.isSpecial ? 'text-rose-400' : 'text-white'}`}>{item.title}</h4>
                        <button onClick={() => setSelectedItem(item)} className="text-slate-500 hover:text-white transition-colors" title="詳細を見る">
                          <AlertCircle size={16} />
                        </button>
                      </div>

                      <div className="text-slate-500 text-xs font-medium mb-6 leading-relaxed flex-1 min-h-[40px]">
                        {item.isSpecial ? (
                          isUnlocked ? (
                            <div className="p-2.5 bg-rose-500/5 border border-rose-500/20 rounded-lg text-rose-300 font-mono font-bold animate-pulse text-[10px]">
                              {item.secretContent}
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-slate-600">
                              <Lock size={12} />
                              <span>{item.desc}</span>
                            </div>
                          )
                        ) : (
                          <p>{item.desc}</p>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-auto pt-4 border-t border-white/5">
                        <span className={`font-mono font-bold text-xs flex items-center gap-1.5 ${isUnlocked ? 'text-emerald-500' : canAfford ? 'text-white' : 'text-rose-500'}`}>
                          {isUnlocked ? <Check size={12} /> : <ShoppingBag size={12} className="text-slate-600" />}
                          {isUnlocked ? 'OWNED' : isFree ? 'FREE' : `${item.price.toLocaleString()} CR`}
                        </span>
                        
                        {isUnlocked && item.category === 'wallpapers' ? (
                          <button 
                            onClick={() => handleEquip(item)}
                            className="px-4 py-2.5 rounded-xl text-[10px] font-black transition-all uppercase tracking-widest border bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:shadow-[0_0_25px_rgba(16,185,129,0.5)] active:scale-95"
                          >
                            EQUIP
                          </button>
                        ) : (
                          <button 
                            onClick={() => handlePurchase(item)}
                            disabled={isUnlocked}
                            className={`px-4 py-2.5 rounded-xl text-[10px] font-black transition-all uppercase tracking-widest border flex items-center gap-1.5 
                                ${isUnlocked 
                                  ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-default' 
                                  : canAfford 
                                    ? 'bg-white text-black hover:bg-slate-200 border-white shadow-[0_0_15px_rgba(255,255,255,0.3)] active:scale-95' 
                                    : 'bg-slate-900 text-slate-600 border-slate-800 hover:bg-slate-800 hover:text-slate-400 cursor-pointer'
                                }`}
                          >
                            {isUnlocked ? 'INSTALLED' : (
                              <>
                                {item.isSpecial ? <Lock size={12} /> : <Zap size={12} />}
                                {!canAfford && !isFree ? 'NO FUNDS' : 'GET'}
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Item Details Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center bg-black/95 backdrop-blur-xl p-4 animate-in fade-in duration-300">
          <div className="bg-[#0A0A0A] w-full max-w-2xl rounded-[32px] border border-white/10 shadow-2xl overflow-hidden flex flex-col md:flex-row animate-in zoom-in-95 duration-300 relative">
            <button onClick={() => setSelectedItem(null)} className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-white/10 rounded-full text-white z-10 transition-colors">
              <X size={20} />
            </button>
            
            <div className="w-full md:w-1/2 bg-black/50 relative group">
              <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none"></div>
              {selectedItem.imageUrl && (
                <img src={selectedItem.imageUrl} className="w-full h-full object-cover" alt={selectedItem.title} />
              )}
              <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
                {selectedItem.rarity && (
                  <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${
                    selectedItem.rarity === 'legendary' ? 'bg-amber-500 text-black' :
                    selectedItem.rarity === 'epic' ? 'bg-purple-600 text-white' :
                    'bg-slate-800 text-white'
                  }`}>
                    {selectedItem.rarity}
                  </span>
                )}
              </div>
            </div>

            <div className="w-full md:w-1/2 p-8 flex flex-col">
              <div className="mb-6">
                <h2 className="text-3xl font-black text-white italic tracking-tighter mb-2">{selectedItem.title}</h2>
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-xs font-mono text-slate-500 uppercase tracking-widest">{selectedItem.category}</span>
                  <div className="h-px bg-white/10 flex-1"></div>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed font-medium">
                  {selectedItem.longDesc || selectedItem.desc}
                </p>
              </div>

              <div className="mt-auto space-y-4">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">PRICE</span>
                  <div className="flex items-center gap-2 text-xl font-black text-white font-mono">
                    {selectedItem.price === 0 ? 'FREE' : selectedItem.price.toLocaleString()} <span className="text-amber-500 text-sm">CR</span>
                  </div>
                </div>

                {unlockedItems.includes(selectedItem.id) ? (
                  selectedItem.category === 'wallpapers' ? (
                    <button 
                      onClick={() => handleEquip(selectedItem)}
                      className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl uppercase tracking-widest transition-all shadow-lg shadow-emerald-500/20"
                    >
                      EQUIP NOW
                    </button>
                  ) : (
                    <button disabled className="w-full py-4 bg-slate-800 text-slate-500 font-black rounded-xl uppercase tracking-widest border border-slate-700 cursor-default">
                      PURCHASED
                    </button>
                  )
                ) : (
                  <button 
                    onClick={() => handlePurchase(selectedItem)}
                    className={`w-full py-4 font-black rounded-xl uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                      Number(credits) >= selectedItem.price 
                        ? 'bg-white text-black hover:bg-slate-200' 
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                    disabled={Number(credits) < selectedItem.price}
                  >
                    {Number(credits) < selectedItem.price ? 'INSUFFICIENT FUNDS' : 'PURCHASE'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
