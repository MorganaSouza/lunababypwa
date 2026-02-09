import React, { useState, useEffect } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { Home as HomeIcon, Book, Calendar, Sparkles, Menu, X, Moon } from 'lucide-react';
import Home from './pages/Home';
import Diary from './pages/Diary';
import CalendarPage from './pages/CalendarPage';
import Luna from './pages/Luna';
import Profile from './pages/Profile';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import Login from './pages/Login';
import { BabyProfile, DiaryEntry, CalendarEvent, ActivityType, Mood } from './types';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import LanguageSwitcher from './components/LanguageSwitcher';

// Mock Initial Data
const INITIAL_BABY: BabyProfile = {
  id: '1',
  name: 'Noah',
  birthDate: '2023-09-15',
  weight: 8.5,
  height: 72,
  photoUrl: 'https://picsum.photos/200',
  bio: 'Our little miracle'
};

const INITIAL_ENTRIES: DiaryEntry[] = [
  { id: '1', date: new Date().toISOString(), type: ActivityType.Sleep, moods: [Mood.Calm], value: 120, notes: 'Long nap after lunch.' },
  { id: '2', date: new Date().toISOString(), type: ActivityType.Feed, moods: [Mood.Happy], value: 180, notes: 'Finished whole bottle.' },
];

const INITIAL_EVENTS: CalendarEvent[] = [
  { id: '1', title: 'Pediatrician Checkup', date: new Date().toISOString(), isAllDay: false, type: 'Doctor', color: 'bg-blue-400' }
];

// --- LOADING SPLASH SCREEN COMPONENT ---
const SplashScreen = ({ onComplete }: { onComplete: () => void }) => {
  const [progress, setProgress] = useState(0);
  const { t } = useLanguage();
  const [currentMessage, setCurrentMessage] = useState(t('splash.preparing'));
  
  // Total loading duration ~2.2 seconds
  useEffect(() => {
    const intervalTime = 22; 
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 1;
      });
    }, intervalTime);

    return () => clearInterval(interval);
  }, []);

  // Sync messages with progress milestones and language changes
  useEffect(() => {
    if (progress < 25) setCurrentMessage(t('splash.preparing'));
    else if (progress < 50) setCurrentMessage(t('splash.ready'));
    else if (progress < 75) setCurrentMessage(t('splash.almost'));
    else setCurrentMessage(t('splash.welcome'));
  }, [progress, t]);

  useEffect(() => {
    if (progress === 100) {
        const timer = setTimeout(() => {
            onComplete();
        }, 600); // Short delay to read the final message
        return () => clearTimeout(timer);
    }
  }, [progress, onComplete]);

  return (
    <div className="fixed inset-0 bg-[#FDFBF9] flex flex-col items-center justify-center z-50 overflow-hidden font-sans">
        {/* Soft Background Gradients */}
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-rose-50/60 rounded-full blur-[100px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-indigo-50/60 rounded-full blur-[100px] animate-pulse delay-700" />

        <div className="relative z-10 flex flex-col items-center w-full max-w-[280px]">
            
            {/* Minimal Moon Icon */}
            <div className="mb-10 animate-in fade-in zoom-in duration-1000">
                <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-[0_10px_40px_-10px_rgba(0,0,0,0.05)] border border-slate-50 relative group">
                    <div className="absolute inset-0 bg-gradient-to-tr from-slate-50 to-white rounded-full opacity-50" />
                    <Moon size={32} className="text-slate-400 fill-slate-100 relative z-10" strokeWidth={1.5} />
                    <Sparkles size={14} className="text-amber-200 absolute top-5 right-6 animate-pulse opacity-80" />
                </div>
            </div>
            
            {/* Typography */}
            <div className="flex flex-col items-center gap-1 mb-12 text-center animate-in slide-in-from-bottom-4 fade-in duration-1000 delay-150">
                <h1 className="text-3xl font-bold text-slate-700 tracking-tight">{t('app.name')}</h1>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Baby Tracker & Diary</p>
                <p className="text-sm text-rose-300 font-medium italic">{t('app.tagline')}</p>
            </div>

            {/* Dynamic Message */}
            <div className="h-8 flex items-center justify-center mb-4 w-full">
               <p key={currentMessage} className="text-xs text-slate-500 font-medium text-center animate-in fade-in slide-in-from-bottom-1 duration-500 w-full">
                   {currentMessage}
               </p>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-100 rounded-full h-1.5 mb-2 overflow-hidden relative">
                <div 
                    className="h-full bg-gradient-to-r from-rose-300 to-indigo-300 rounded-full transition-all duration-100 ease-in-out relative"
                    style={{ width: `${progress}%` }}
                >
                   <div className="absolute inset-0 bg-white/20"></div>
                </div>
            </div>
        </div>

        {/* Footer */}
        <div className="absolute bottom-8 text-center space-y-1.5 opacity-60 animate-in fade-in duration-1000 delay-500">
            <p className="text-[10px] text-slate-400 font-medium tracking-wide">
                {t('splash.footer')}
            </p>
            <p className="text-[9px] text-slate-300">
                {t('splash.secure')}
            </p>
        </div>
    </div>
  );
};

