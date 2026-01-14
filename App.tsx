
import React, { useState, useEffect, useRef } from 'react';
import { 
  Target, CheckCircle, Clock, Users, BookOpen, Brain, Zap, ShieldAlert, Award, 
  MessageSquare, ChevronRight, Plus, Trash2, Play, RotateCcw, Send, 
  Settings, Globe, Moon, Sun, Flame, LogOut, LogIn, Heart, Wallet, Book, Smile, 
  Frown, Meh, Eye, EyeOff, User, Camera, Save, Star, 
  ArrowRight, TrendingUp, Trophy, Calendar, Sparkles, Edit3, Pause, ChevronLeft, ChevronRight as ChevronRightIcon
} from 'lucide-react';
import { Category, Goal, Task, UserStats, JournalEntry, Language, Theme } from './types';
import { TRANSLATIONS, MENU_ITEMS, MOCK_LEADERBOARD, MOCK_CHAT, CATEGORY_ICONS } from './constants';
import { getMotivationalQuote, getAICoachResponse } from './geminiService';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const App: React.FC = () => {
  // --- Global Application State ---
  const [view, setView] = useState<'home' | 'auth' | 'dashboard'>('home');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [lang, setLang] = useState<Language>(() => (localStorage.getItem('tl_lang') as Language) || 'uz');
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('tl_theme') as Theme) || 'dark');
  const [currentUser, setCurrentUser] = useState<any>(() => {
    const saved = localStorage.getItem('tl_active_user');
    return saved ? JSON.parse(saved) : null;
  });

  // --- Auth & Profile Inputs ---
  const [authInput, setAuthInput] = useState({ username: '', password: '', email: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [profileEdit, setProfileEdit] = useState({ username: '', password: '', avatar: '' });

  // --- Dashboard Data ---
  const [userStats, setUserStats] = useState<UserStats>({ points: 0, level: 1, streak: 0, bestStreak: 0, lastLogin: new Date().toISOString() });
  const [goals, setGoals] = useState<Goal[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  
  // --- UI Transient State ---
  const [quote, setQuote] = useState("Yuklanmoqda...");
  const [isPunished, setIsPunished] = useState(false);
  const [timeLockActive, setTimeLockActive] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  
  // Timer State (Vaqt Nazorati) - Dynamic
  const [timerMinutesInput, setTimerMinutesInput] = useState(25);
  const [timerSeconds, setTimerSeconds] = useState(1500); 
  const [totalTimerSeconds, setTotalTimerSeconds] = useState(1500);
  const [timerActive, setTimerActive] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Journal State
  const [journalInput, setJournalInput] = useState("");
  const [journalMood, setJournalMood] = useState("smile");
  const [editingJournalId, setEditingJournalId] = useState<string | null>(null);

  // AI Coach State
  const [coachMessage, setCoachMessage] = useState("");
  const [coachChat, setCoachChat] = useState<{role: 'user' | 'ai', text: string}[]>([]);

  // Community State
  const [chatInput, setChatInput] = useState("");
  const [communityChat, setCommunityChat] = useState(MOCK_CHAT);

  // Modal Inputs
  const [newGoal, setNewGoal] = useState({ title: '', category: Category.EDUCATION, deadline: '' });
  const [newTask, setNewTask] = useState({ title: '', time: '08:00' });

  const t = TRANSLATIONS[lang];

  // --- Initial Setup & Persistence ---
  useEffect(() => {
    if (currentUser) {
      setView('dashboard');
      loadUserData(currentUser.username);
      setProfileEdit({ 
        username: currentUser.username, 
        password: currentUser.password, 
        avatar: currentUser.avatar || `https://ui-avatars.com/api/?name=${currentUser.username}&background=6366f1&color=fff` 
      });
    }
  }, []);

  useEffect(() => {
    if (currentUser && view === 'dashboard') {
      const data = { stats: userStats, goals, tasks, journals };
      localStorage.setItem(`tl_data_${currentUser.username}`, JSON.stringify(data));
    }
    localStorage.setItem('tl_lang', lang);
    localStorage.setItem('tl_theme', theme);
  }, [userStats, goals, tasks, journals, lang, theme, currentUser, view]);

  useEffect(() => {
    if (view === 'dashboard') {
      const fetchQuote = async () => {
        const q = await getMotivationalQuote(lang);
        setQuote(q);
      };
      fetchQuote();
      checkPunishment();
    }
  }, [lang, view]);

  // Timer logic
  useEffect(() => {
    if (timerActive) {
      timerRef.current = window.setInterval(() => {
        setTimerSeconds(prev => {
          if (prev <= 0) {
            clearInterval(timerRef.current!);
            setTimerActive(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [timerActive]);

  const loadUserData = (username: string) => {
    const data = localStorage.getItem(`tl_data_${username}`);
    if (data) {
      const parsed = JSON.parse(data);
      setUserStats(parsed.stats);
      setGoals(parsed.goals);
      setTasks(parsed.tasks);
      setJournals(parsed.journals || []);
    } else {
      setTasks([
        { id: '1', title: 'Erta turish', completed: false, points: 50, time: '06:00' },
        { id: '2', title: 'Kitob o\'qish', completed: false, points: 50, time: '08:00' }
      ]);
    }
  };

  const checkPunishment = () => {
    const lastLoginDate = new Date(userStats.lastLogin).toDateString();
    const today = new Date().toDateString();
    if (lastLoginDate !== today) {
      const incompleteYesterday = tasks.some(t => !t.completed);
      if (incompleteYesterday && userStats.streak > 0) {
        setIsPunished(true);
        setUserStats(prev => ({ ...prev, streak: 0, lastLogin: new Date().toISOString() }));
      } else {
        setUserStats(prev => ({ ...prev, lastLogin: new Date().toISOString() }));
      }
      setTasks(prev => prev.map(t => ({ ...t, completed: false })));
    }
  };

  const handleAuth = () => {
    if (!authInput.username || !authInput.password) {
      setAuthError('Barcha maydonlarni to\'ldiring');
      return;
    }
    const users = JSON.parse(localStorage.getItem('tl_users_list') || '[]');
    if (authMode === 'signup') {
      if (users.find((u: any) => u.username === authInput.username)) {
        setAuthError('Ushbu foydalanuvchi nomi band');
        return;
      }
      const newUser = { 
        username: authInput.username, 
        password: authInput.password, 
        email: authInput.email, 
        avatar: `https://ui-avatars.com/api/?name=${authInput.username}&background=6366f1&color=fff` 
      };
      users.push(newUser);
      localStorage.setItem('tl_users_list', JSON.stringify(users));
      setAuthMode('login');
      setAuthError('Muvaffaqiyatli ro\'yxatdan o\'tdingiz! Kiring.');
    } else {
      const user = users.find((u: any) => u.username === authInput.username && u.password === authInput.password);
      if (user) {
        setCurrentUser(user);
        localStorage.setItem('tl_active_user', JSON.stringify(user));
        loadUserData(user.username);
        setProfileEdit({ username: user.username, password: user.password, avatar: user.avatar });
        setView('dashboard');
      } else {
        setAuthError('Username yoki parol noto\'g\'ri');
      }
    }
  };

  const handleUpdateProfile = () => {
    if (!profileEdit.username) return;
    const users = JSON.parse(localStorage.getItem('tl_users_list') || '[]');
    const updatedUsers = users.map((u: any) => {
      if (u.username === currentUser.username) {
        return { ...u, username: profileEdit.username, password: profileEdit.password, avatar: profileEdit.avatar };
      }
      return u;
    });
    localStorage.setItem('tl_users_list', JSON.stringify(updatedUsers));
    const updatedActive = { ...currentUser, username: profileEdit.username, password: profileEdit.password, avatar: profileEdit.avatar };
    setCurrentUser(updatedActive);
    localStorage.setItem('tl_active_user', JSON.stringify(updatedActive));
    alert("Profil yangilandi!");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('tl_active_user');
    setView('home');
    setAuthInput({ username: '', password: '', email: '' });
  };

  const handleTaskToggle = (id: string) => {
    setTasks(prev => prev.map(task => {
      if (task.id === id) {
        const newStatus = !task.completed;
        if (newStatus) {
          const newPoints = userStats.points + task.points;
          setUserStats(u => ({ 
            ...u, 
            points: newPoints, 
            level: Math.floor(newPoints / 1000) + 1 
          }));
          if (prev.filter(t => t.id !== id).every(t => t.completed)) {
            setUserStats(u => ({ ...u, streak: u.streak + 1, bestStreak: Math.max(u.streak + 1, u.bestStreak) }));
          }
        }
        return { ...task, completed: newStatus };
      }
      return task;
    }));
  };

  const handleSaveJournal = () => {
    if (!journalInput.trim()) return;
    if (editingJournalId) {
      setJournals(journals.map(j => j.id === editingJournalId ? { ...j, content: journalInput, mood: journalMood } : j));
      setEditingJournalId(null);
    } else {
      const entry: JournalEntry = {
        id: Date.now().toString(),
        date: new Date().toLocaleDateString(),
        content: journalInput,
        mood: journalMood
      };
      setJournals([entry, ...journals]);
    }
    setJournalInput("");
  };

  const handleSendMessage = () => {
    if (!chatInput.trim()) return;
    const newMessage = {
      id: Date.now().toString(),
      user: currentUser.username,
      text: chatInput,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setCommunityChat([...communityChat, newMessage]);
    setChatInput("");
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const startFocusSession = () => {
    const total = timerMinutesInput * 60;
    setTotalTimerSeconds(total);
    setTimerSeconds(total);
    setTimerActive(true);
  };

  // --- UI RENDER ---

  if (view === 'home') return (
    <div className="min-h-screen bg-[#020617] overflow-x-hidden selection:bg-indigo-500 selection:text-white">
      <nav className="fixed top-0 w-full z-[100] px-8 py-6 flex justify-between items-center bg-[#020617]/80 border-b border-white/5 backdrop-blur-3xl shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2.5 rounded-2xl shadow-xl shadow-indigo-600/30"><Target className="w-8 h-8 text-white" /></div>
          <span className="text-3xl font-black gradient-text tracking-tighter">TargetLife</span>
        </div>
        <div className="hidden md:flex gap-6 items-center">
          <button onClick={() => { setAuthMode('login'); setView('auth'); }} className="text-sm font-black text-slate-400 hover:text-white transition-all uppercase tracking-widest">KIRISH</button>
          <button onClick={() => { setAuthMode('signup'); setView('auth'); }} className="px-10 py-4 bg-white text-black rounded-2xl text-sm font-black shadow-2xl hover:scale-105 active:scale-95 transition-all">HOZIROQ BOSHLASH</button>
        </div>
        <div className="md:hidden">
          <button onClick={() => { setAuthMode('login'); setView('auth'); }} className="p-3 bg-indigo-600 rounded-xl"><LogIn className="text-white w-6 h-6"/></button>
        </div>
      </nav>

      <header className="relative pt-64 pb-48 px-6 max-w-7xl mx-auto text-center flex flex-col items-center">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-5xl h-[600px] bg-indigo-500/10 blur-[200px] -z-10 rounded-full animate-pulse"></div>
        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-20 duration-1000">
          <div className="inline-flex items-center gap-3 px-6 py-2 bg-indigo-600/10 border border-indigo-500/20 rounded-full text-[12px] font-black uppercase tracking-[0.4em] text-indigo-400">
             <Sparkles className="w-4 h-4" /> MAHSULDORLIK INQILOBI
          </div>
          <h1 className="text-5xl md:text-[11rem] font-black tracking-tighter leading-[0.8] uppercase">
            HAYOTINGIZNI <br/>
            <span className="gradient-text tracking-[-0.04em]">BOSHQARING</span>
          </h1>
          <p className="text-xl md:text-3xl text-slate-400 max-w-4xl mx-auto font-medium leading-relaxed tracking-tight">
            TargetLife — bu shunchaki rejalashtiruvchi emas. Bu o'z hayotini o'yin kabi qiziqarli va professional darajada boshqarmoqchi bo'lganlar uchun elite tizimdir.
          </p>
          <div className="flex flex-col md:flex-row items-center justify-center gap-10 pt-10">
            <button onClick={() => { setAuthMode('signup'); setView('auth'); }} className="px-12 md:px-16 py-6 md:py-8 bg-indigo-600 text-white rounded-[3rem] font-black text-xl md:text-2xl shadow-3xl hover:scale-105 active:scale-95 transition-all flex items-center gap-4">
              SAYOHATNI BOSHLASH <ArrowRight className="w-6 md:w-8 h-6 md:h-8" />
            </button>
          </div>
        </div>
      </header>
    </div>
  );

  if (view === 'auth') return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-4 md:p-6 selection:bg-indigo-500">
      <div className="w-full max-w-xl glass p-8 md:p-16 rounded-[2.5rem] md:rounded-[4rem] shadow-[0_50px_150px_rgba(0,0,0,0.6)] border border-white/10 animate-in zoom-in duration-700">
        <div className="flex justify-center mb-8 md:mb-16">
          <div className="bg-indigo-600 p-4 md:p-5 rounded-[1.5rem] md:rounded-[2rem] shadow-2xl"><Target className="w-10 md:w-12 h-10 md:h-12 text-white" /></div>
        </div>
        <h2 className="text-4xl md:text-5xl font-black text-center mb-4 uppercase tracking-tighter leading-none">{authMode === 'login' ? 'KIRISH' : 'RO\'YXATDAN O\'TISH'}</h2>
        <div className="space-y-6 md:space-y-8 mt-10 md:mt-12">
          {authMode === 'signup' && <input type="email" placeholder="Email" value={authInput.email} onChange={e => setAuthInput({...authInput, email: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] md:rounded-[2rem] px-8 md:px-10 py-5 md:py-6 outline-none font-bold text-lg" />}
          <input placeholder="Username" value={authInput.username} onChange={e => setAuthInput({...authInput, username: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] md:rounded-[2rem] px-8 md:px-10 py-5 md:py-6 outline-none font-bold text-lg" />
          <div className="relative">
            <input type={showPassword ? 'text' : 'password'} placeholder="Parol" value={authInput.password} onChange={e => setAuthInput({...authInput, password: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] md:rounded-[2rem] px-8 md:px-10 py-5 md:py-6 outline-none font-bold text-lg" />
            <button onClick={() => setShowPassword(!showPassword)} className="absolute right-8 top-1/2 -translate-y-1/2 text-slate-500">{showPassword ? <EyeOff /> : <Eye />}</button>
          </div>
          {authError && <div className="p-5 bg-red-500/10 border border-red-500/20 rounded-3xl text-red-500 text-sm font-black text-center">{authError}</div>}
          <button onClick={handleAuth} className="w-full py-6 md:py-8 bg-indigo-600 text-white rounded-[2rem] md:rounded-[2.5rem] font-black uppercase text-lg md:text-xl shadow-3xl hover:scale-[1.03] active:scale-95 transition-all">{authMode === 'login' ? 'KIRISH' : 'RO\'YXATDAN O\'TISH'}</button>
          <div className="flex flex-col gap-4 text-center mt-6">
            <button onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')} className="text-xs font-black text-slate-500 uppercase tracking-widest">{authMode === 'login' ? "Hisobingiz yo'qmi? Ro'yxatdan o'ting" : "Hisobingiz bormi? Kiring"}</button>
            <button onClick={() => setView('home')} className="flex items-center justify-center gap-2 text-[10px] md:text-xs font-black text-indigo-500 uppercase tracking-[0.3em] hover:text-white transition-colors group">
              <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> BOSH SAHIFAGA QAYTISH
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`flex flex-col lg:flex-row min-h-screen w-full transition-colors duration-500 overflow-hidden ${theme === 'dark' ? 'bg-[#020617] text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      {/* SIDEBAR */}
      <aside className={`w-full lg:w-[320px] lg:h-screen lg:flex-shrink-0 border-r transition-all duration-300 z-[100] flex flex-col ${theme === 'dark' ? 'glass-dark border-white/5 bg-[#020617]/90' : 'bg-white border-slate-200 shadow-2xl'}`}>
        <div className="hidden lg:flex items-center gap-4 mb-10 px-8 py-10 shrink-0">
          <div className="bg-indigo-600 p-2.5 rounded-2xl shadow-xl shadow-indigo-600/40"><Target className="w-8 h-8 text-white" /></div>
          <h1 className="text-3xl font-black tracking-tighter gradient-text">TargetLife</h1>
        </div>
        
        <nav className="flex lg:flex-col w-full gap-2 p-3 lg:px-6 overflow-x-auto lg:overflow-visible scrollbar-hide shrink-0">
          {MENU_ITEMS.map(item => (
            <button key={item.id} onClick={() => setActiveTab(item.id)} className={`flex items-center gap-4 px-5 py-4 rounded-[1.5rem] transition-all duration-300 min-w-max flex-1 lg:flex-none ${activeTab === item.id ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-600/30' : theme === 'dark' ? 'text-slate-500 hover:bg-white/5' : 'text-slate-500 hover:bg-slate-100'}`}>
              {item.icon} <span className="text-xs font-black uppercase tracking-widest">{(t as any)[item.label]}</span>
            </button>
          ))}
        </nav>
        
        <div className="hidden lg:block mt-auto p-6 mb-2 shrink-0">
           <div onClick={() => setActiveTab('settings')} className={`p-5 rounded-[2.5rem] border transition-all duration-500 group relative cursor-pointer ${theme === 'dark' ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-slate-100 border-slate-200 shadow-sm'}`}>
              <div className="relative z-10 flex items-center gap-4">
                 <img src={currentUser?.avatar} className="w-12 h-12 rounded-[1.25rem] border-2 border-indigo-600 object-cover" />
                 <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-black truncate text-white">{currentUser?.username}</p>
                    <p className="text-[9px] text-indigo-500 font-black uppercase leading-none mt-1">LVL {userStats.level} PERFORMANCE</p>
                 </div>
                 <ChevronRightIcon className="w-5 h-5 text-slate-600 group-hover:text-indigo-500" />
              </div>
           </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col h-screen overflow-y-auto scrollbar-hide relative bg-[#020617] text-white">
        <div className="p-4 md:p-8 lg:p-16 max-w-[1400px] w-full mx-auto pb-40">
          {/* Header */}
          <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-10 mb-10 md:mb-20">
            <div className="space-y-2">
              <h1 className="text-4xl md:text-5xl lg:text-7xl font-black uppercase tracking-tighter leading-none">{(t as any)[activeTab]}</h1>
              <p className="text-[10px] md:text-[11px] font-black text-indigo-500 uppercase tracking-[0.4em]">Elite Performer: Active</p>
            </div>
            <div className={`px-8 md:px-10 py-4 md:py-5 rounded-[1.5rem] md:rounded-[2rem] border flex items-center gap-4 md:gap-6 ${theme === 'dark' ? 'glass border-white/10' : 'bg-white shadow-xl'}`}>
              <Flame className="w-6 md:w-8 h-6 md:h-8 text-orange-500 animate-pulse" />
              <div className="text-left">
                <p className="text-[8px] md:text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none">STREAK</p>
                <p className="font-black text-2xl md:text-3xl leading-none">{userStats.streak} KUN</p>
              </div>
            </div>
          </header>

          {/* TAB CONTENT: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-12 animate-in fade-in duration-700">
               <div className={`p-8 md:p-12 rounded-[2.5rem] md:rounded-[4rem] border relative overflow-hidden ${theme === 'dark' ? 'glass border-white/10' : 'bg-white shadow-2xl'}`}>
                  <h2 className="text-3xl md:text-4xl lg:text-5xl font-black italic tracking-tighter leading-tight relative z-10">"{quote}"</h2>
                  <Brain className="absolute -right-20 -bottom-20 w-80 h-80 opacity-5" />
               </div>
               <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
                  {[{label:'XP',v:userStats.points,i:<Star/>},{label:'LVL',v:userStats.level,i:<Award/>},{label:'BEST',v:userStats.bestStreak,i:<Flame/>},{label:'EFF',v:'85%',i:<Zap/>}].map((s,i)=>(
                    <div key={i} className={`p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] border ${theme === 'dark' ? 'glass border-white/10' : 'bg-white shadow-xl'}`}>
                       <div className="mb-4 text-indigo-500">{s.i}</div>
                       <p className="text-[8px] md:text-[10px] font-black text-slate-500 uppercase mb-1 tracking-widest">{s.label}</p>
                       <p className="text-3xl md:text-5xl font-black tracking-tighter">{s.v}</p>
                    </div>
                  ))}
               </div>
               <div className={`p-8 md:p-10 rounded-[2rem] md:rounded-[3rem] border ${theme === 'dark' ? 'glass border-white/10' : 'bg-white shadow-xl'}`}>
                 <h3 className="text-2xl md:text-3xl font-black uppercase mb-6 tracking-tight">Haftalik Progress</h3>
                 <div className="h-64 md:h-80 w-full">
                   <ResponsiveContainer width="100%" height="100%">
                     <AreaChart data={[{n:'D',p:400},{n:'S',p:800},{n:'Ch',p:600},{n:'P',p:1200},{n:'J',p:900},{n:'Sh',p:1500},{n:'Y',p:1800}]}>
                       <Area type="monotone" dataKey="p" stroke="#6366f1" fill="#6366f120" strokeWidth={4} />
                       <Tooltip contentStyle={{backgroundColor: '#020617', borderColor: '#334155', borderRadius: '1rem', fontWeight: 'bold'}} />
                     </AreaChart>
                   </ResponsiveContainer>
                 </div>
               </div>
            </div>
          )}

          {/* TAB CONTENT: VAQT NAZORATI (TIME CONTROL) */}
          {activeTab === 'timer' && (
            <div className="grid lg:grid-cols-2 gap-8 md:gap-10 animate-in zoom-in duration-700">
               {/* Adjustable Focus Timer */}
               <div className={`p-10 md:p-14 rounded-[3rem] md:rounded-[4rem] border flex flex-col items-center justify-center space-y-10 ${theme === 'dark' ? 'glass border-white/10' : 'bg-white shadow-2xl'}`}>
                  {!timerActive && (
                    <div className="w-full space-y-8 flex flex-col items-center">
                       <h3 className="text-3xl font-black uppercase tracking-tighter text-center">Fokus vaqtini tanlang</h3>
                       <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
                          {[25, 45, 60, 90].map(mins => (
                            <button key={mins} onClick={() => {setTimerMinutesInput(mins); setTimerSeconds(mins * 60);}} className={`py-4 rounded-2xl font-black transition-all border ${timerMinutesInput === mins ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'}`}>
                              {mins} m
                            </button>
                          ))}
                       </div>
                       <div className="flex flex-col items-center w-full space-y-4">
                          <label className="text-xs font-black uppercase text-slate-500 tracking-widest">Yoki o'zingiz belgilang (minut)</label>
                          <input type="number" value={timerMinutesInput} onChange={e => {const v = parseInt(e.target.value); if(v > 0) {setTimerMinutesInput(v); setTimerSeconds(v * 60);}}} className="w-full md:w-48 bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-center text-3xl font-black outline-none focus:ring-2 focus:ring-indigo-600 transition-all" />
                       </div>
                    </div>
                  )}

                  <div className="relative">
                    <svg className="w-64 h-64 md:w-80 md:h-80 transform -rotate-90">
                      <circle cx="50%" cy="50%" r="40%" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-800" />
                      <circle cx="50%" cy="50%" r="40%" stroke="currentColor" strokeWidth="12" fill="transparent" strokeDasharray={816} strokeDashoffset={timerActive ? (816 - (timerSeconds / totalTimerSeconds) * 816) : 0} className="text-indigo-600 transition-all duration-1000" />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-6xl md:text-7xl font-black font-mono tracking-tighter tabular-nums">{formatTime(timerSeconds)}</span>
                      <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-2">FOCUS TIMER</span>
                    </div>
                  </div>

                  <div className="flex gap-4 w-full">
                    <button onClick={() => timerActive ? setTimerActive(false) : startFocusSession()} className={`flex-1 py-6 rounded-[2rem] font-black uppercase text-lg shadow-xl transition-all flex items-center justify-center gap-3 ${timerActive ? 'bg-orange-600 text-white' : 'bg-indigo-600 text-white'}`}>
                      {timerActive ? <><Pause/> TO'XTATISH</> : <><Play/> BOSHLASH</>}
                    </button>
                    <button onClick={() => { setTimerActive(false); setTimerSeconds(timerMinutesInput * 60); }} className="p-6 bg-white/5 border border-white/10 rounded-[2rem] text-slate-400 hover:text-white transition-all"><RotateCcw/></button>
                  </div>
               </div>

               {/* Time-Lock Incentive */}
               <div className={`p-10 md:p-14 rounded-[3rem] md:rounded-[4rem] border flex flex-col items-center justify-center space-y-10 ${theme === 'dark' ? 'glass border-white/10' : 'bg-white shadow-2xl'}`}>
                  <div className="p-8 md:p-10 bg-red-500/10 rounded-full animate-float"><ShieldAlert className="w-16 md:w-20 h-16 md:h-20 text-red-500" /></div>
                  <h3 className="text-3xl md:text-4xl font-black uppercase tracking-tighter text-center leading-none">ELITE TIME-LOCK</h3>
                  <p className="text-slate-500 text-center text-lg max-w-sm">DIQQAT: Ushbu rejimda barcha chalg'ituvchi narsalar cheklanadi. Faqat ish! Siz tanlagan vaqt davomida ekrandan qochib ketolmaysiz.</p>
                  <button onClick={() => { if(!timerActive) startFocusSession(); setTimeLockActive(true); }} className="w-full py-6 bg-gradient-to-r from-red-600 to-indigo-600 text-white rounded-[2rem] font-black uppercase text-xl shadow-3xl hover:scale-105 active:scale-95 transition-all">TIME-LOCKGA KIRISH</button>
               </div>
            </div>
          )}

          {/* TAB CONTENT: GOALS */}
          {activeTab === 'goals' && (
            <div className="space-y-12 animate-in slide-in-from-right duration-700">
               <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6"><h2 className="text-4xl font-black uppercase tracking-tight">Maqsadlar</h2><button onClick={()=>setIsGoalModalOpen(true)} className="w-full md:w-auto px-10 py-5 bg-indigo-600 text-white rounded-[2rem] font-black shadow-2xl hover:scale-105 active:scale-95 transition-all"><Plus className="inline mr-2"/> YANGI MAQSAD</button></div>
               <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-10">
                  {goals.map(g => (
                    <div key={g.id} className={`p-8 md:p-10 rounded-[2.5rem] md:rounded-[4rem] border ${theme==='dark'?'glass border-white/10':'bg-white shadow-2xl'}`}>
                       <div className="flex justify-between mb-8"><div className="p-4 bg-indigo-600/10 rounded-2xl text-indigo-500">{CATEGORY_ICONS[g.category]}</div><button onClick={()=>setGoals(goals.filter(x=>x.id!==g.id))} className="text-red-500 hover:scale-110 transition-transform"><Trash2/></button></div>
                       <h4 className="text-2xl md:text-3xl font-black mb-10 tracking-tight leading-none line-clamp-2">{g.title}</h4>
                       <div className="space-y-4">
                          <div className="h-4 bg-slate-900 rounded-full overflow-hidden p-1 border border-white/5"><div className="h-full bg-indigo-600 rounded-full transition-all duration-1000 shadow-xl shadow-indigo-600/30" style={{width:`${g.progress}%`}}></div></div>
                          <div className="flex gap-4"><button onClick={()=>setGoals(goals.map(x=>x.id===g.id?{...x,progress:Math.max(0,x.progress-10)}:x))} className="flex-1 py-4 glass rounded-2xl text-xs font-black hover:bg-white/10">-10</button><button onClick={()=>setGoals(goals.map(x=>x.id===g.id?{...x,progress:Math.min(100,x.progress+10)}:x))} className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl text-xs font-black hover:scale-105 transition-all shadow-lg">+10</button></div>
                       </div>
                    </div>
                  ))}
                  {goals.length === 0 && <div className="md:col-span-2 lg:col-span-3 py-20 text-center opacity-30 font-black uppercase tracking-[0.4em]">Ro'yxat bo'sh</div>}
               </div>
            </div>
          )}

          {/* TAB CONTENT: TASKS */}
          {activeTab === 'tasks' && (
            <div className="space-y-12 animate-in slide-in-from-left duration-700">
               <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6"><h2 className="text-4xl font-black uppercase">Kunlik Reja</h2><button onClick={()=>setIsTaskModalOpen(true)} className="w-full md:w-auto px-10 py-5 bg-indigo-600 text-white rounded-[2rem] font-black shadow-2xl hover:scale-105 active:scale-95 transition-all"><Plus className="inline mr-2"/> VAZIFA</button></div>
               <div className="space-y-4 md:space-y-6">
                  {tasks.map(t => (
                    <div key={t.id} className={`p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] border flex items-center gap-6 md:gap-10 transition-all ${t.completed ? 'opacity-30' : theme==='dark'?'glass border-white/10 hover:border-indigo-500/50':'bg-white shadow-2xl'}`}>
                       <button onClick={()=>handleTaskToggle(t.id)} className={`w-12 h-12 md:w-14 md:h-14 rounded-[1.25rem] md:rounded-[1.5rem] border-4 flex items-center justify-center transition-all ${t.completed ? 'bg-indigo-600 border-indigo-600' : 'border-slate-500 hover:border-indigo-500'}`}>{t.completed && <CheckCircle className="w-6 md:w-8 h-6 md:h-8 text-white"/>}</button>
                       <div className="flex-1"><h4 className={`text-xl md:text-3xl font-black tracking-tight ${t.completed ? 'line-through' : ''}`}>{t.title}</h4><p className="text-[10px] font-black text-indigo-500 uppercase mt-2 tracking-widest">{t.time} • +{t.points} PTS</p></div>
                       <button onClick={()=>setTasks(tasks.filter(x=>x.id!==t.id))} className="text-red-500 hover:scale-110 transition-transform"><Trash2 className="w-6 md:w-8 h-6 md:h-8"/></button>
                    </div>
                  ))}
                  {tasks.length === 0 && <div className="py-20 text-center opacity-30 font-black uppercase tracking-[0.4em]">Bugun uchun vazifalar yo'q</div>}
               </div>
            </div>
          )}

          {/* TAB CONTENT: COMMUNITY */}
          {activeTab === 'community' && (
            <div className="grid lg:grid-cols-12 gap-8 md:gap-10 animate-in fade-in duration-700">
               <div className={`lg:col-span-7 p-8 md:p-12 rounded-[2.5rem] md:rounded-[4rem] border ${theme==='dark'?'glass border-white/10':'bg-white shadow-2xl'}`}>
                  <h3 className="text-2xl md:text-3xl font-black uppercase mb-10 md:mb-12 flex items-center gap-4 text-yellow-500"><Trophy/> Liderlar</h3>
                  <div className="space-y-4 md:space-y-6">
                     {MOCK_LEADERBOARD.map((x,i)=>(
                       <div key={x.id} className="flex items-center gap-4 md:gap-6 p-4 md:p-6 rounded-[1.5rem] md:rounded-[2.5rem] bg-white/5 border border-white/5 hover:border-indigo-500/50 transition-colors">
                          <div className="w-6 md:w-8 text-center font-black text-sm md:text-base">{i+1}</div>
                          <img src={x.avatar} className="w-12 h-12 md:w-16 md:h-16 rounded-2xl md:rounded-3xl object-cover border-4 border-slate-900 shadow-xl" />
                          <div className="flex-1 font-black text-sm md:text-xl truncate">{x.name}</div>
                          <div className="font-black text-lg md:text-2xl">{x.points} <span className="text-[8px] md:text-[10px] text-slate-500">XP</span></div>
                       </div>
                     ))}
                  </div>
               </div>
               <div className={`lg:col-span-5 p-8 md:p-12 rounded-[2.5rem] md:rounded-[4rem] border flex flex-col h-[600px] md:h-[700px] ${theme==='dark'?'glass border-white/10':'bg-white shadow-2xl'}`}>
                  <h3 className="text-2xl md:text-3xl font-black uppercase mb-6 md:mb-8 flex items-center gap-4 text-indigo-500"><MessageSquare/> Guruh Chat</h3>
                  <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-hide">
                    {communityChat.map(c => (
                      <div key={c.id} className="p-4 md:p-5 bg-white/5 rounded-[1.25rem] md:rounded-[1.5rem] border border-white/5 relative group">
                        <div className="flex justify-between mb-1"><span className="text-[10px] font-black text-indigo-400 uppercase">{c.user}</span><span className="text-[9px] text-slate-500">{c.time}</span></div>
                        <p className="text-sm md:text-base font-medium leading-relaxed">{c.text}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-8 flex gap-3"><input value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleSendMessage()} className="flex-1 bg-white/5 border border-white/10 rounded-[1.25rem] md:rounded-[1.5rem] px-5 md:px-6 py-3 md:py-4 outline-none focus:ring-2 focus:ring-indigo-600 transition-all" placeholder="Xabar..." /><button onClick={handleSendMessage} className="p-4 md:p-5 bg-indigo-600 text-white rounded-[1rem] md:rounded-[1.25rem] shadow-xl hover:scale-105 active:scale-95 transition-all"><Send className="w-5 md:w-6 h-5 md:h-6"/></button></div>
               </div>
            </div>
          )}

          {/* TAB CONTENT: JOURNAL */}
          {activeTab === 'journal' && (
            <div className="grid lg:grid-cols-12 gap-8 md:gap-10 animate-in slide-in-from-bottom duration-700">
               <div className={`lg:col-span-7 p-8 md:p-12 rounded-[2.5rem] md:rounded-[4rem] border ${theme==='dark'?'glass border-white/10':'bg-white shadow-2xl'}`}>
                  <h3 className="text-3xl md:text-4xl font-black uppercase mb-10 md:mb-12 flex items-center gap-4 text-purple-500"><Calendar/> Kundalik</h3>
                  <textarea value={journalInput} onChange={e=>setJournalInput(e.target.value)} className="w-full h-64 md:h-80 bg-white/5 border border-white/10 rounded-[1.5rem] md:rounded-[3rem] p-6 md:p-10 outline-none resize-none mb-8 md:mb-10 text-lg md:text-xl font-medium focus:ring-4 focus:ring-indigo-600/20 transition-all" placeholder="Bugun hayotingizda qanday o'zgarish bo'ldi?"></textarea>
                  <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                     <div className="flex gap-3 md:gap-4">
                        {['smile','meh','frown'].map(m=><button key={m} onClick={()=>setJournalMood(m)} className={`p-4 md:p-5 rounded-[1.25rem] md:rounded-[1.5rem] transition-all border ${journalMood===m ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white/5 border-white/10'}`}>{m==='smile'?<Smile/>:m==='meh'?<Meh/>:<Frown/>}</button>)}
                     </div>
                     <button onClick={handleSaveJournal} className="w-full md:w-auto px-12 md:px-16 py-5 md:py-6 bg-indigo-600 text-white rounded-[1.5rem] md:rounded-[2rem] font-black uppercase text-lg md:text-xl shadow-3xl hover:scale-105 active:scale-95 transition-all">{editingJournalId ? 'YANGILASH' : 'SAQLASH'}</button>
                  </div>
               </div>
               <div className="lg:col-span-5 space-y-6 overflow-y-auto h-[600px] md:h-[700px] scrollbar-hide p-2">
                  <h4 className="text-[10px] md:text-[11px] font-black text-slate-500 uppercase tracking-[0.4em] ml-4">HISTORY (TARIX)</h4>
                  {journals.map(j => (
                    <div key={j.id} className={`p-6 md:p-8 rounded-[2rem] md:rounded-[3rem] border relative group ${theme==='dark'?'glass border-white/10':'bg-white shadow-xl'}`}>
                       <div className="flex justify-between mb-4"><span className="text-[10px] font-black text-indigo-500 uppercase">{j.date}</span><div className="flex gap-3"><button onClick={() => { setEditingJournalId(j.id); setJournalInput(j.content); setJournalMood(j.mood); window.scrollTo({top: 0, behavior: 'smooth'}); }} className="text-slate-500 hover:text-white transition-colors"><Edit3 className="w-4 h-4"/></button><button onClick={()=>setJournals(journals.filter(x=>x.id!==j.id))} className="text-red-500/50 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4"/></button></div></div>
                       <p className="text-base md:text-lg font-medium text-slate-300 leading-relaxed line-clamp-4">{j.content}</p>
                    </div>
                  ))}
                  {journals.length === 0 && <div className="text-center py-20 opacity-20"><BookOpen className="w-12 h-12 mx-auto mb-4" /><p className="font-black text-[10px] uppercase">Hali yozuvlar yo'q</p></div>}
               </div>
            </div>
          )}

          {/* TAB CONTENT: SETTINGS */}
          {activeTab === 'settings' && (
            <div className="max-w-6xl space-y-12 animate-in fade-in duration-700">
               <div className="grid lg:grid-cols-2 gap-8 md:gap-10">
                  <div className={`p-8 md:p-12 rounded-[2.5rem] md:rounded-[4rem] border ${theme==='dark'?'glass border-white/10':'bg-white shadow-2xl'}`}>
                     <h3 className="text-2xl md:text-3xl font-black uppercase mb-10 md:mb-12 flex items-center gap-4"><User className="text-indigo-500" /> Profil Tahrirlash</h3>
                     <div className="space-y-8 md:space-y-10">
                        <div className="flex flex-col items-center gap-6 md:gap-8">
                           <div className="relative"><img src={profileEdit.avatar} className="w-40 h-40 md:w-56 md:h-56 rounded-[3rem] md:rounded-[4.5rem] border-8 border-slate-900 shadow-2xl object-cover" /><div className="absolute -bottom-4 md:-bottom-6 -right-4 md:-right-6 bg-indigo-600 p-4 md:p-6 rounded-[1.5rem] md:rounded-[2rem] border-8 border-slate-900 shadow-2xl"><Camera className="w-6 md:w-8 h-6 md:h-8 text-white" /></div></div>
                           <input value={profileEdit.avatar} onChange={e=>setProfileEdit({...profileEdit,avatar:e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-6 py-4 outline-none font-mono text-[9px] text-indigo-400" placeholder="Avatar URL (rasm manzili)..." />
                        </div>
                        <div className="space-y-6">
                           <div className="space-y-2"><label className="text-[10px] font-black text-slate-500 uppercase ml-2">Foydalanuvchi nomi</label><input value={profileEdit.username} onChange={e=>setProfileEdit({...profileEdit,username:e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-[1.25rem] md:rounded-[1.5rem] px-6 md:px-8 py-4 md:py-5 outline-none font-bold text-lg md:text-xl" /></div>
                           <div className="space-y-2"><label className="text-[10px] font-black text-slate-500 uppercase ml-2">Parol</label><input type="password" value={profileEdit.password} onChange={e=>setProfileEdit({...profileEdit,password:e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-[1.25rem] md:rounded-[1.5rem] px-6 md:px-8 py-4 md:py-5 outline-none font-bold text-lg md:text-xl" /></div>
                           <div className="flex gap-4 pt-4 md:pt-6"><button onClick={handleUpdateProfile} className="flex-1 py-5 md:py-6 bg-indigo-600 text-white rounded-[1.5rem] md:rounded-[2rem] font-black uppercase text-lg md:text-xl shadow-3xl hover:scale-[1.03] active:scale-95 transition-all flex items-center justify-center gap-4"><Save className="w-6 md:w-8 h-6 md:h-8"/> SAQLASH</button><button onClick={handleLogout} className="px-8 md:px-10 py-5 md:py-6 border-4 border-red-500/20 text-red-500 rounded-[1.5rem] md:rounded-[2rem] font-black hover:bg-red-500 hover:text-white transition-all"><LogOut className="w-6 md:w-8 h-6 md:h-8"/></button></div>
                        </div>
                     </div>
                  </div>
                  <div className="space-y-8 md:space-y-10">
                     <div className={`p-8 md:p-10 rounded-[2.5rem] md:rounded-[3.5rem] border ${theme==='dark'?'glass border-white/10':'bg-white shadow-2xl'}`}>
                        <h3 className="text-xl md:text-2xl font-black uppercase mb-8 md:mb-10 flex items-center gap-4"><Globe className="text-indigo-500" /> Til (Language)</h3>
                        <div className="grid grid-cols-3 gap-3 md:gap-4">{['uz','ru','en'].map(l=><button key={l} onClick={()=>setLang(l as Language)} className={`py-4 md:py-6 rounded-[1.25rem] md:rounded-[2rem] font-black uppercase text-lg md:text-xl transition-all ${lang===l?'bg-indigo-600 text-white shadow-2xl':'bg-white/5 text-slate-500'}`}>{l}</button>)}</div>
                     </div>
                     <div className={`p-8 md:p-10 rounded-[2.5rem] md:rounded-[3.5rem] border ${theme==='dark'?'glass border-white/10':'bg-white shadow-2xl'}`}>
                        <h3 className="text-xl md:text-2xl font-black uppercase mb-8 md:mb-10 flex items-center gap-4"><Sun className="text-yellow-500" /> Mavzu (Theme)</h3>
                        <div className="grid grid-cols-2 gap-4 md:gap-6"><button onClick={()=>setTheme('dark')} className={`py-6 md:py-8 rounded-[1.5rem] md:rounded-[2rem] flex flex-col items-center gap-3 md:gap-4 transition-all ${theme==='dark'?'bg-indigo-600 text-white shadow-2xl':'bg-white/5 text-slate-500'}`}><Moon className="w-8 md:w-10 h-8 md:h-10"/><span className="text-[10px] font-black uppercase tracking-widest">TUNGI</span></button><button onClick={()=>setTheme('light')} className={`py-6 md:py-8 rounded-[1.5rem] md:rounded-[2rem] flex flex-col items-center gap-3 md:gap-4 transition-all ${theme==='light'?'bg-indigo-600 text-white shadow-2xl':'bg-white/5 text-slate-500'}`}><Sun className="w-8 md:w-10 h-8 md:h-10"/><span className="text-[10px] font-black uppercase tracking-widest">KUNDUZGI</span></button></div>
                     </div>
                  </div>
               </div>
            </div>
          )}

          {/* TAB CONTENT: AI COACH */}
          {activeTab === 'coach' && (
             <div className={`h-[600px] md:h-[800px] flex flex-col rounded-[2.5rem] md:rounded-[4.5rem] border overflow-hidden ${theme==='dark'?'glass border-white/10':'bg-white shadow-2xl'}`}>
                <div className="p-8 md:p-12 border-b border-white/10 flex items-center gap-6 md:gap-8 bg-white/5 backdrop-blur-3xl shrink-0"><div className="w-16 h-16 md:w-20 md:h-20 bg-indigo-600 rounded-[1.5rem] md:rounded-[2rem] flex items-center justify-center shadow-3xl"><Brain className="w-8 md:w-10 h-8 md:h-10 text-white" /></div><div><h3 className="text-2xl md:text-3xl font-black uppercase tracking-tighter leading-none">AI MENTOR</h3><p className="text-[10px] md:text-[12px] text-emerald-500 font-black uppercase tracking-widest mt-2 flex items-center gap-2"><span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping"></span> Tahlil jarayoni faol</p></div></div>
                <div className="flex-1 p-8 md:p-12 overflow-y-auto space-y-10 scrollbar-hide">
                   {coachChat.map((c,i)=>(<div key={i} className={`flex ${c.role==='user'?'justify-end':'justify-start'}`}><div className={`max-w-[85%] md:max-w-[75%] p-6 md:p-10 rounded-[2rem] md:rounded-[3.5rem] text-base md:text-xl font-medium shadow-xl ${c.role==='user'?'bg-indigo-600 text-white rounded-tr-none':'bg-white/5 border border-white/10 rounded-tl-none'}`}>{c.text}</div></div>))}
                   {coachChat.length === 0 && <div className="h-full flex flex-col items-center justify-center opacity-20"><Brain className="w-24 h-24 mb-6" /><p className="font-black uppercase tracking-[0.4em] text-center">Mentor bilan muloqotni boshlang</p></div>}
                </div>
                <div className="p-6 md:p-10 bg-white/5 border-t border-white/10 shrink-0"><div className="flex gap-4 md:gap-6"><input value={coachMessage} onChange={e=>setCoachMessage(e.target.value)} onKeyDown={async e=>{if(e.key==='Enter'&&coachMessage.trim()){const m=coachMessage;setCoachMessage("");setCoachChat(p=>[...p,{role:'user',text:m}]);const r=await getAICoachResponse(m,userStats,lang);setCoachChat(p=>[...p,{role:'ai',text:r}]);}}} className="flex-1 bg-white/5 border border-white/10 rounded-[1.5rem] md:rounded-[2.5rem] px-6 md:px-10 py-5 md:py-7 text-lg md:text-2xl outline-none focus:ring-2 focus:ring-indigo-600 transition-all" placeholder="Mentorga savol..." /><button onClick={async()=>{if(!coachMessage.trim())return;const m=coachMessage;setCoachMessage("");setCoachChat(p=>[...p,{role:'user',text:m}]);const r=await getAICoachResponse(m,userStats,lang);setCoachChat(p=>[...p,{role:'ai',text:r}]);}} className="p-6 md:p-8 bg-indigo-600 text-white rounded-[1.5rem] md:rounded-[2rem] shadow-3xl hover:scale-105 active:scale-95 transition-all"><Send className="w-8 md:w-10 h-8 md:h-10"/></button></div></div>
             </div>
          )}
        </div>
      </main>

      {/* MODALS */}
      {isGoalModalOpen && (
        <div className="fixed inset-0 z-[500] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-4 md:p-8 animate-in fade-in duration-500 overflow-y-auto">
           <div className={`w-full max-w-2xl p-8 md:p-16 rounded-[2.5rem] md:rounded-[4.5rem] border ${theme==='dark'?'glass-dark border-white/10 text-white shadow-2xl':'bg-white text-slate-900'}`}>
              <h3 className="text-4xl md:text-5xl font-black uppercase mb-10 md:mb-12 tracking-tighter">YANGI MAQSAD</h3>
              <div className="space-y-8 md:space-y-10">
                 <div className="space-y-2"><label className="text-[10px] md:text-[11px] font-black text-slate-500 uppercase ml-3 tracking-widest">Sarlavha</label><input placeholder="Maqsad nomi..." value={newGoal.title} onChange={e=>setNewGoal({...newGoal,title:e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] md:rounded-[2.5rem] px-8 md:px-10 py-5 md:py-7 outline-none font-bold text-xl md:text-2xl" /></div>
                 <div className="space-y-2"><label className="text-[10px] md:text-[11px] font-black text-slate-500 uppercase ml-3 tracking-widest">Kategoriya</label><select value={newGoal.category} onChange={e=>setNewGoal({...newGoal,category:e.target.value as Category})} className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] md:rounded-[2.5rem] px-8 md:px-10 py-5 md:py-7 outline-none font-bold text-xl md:text-2xl">{Object.values(Category).map(c=><option key={c} value={c}>{c}</option>)}</select></div>
                 <div className="space-y-2"><label className="text-[10px] md:text-[11px] font-black text-slate-500 uppercase ml-3 tracking-widest">Deadline</label><input type="date" value={newGoal.deadline} onChange={e=>setNewGoal({...newGoal,deadline:e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] md:rounded-[2.5rem] px-8 md:px-10 py-5 md:py-7 outline-none font-bold text-xl md:text-2xl" /></div>
                 <div className="flex gap-4 md:gap-8 pt-8 md:pt-10"><button onClick={()=>setIsGoalModalOpen(false)} className="flex-1 py-5 md:py-7 glass rounded-[1.5rem] md:rounded-[2.5rem] font-black uppercase text-xs md:text-sm">BEKOR QILISH</button><button onClick={()=>{if(!newGoal.title)return;setGoals([...goals,{id:Date.now().toString(),title:newGoal.title,category:newGoal.category,progress:0,streak:0,deadline:newGoal.deadline,createdAt:new Date().toISOString()}]);setIsGoalModalOpen(false);setNewGoal({title:'',category:Category.EDUCATION,deadline:''});}} className="flex-[2] py-5 md:py-7 bg-indigo-600 text-white rounded-[1.5rem] md:rounded-[2.5rem] font-black uppercase text-xs md:text-sm shadow-3xl">SAQLASH</button></div>
              </div>
           </div>
        </div>
      )}

      {isTaskModalOpen && (
        <div className="fixed inset-0 z-[500] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-4 md:p-8 animate-in fade-in duration-500">
           <div className={`w-full max-w-2xl p-8 md:p-16 rounded-[2.5rem] md:rounded-[4.5rem] border ${theme==='dark'?'glass-dark border-white/10 text-white shadow-2xl':'bg-white text-slate-900'}`}>
              <h3 className="text-4xl md:text-5xl font-black uppercase mb-10 md:mb-12 tracking-tighter">YANGI VAZIFA</h3>
              <div className="space-y-8 md:space-y-10">
                 <div className="space-y-2"><label className="text-[10px] md:text-[11px] font-black text-slate-500 uppercase ml-3 tracking-widest">Nomi</label><input placeholder="Vazifa nomi..." value={newTask.title} onChange={e=>setNewTask({...newTask,title:e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] md:rounded-[2.5rem] px-8 md:px-10 py-5 md:py-7 outline-none font-bold text-xl md:text-2xl" /></div>
                 <div className="space-y-2"><label className="text-[10px] md:text-[11px] font-black text-slate-500 uppercase ml-3 tracking-widest">Vaqti</label><input type="time" value={newTask.time} onChange={e=>setNewTask({...newTask,time:e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] md:rounded-[2.5rem] px-8 md:px-10 py-5 md:py-7 outline-none font-bold text-xl md:text-2xl" /></div>
                 <div className="flex gap-4 md:gap-8 pt-8 md:pt-10"><button onClick={()=>setIsTaskModalOpen(false)} className="flex-1 py-5 md:py-7 glass rounded-[1.5rem] md:rounded-[2.5rem] font-black uppercase text-xs md:text-sm">BEKOR QILISH</button><button onClick={()=>{if(!newTask.title)return;setTasks([...tasks,{id:Date.now().toString(),title:newTask.title,time:newTask.time,completed:false,points:50}]);setIsTaskModalOpen(false);setNewTask({title:'',time:'08:00'});}} className="flex-[2] py-5 md:py-7 bg-indigo-600 text-white rounded-[1.5rem] md:rounded-[2.5rem] font-black uppercase text-xs md:text-sm shadow-3xl">SAQLASH</button></div>
              </div>
           </div>
        </div>
      )}

      {/* OVERLAYS */}
      {isPunished && (
         <div className="fixed inset-0 z-[1000] bg-black/99 flex flex-col items-center justify-center p-8 text-center animate-in fade-in zoom-in duration-1000">
            <ShieldAlert className="w-40 md:w-48 h-40 md:h-48 text-red-600 mb-10 md:mb-16 animate-bounce" />
            <h2 className="text-6xl md:text-[10rem] font-black text-white uppercase mb-8 tracking-tighter leading-none">OMADSIZLIK!</h2>
            <p className="text-xl md:text-4xl text-slate-600 mb-16 md:mb-20 max-w-4xl font-medium tracking-tight">Vazifalarni bajarmading. Seriyang nollashtirildi. O'zingga bergan va'dangni buzding.</p>
            <button onClick={()=>setIsPunished(false)} className="px-12 md:px-20 py-6 md:py-10 bg-white text-black font-black rounded-[2rem] md:rounded-[3rem] text-xl md:text-3xl shadow-2xl hover:scale-110 active:scale-95 transition-all uppercase">MEN TUZALAMAN</button>
         </div>
      )}

      {timeLockActive && (
         <div className="fixed inset-0 z-[1000] bg-slate-950 flex flex-col items-center justify-center p-8 text-center animate-in slide-in-from-top duration-1000">
            <h2 className="text-5xl md:text-7xl font-black text-white uppercase mb-10 tracking-tighter">DIQQAT QILING</h2>
            <div className="text-[10rem] md:text-[16rem] font-black text-indigo-500 mb-10 md:mb-16 tracking-tighter tabular-nums">{formatTime(timerSeconds)}</div>
            <p className="text-xl md:text-3xl text-slate-500 max-w-2xl font-medium mb-12 md:mb-16">Hech qanday qochish yo'li yo'q. Faqat sening maqsading va mehnat.</p>
            {timerSeconds === 0 && (
              <button onClick={()=>setTimeLockActive(false)} className="px-12 py-6 bg-indigo-600 text-white font-black rounded-[2rem] text-2xl animate-pulse">SESSIYA TUGADI</button>
            )}
            {timerSeconds > 0 && (
              <button onClick={()=>setTimeLockActive(false)} className="text-slate-800 hover:text-red-500 text-xs md:text-sm font-black uppercase tracking-[0.6em] transition-all border-b border-transparent hover:border-red-500">TASLIM BO'LISH (CHIQISH)</button>
            )}
         </div>
      )}

      {/* FAB Mobile */}
      <button onClick={() => activeTab === 'goals' ? setIsGoalModalOpen(true) : setIsTaskModalOpen(true)} className="fixed bottom-32 right-6 md:right-10 lg:hidden w-20 md:w-24 h-20 md:h-24 bg-indigo-600 text-white rounded-[1.5rem] md:rounded-[2.5rem] flex items-center justify-center shadow-3xl z-[200] active:scale-90 transition-all"><Plus className="w-10 md:w-12 h-10 md:h-12" /></button>
    </div>
  );
};

export default App;