const AppContent: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  
  // App State
  const [isAppLoading, setIsAppLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  // Global Data State
  const [baby, setBaby] = useState<BabyProfile>(INITIAL_BABY);
  const [entries, setEntries] = useState<DiaryEntry[]>(INITIAL_ENTRIES);
  const [events, setEvents] = useState<CalendarEvent[]>(INITIAL_EVENTS);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Handlers
  const handleLogin = () => {
      setIsAuthenticated(true);
  };

  const handleLogout = () => {
      setIsAuthenticated(false);
      setIsMenuOpen(false);
      navigate('/'); 
  };

  const addEntry = (entry: DiaryEntry) => setEntries(prev => [entry, ...prev]);
  const updateEntry = (updated: DiaryEntry) => setEntries(prev => prev.map(e => e.id === updated.id ? updated : e));
  const deleteEntry = (id: string) => setEntries(prev => prev.filter(e => e.id !== id));
  
  const addEvent = (event: CalendarEvent) => setEvents(prev => [...prev, event]);
  const deleteEvent = (id: string) => setEvents(prev => prev.filter(e => e.id !== id));
  
  const updateBaby = (updates: Partial<BabyProfile>) => setBaby(prev => ({ ...prev, ...updates }));

  // Hamburger Menu
  const Sidebar = () => (
    <div className={`fixed inset-0 z-[70] transition-all duration-300 ${isMenuOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}>
      <div 
        className={`absolute inset-0 bg-slate-900/20 backdrop-blur-sm transition-opacity duration-300 ${isMenuOpen ? 'opacity-100' : 'opacity-0'}`}
        onClick={() => setIsMenuOpen(false)}
      />
      <div className={`absolute top-0 left-0 w-3/4 max-w-xs h-full bg-white shadow-2xl transition-transform duration-300 transform ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 flex flex-col h-full">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-bold text-slate-800">Menu</h2>
            <button onClick={() => setIsMenuOpen(false)}><X className="text-slate-400" /></button>
          </div>
          <nav className="space-y-4 flex-1">
            <button onClick={() => { navigate('/profile'); setIsMenuOpen(false); }} className="w-full text-left p-3 rounded-xl hover:bg-slate-50 font-bold text-slate-700">Profile</button>
            <button onClick={() => { navigate('/analytics'); setIsMenuOpen(false); }} className="w-full text-left p-3 rounded-xl hover:bg-slate-50 font-bold text-slate-700">Baby Health Reports</button>
            <button className="w-full text-left p-3 rounded-xl hover:bg-slate-50 font-bold text-slate-700 opacity-50 cursor-not-allowed">News & Articles (Pro)</button>
            <button onClick={() => { navigate('/settings'); setIsMenuOpen(false); }} className="w-full text-left p-3 rounded-xl hover:bg-slate-50 font-bold text-slate-700">Settings</button>
          </nav>
          <div className="text-xs text-slate-400 text-center">Version 1.0.0</div>
        </div>
      </div>
    </div>
  );

  // If app is loading, show splash with callback
  if (isAppLoading) {
      return (
        <>
            <LanguageSwitcher />
            <SplashScreen onComplete={() => setIsAppLoading(false)} />
        </>
      );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex justify-center">
      {/* Mobile Frame Simulation on Desktop */}
      <div className="w-full max-w-md bg-white min-h-screen shadow-2xl relative overflow-hidden flex flex-col">
        
        {/* Global Language Switcher */}
        <LanguageSwitcher />

        {!isAuthenticated ? (
          <Login onLogin={handleLogin} />
        ) : (
          <>
            {/* Header (hidden on some pages to look cleaner, shown on others) */}
            {!['/luna', '/settings'].includes(location.pathname) && (
               <header className="px-6 pt-6 pb-2 flex justify-between items-center bg-white z-10">
                 <button onClick={() => setIsMenuOpen(true)} className="p-2 -ml-2 text-slate-600 hover:bg-slate-50 rounded-full">
                   <Menu />
                 </button>
                 <div className="font-bold text-slate-300 text-xs tracking-widest uppercase">{t('app.name')}</div>
                 <div className="w-8"></div> {/* Spacer for balance */}
               </header>
            )}

            {/* Main Content Area */}
            <main className="flex-1 overflow-y-auto px-6 py-4 no-scrollbar">
              <Routes>
                <Route path="/" element={<Home baby={baby} entries={entries} />} />
                <Route path="/diary" element={<Diary entries={entries} onAddEntry={addEntry} onUpdateEntry={updateEntry} onDeleteEntry={deleteEntry} />} />
                <Route path="/calendar" element={<CalendarPage events={events} onAddEvent={addEvent} onDeleteEvent={deleteEvent} />} />
                <Route path="/luna" element={<Luna baby={baby} recentEntries={entries.slice(0, 5)} />} />
                <Route path="/profile" element={<Profile baby={baby} onUpdateBaby={updateBaby} />} />
                <Route path="/analytics" element={<Analytics entries={entries} baby={baby} />} />
                <Route path="/settings" element={<Settings onLogout={handleLogout} />} />
              </Routes>
            </main>

            {/* Bottom Navigation */}
            {!['/settings'].includes(location.pathname) && (
              <nav className="absolute bottom-0 left-0 w-full bg-white border-t border-slate-100 px-6 py-2 pb-6 z-20 flex justify-between items-center">
                <NavLink to="/" icon={HomeIcon} label={t('nav.home')} isActive={location.pathname === '/'} />
                <NavLink to="/diary" icon={Book} label={t('nav.diary')} isActive={location.pathname === '/diary'} />
                <NavLink to="/calendar" icon={Calendar} label={t('nav.calendar')} isActive={location.pathname === '/calendar'} />
                <NavLink to="/luna" icon={Sparkles} label={t('nav.luna_ai')} isActive={location.pathname === '/luna'} isSpecial />
              </nav>
            )}

            {/* Sidebar */}
            <Sidebar />
          </>
        )}
      </div>
    </div>
  );
};

const NavLink: React.FC<{ to: string; icon: any; label: string; isActive: boolean; isSpecial?: boolean }> = ({ 
  to, icon: Icon, label, isActive, isSpecial 
}) => {
  const navigate = useNavigate();
  return (
    <button 
      onClick={() => navigate(to)}
      className={`flex flex-col items-center gap-1 w-16 transition-all duration-300 ${isActive ? 'scale-105' : 'opacity-50 scale-100'}`}
    >
      <div className={`
        p-2 rounded-2xl transition-colors
        ${isSpecial && isActive ? 'bg-gradient-to-tr from-purple-400 to-indigo-400 text-white shadow-lg shadow-purple-200' : ''}
        ${!isSpecial && isActive ? 'bg-rose-50 text-rose-500' : ''}
        ${!isActive ? 'text-slate-400' : ''}
      `}>
        <Icon size={isSpecial ? 22 : 24} />
      </div>
      <span className={`text-[10px] font-bold ${isActive ? 'text-slate-700' : 'text-slate-400'}`}>{label}</span>
    </button>
  );
};

const App: React.FC = () => (
  <LanguageProvider>
    <AppContent />
  </LanguageProvider>
);

export default App;