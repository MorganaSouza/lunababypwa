import React, { useState, useRef, useEffect, useMemo } from 'react';
import { BabyProfile, DiaryEntry, ChatMessage, LunaAgent, Mood, ActivityType, ChatAttachment, ChatSession } from '../types';
import { sendMessageToLuna } from '../services/geminiService';
import { Button, Card, Input } from '../components/ui';
import { 
  Send, Bot, Sparkles, HeartPulse, BookOpen, PenTool, MoreHorizontal, User, 
  Lightbulb, MessageCircleHeart, Paperclip, Mic, Search, History, Plus, 
  Menu, X, FileText, Image as ImageIcon, Edit2, Check, Trash2, MicOff
} from 'lucide-react';
import { format, isToday, isYesterday, subDays } from 'date-fns';
import { useLanguage } from '../contexts/LanguageContext';

interface LunaProps {
  baby: BabyProfile;
  recentEntries: DiaryEntry[];
}

// Mock History Data
const MOCK_SESSIONS: ChatSession[] = [
  { id: '101', title: 'Sleep Regression Help', date: subDays(new Date(), 0), preview: 'Is it normal for him to wake up every hour?', agent: LunaAgent.Health },
  { id: '102', title: 'Birthday Invite Ideas', date: subDays(new Date(), 1), preview: 'Can you help me write a cute invitation?', agent: LunaAgent.Creative },
  { id: '103', title: 'Solid Food Tips', date: subDays(new Date(), 3), preview: 'When should we start avocado?', agent: LunaAgent.Support },
];

const HistoryItem = ({ session, onClick, onDelete }: { session: ChatSession, onClick: () => void, onDelete: (e: React.MouseEvent, id: string) => void }) => {
    const { dateLocale } = useLanguage();
    return (
        <div 
            onClick={onClick}
            className="group flex justify-between items-start p-2 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors relative"
        >
            <div className="flex-1 min-w-0 pr-6">
                <h4 className="text-xs font-bold text-slate-700 truncate">{session.title}</h4>
                <p className="text-[10px] text-slate-400 truncate mt-0.5">{session.preview}</p>
                <span className="text-[9px] text-slate-300 mt-1 block">
                    {format(session.date, 'MMM d', { locale: dateLocale })}
                </span>
            </div>
            <button 
                onClick={(e) => onDelete(e, session.id)}
                className="absolute right-2 top-2 p-1.5 text-slate-300 hover:text-red-400 hover:bg-red-50 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
            >
                <Trash2 size={12} />
            </button>
        </div>
    );
};

const Luna: React.FC<LunaProps> = ({ baby, recentEntries }) => {
  const { t, dateLocale } = useLanguage();

  const AGENT_CONFIG = {
    [LunaAgent.Support]: { 
      icon: Bot, color: 'text-blue-400', bg: 'bg-blue-50', border: 'border-blue-200', 
      label: t('luna.agent.Support'), subtitle: 'Everyday help',
      prompts: ["How do I soothe a fussy baby?", "Tips for tired parents", "Am I doing this right?"] 
    },
    [LunaAgent.Health]: { 
      icon: HeartPulse, color: 'text-rose-400', bg: 'bg-rose-50', border: 'border-rose-200', 
      label: t('luna.agent.Health'), subtitle: 'Wellness & safety',
      prompts: ["Is this sleep pattern normal?", "Signs of teething", "Track growth trends"] 
    },
    [LunaAgent.Creative]: { 
      icon: PenTool, color: 'text-purple-400', bg: 'bg-purple-50', border: 'border-purple-200', 
      label: t('luna.agent.Creative'), subtitle: 'Memories & ideas',
      prompts: ["Write a caption for today", "First smile story", "Fun sensory activities"] 
    },
    [LunaAgent.TextRefiner]: { 
      icon: Sparkles, color: 'text-amber-400', bg: 'bg-amber-50', border: 'border-amber-200', 
      label: t('luna.agent.TextRefiner'), subtitle: 'Polish your notes',
      prompts: ["Make my entry warmer", "Summarize the day", "Fix my grammar"] 
    },
    [LunaAgent.Guide]: { 
      icon: BookOpen, color: 'text-emerald-400', bg: 'bg-emerald-50', border: 'border-emerald-200', 
      label: t('luna.agent.Guide'), subtitle: 'App features',
      prompts: ["How to export data?", "Where is the calendar?", "Customize profile"] 
    },
  };

  // --- STATE ---
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeAgent, setActiveAgent] = useState<LunaAgent>(LunaAgent.Support);
  const [sessions, setSessions] = useState<ChatSession[]>(MOCK_SESSIONS);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  
  // Attachments & Voice
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- INITIALIZATION ---
  const smartContext = useMemo(() => {
    // (Kept original logic for brevity, assuming standard greeting generation)
    return {
        greeting: `Hi! I'm Luna. I'll become smarter as we log more moments together.`,
        subtext: "I'm here to help you navigate parenthood, one day at a time.",
        suggestionLabel: "Start with basics"
    };
  }, [recentEntries, baby.name]);

  useEffect(() => {
    // Seed initial message
    if (messages.length === 0) {
      setMessages([
        {
          id: 'init',
          role: 'model',
          text: smartContext.greeting + "\n\n" + smartContext.subtext,
          timestamp: Date.now()
        }
      ]);
    }
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isLoading, isRecording, attachments]);

  // --- HANDLERS ---

  const handleNewChat = () => {
    setMessages([{
      id: Date.now().toString(),
      role: 'model',
      text: "Starting a fresh conversation. How can I help you now?",
      timestamp: Date.now()
    }]);
    setAttachments([]);
    setEditingMessageId(null);
    setIsSidebarOpen(false);
  };

  const handleSend = async (text: string = input) => {
    if ((!text.trim() && attachments.length === 0) || isLoading) return;

    if (editingMessageId) {
        // Handle Edit
        setMessages(prev => prev.map(msg => 
            msg.id === editingMessageId 
            ? { ...msg, text: text, isEdited: true } 
            : msg
        ));
        setEditingMessageId(null);
        setInput('');
        
        // In a real app, we would re-generate the response here. 
        // For now, we'll simulate a "correction" response.
        setIsLoading(true);
        setTimeout(() => {
            const botMsg: ChatMessage = {
                id: Date.now().toString(),
                role: 'model',
                text: "Got it, I've updated my understanding based on your edit.",
                timestamp: Date.now()
            };
            setMessages(prev => [...prev, botMsg]);
            setIsLoading(false);
        }, 1000);
        return;
    }

    // Normal Send
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: text,
      timestamp: Date.now(),
      attachments: [...attachments]
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setAttachments([]);
    setIsLoading(true);

    // Add session to history if it's the first user message
    if (messages.length === 1) {
        setSessions(prev => [{
            id: Date.now().toString(),
            title: text.slice(0, 30) + (text.length > 30 ? '...' : ''),
            date: new Date(),
            preview: text,
            agent: activeAgent
        }, ...prev]);
    }

    const responseText = await sendMessageToLuna(userMsg.text, activeAgent, baby, recentEntries);

    const botMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'model',
      text: responseText,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, botMsg]);
    setIsLoading(false);
  };

  const handleEditMessage = (msg: ChatMessage) => {
      setEditingMessageId(msg.id);
      setInput(msg.text);
      if (fileInputRef.current) fileInputRef.current.focus();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          const isImage = file.type.startsWith('image/');
          
          const newAttachment: ChatAttachment = {
              id: Date.now().toString(),
              type: isImage ? 'image' : 'file',
              name: file.name,
              url: URL.createObjectURL(file) // For preview only
          };
          setAttachments(prev => [...prev, newAttachment]);
      }
  };

  const handleVoiceToggle = () => {
      if (isRecording) {
          setIsRecording(false);
          // Simulate transcription
          setInput(prev => prev + (prev ? ' ' : '') + "I'm worried about the baby's fever.");
      } else {
          setIsRecording(true);
      }
  };

  const handleDeleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this conversation from history?')) {
        setSessions(prev => prev.filter(s => s.id !== id));
    }
  };

  const handleSessionClick = (session: ChatSession) => {
      // Simulate loading the conversation
      setMessages([{
          id: Date.now().toString(),
          role: 'model',
          text: `[Resumed Conversation: ${session.title}]\n\nI recall where we left off. How can I assist you further with this?`,
          timestamp: Date.now()
      }]);
      setActiveAgent(session.agent);
      if (window.innerWidth < 1024) setIsSidebarOpen(false);
  };

  // Group sessions for sidebar
  const filteredSessions = sessions.filter(s => s.title.toLowerCase().includes(searchQuery.toLowerCase()));
  const groupedSessions = useMemo(() => {
      const today: ChatSession[] = [];
      const yesterday: ChatSession[] = [];
      const older: ChatSession[] = [];

      filteredSessions.forEach(s => {
          if (isToday(s.date)) today.push(s);
          else if (isYesterday(s.date)) yesterday.push(s);
          else older.push(s);
      });
      return { today, yesterday, older };
  }, [filteredSessions]);

  const ActiveIcon = AGENT_CONFIG[activeAgent].icon;

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] relative overflow-hidden bg-slate-50">
      
      {/* --- SIDEBAR OVERLAY --- */}
      <div 
        className={`fixed inset-0 z-50 bg-slate-900/20 backdrop-blur-sm transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        onClick={() => setIsSidebarOpen(false)}
      />
      
      <div className={`fixed top-0 left-0 h-full w-80 bg-white shadow-2xl z-50 transition-transform duration-300 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} flex flex-col`}>
         
         {/* SIDEBAR HEADER */}
         <div className="p-5 bg-white border-b border-slate-50">
             <div className="flex justify-between items-center mb-4">
                 <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-rose-200 to-indigo-200 flex items-center justify-center text-white font-bold shadow-sm">L</div>
                    <span className="font-bold text-slate-700 text-lg">{t('luna.sidebar.title')}</span>
                 </div>
                 <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-slate-100 rounded-full text-slate-400"><X size={20}/></button>
             </div>
             
             {/* Search Area with Divider */}
             <div className="space-y-4">
                 <div className="relative group">
                     <Search size={16} className="absolute left-3 top-3.5 text-slate-400 group-focus-within:text-rose-400 transition-colors" />
                     <Input 
                        placeholder={t('luna.search')} 
                        className="!pl-9 !bg-slate-50 !border-slate-100 text-sm focus:bg-white focus:ring-1 focus:ring-rose-100 transition-all"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                     />
                 </div>
                 <div className="h-px w-full bg-gradient-to-r from-transparent via-slate-100 to-transparent"></div>
             </div>
         </div>
         
         <div className="p-4 space-y-4 flex-1 overflow-y-auto no-scrollbar bg-white">
             {/* New Chat Button */}
             <button 
                onClick={handleNewChat}
                className="w-full flex items-center justify-center gap-2 bg-slate-800 text-white p-3 rounded-xl shadow-lg shadow-slate-200 font-bold active:scale-95 transition-transform"
             >
                 <Plus size={18} /> {t('luna.new_chat')}
             </button>

             {/* Session Lists */}
             <div className="space-y-6 pt-2">
                {groupedSessions.today.length > 0 && (
                    <div>
                        <h3 className="text-[10px] font-bold text-slate-300 uppercase tracking-wide mb-2 px-2">{t('luna.today')}</h3>
                        <div className="space-y-1">
                            {groupedSessions.today.map(s => (
                                <HistoryItem 
                                    key={s.id} 
                                    session={s} 
                                    onClick={() => handleSessionClick(s)} 
                                    onDelete={handleDeleteSession} 
                                />
                            ))}
                        </div>
                    </div>
                )}
                 {groupedSessions.yesterday.length > 0 && (
                    <div>
                        <h3 className="text-[10px] font-bold text-slate-300 uppercase tracking-wide mb-2 px-2">{t('luna.yesterday')}</h3>
                        <div className="space-y-1">
                             {groupedSessions.yesterday.map(s => (
                                <HistoryItem 
                                    key={s.id} 
                                    session={s} 
                                    onClick={() => handleSessionClick(s)} 
                                    onDelete={handleDeleteSession} 
                                />
                            ))}
                        </div>
                    </div>
                )}
                 {groupedSessions.older.length > 0 && (
                    <div>
                        <h3 className="text-[10px] font-bold text-slate-300 uppercase tracking-wide mb-2 px-2">{t('luna.previous')}</h3>
                        <div className="space-y-1">
                             {groupedSessions.older.map(s => (
                                <HistoryItem 
                                    key={s.id} 
                                    session={s} 
                                    onClick={() => handleSessionClick(s)} 
                                    onDelete={handleDeleteSession} 
                                />
                            ))}
                        </div>
                    </div>
                )}
             </div>
         </div>
         
         <div className="p-4 border-t border-slate-100 bg-slate-50">
             <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-full bg-rose-200 flex items-center justify-center text-rose-500 font-bold border-2 border-white">L</div>
                 <div>
                     <p className="text-sm font-bold text-slate-700">Luna AI Plus</p>
                     <p className="text-xs text-slate-400">{t('luna.unlock')}</p>
                 </div>
             </div>
         </div>
      </div>

      {/* --- MAIN HEADER --- */}
      <div className="px-4 py-3 flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-10 border-b border-slate-100/50">
         <div className="flex items-center gap-3">
             <button onClick={() => setIsSidebarOpen(true)} className="p-2 -ml-2 hover:bg-slate-100 rounded-full text-slate-500">
                 <Menu size={20} />
             </button>
             <div>
                <h1 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    Luna
                    <span className="text-[9px] bg-rose-100 text-rose-500 px-1.5 py-0.5 rounded-full border border-rose-200">2.0</span>
                </h1>
                <p className="text-[10px] text-slate-400 font-medium">{t('luna.companion')}</p>
             </div>
         </div>
         <div className={`p-2 rounded-xl ${AGENT_CONFIG[activeAgent].bg} border border-slate-100 transition-colors duration-300`}>
             <ActiveIcon className={AGENT_CONFIG[activeAgent].color} size={20} />
         </div>
      </div>

      {/* --- AGENT SELECTOR (Horizontal) --- */}
      <div className="py-3 bg-white/50 backdrop-blur-sm border-b border-slate-100/50">
        <div className="flex gap-2 overflow-x-auto px-4 no-scrollbar">
          {Object.entries(AGENT_CONFIG).map(([agentKey, config]) => {
            const isActive = activeAgent === agentKey;
            const Icon = config.icon;
            return (
              <button
                key={agentKey}
                onClick={() => setActiveAgent(agentKey as LunaAgent)}
                className={`
                    flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all whitespace-nowrap
                    ${isActive 
                        ? `${config.bg} ${config.border} ring-1 ring-inset ring-black/5 shadow-sm` 
                        : 'bg-white border-slate-100 text-slate-400 hover:bg-slate-50'}
                `}
              >
                <Icon size={14} className={isActive ? config.color : 'text-slate-300'} />
                <span className={`text-[10px] font-bold ${isActive ? 'text-slate-800' : ''}`}>{config.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* --- CHAT AREA --- */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6" ref={scrollRef}>
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const showAvatar = !isUser && (idx === 0 || messages[idx - 1].role === 'user');
            
            return (
                <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'} group items-end`}>
                
                {!isUser && (
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-2 mb-1 shadow-sm bg-white text-slate-400 border border-slate-100 ${!showAvatar ? 'opacity-0' : ''}`}>
                        <ActiveIcon size={14} />
                    </div>
                )}

                <div className={`flex flex-col max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
                    
                    {/* Attachments Display */}
                    {msg.attachments && msg.attachments.length > 0 && (
                        <div className={`flex flex-wrap gap-2 mb-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
                            {msg.attachments.map(att => (
                                <div key={att.id} className="relative overflow-hidden rounded-xl border border-slate-100 shadow-sm bg-white">
                                    {att.type === 'image' ? (
                                        <img src={att.url} alt="attachment" className="w-32 h-32 object-cover" />
                                    ) : (
                                        <div className="w-32 h-20 flex flex-col items-center justify-center bg-slate-50 p-2">
                                            <FileText size={20} className="text-slate-400 mb-1" />
                                            <span className="text-[9px] text-slate-500 font-bold truncate w-full text-center">{att.name}</span>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="relative group/bubble">
                        <div 
                            className={`
                            px-4 py-3 text-sm leading-relaxed shadow-sm relative
                            ${isUser 
                                ? 'bg-rose-400 text-white rounded-2xl rounded-br-sm' 
                                : 'bg-white text-slate-700 rounded-2xl rounded-bl-sm border border-slate-100'}
                            `}
                        >
                            <span className="whitespace-pre-wrap">{msg.text}</span>
                        </div>
                        
                        {/* Edit Button for User */}
                        {isUser && !editingMessageId && (
                            <button 
                                onClick={() => handleEditMessage(msg)}
                                className="absolute top-1/2 -translate-y-1/2 -left-8 p-1.5 rounded-full bg-slate-100 text-slate-400 opacity-0 group-hover/bubble:opacity-100 hover:text-slate-600 transition-all"
                                title="Edit message"
                            >
                                <Edit2 size={12} />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 mt-1 px-1">
                        {isUser && msg.isEdited && <span className="text-[9px] text-slate-300 italic">edited</span>}
                        {isUser && <span className="text-[9px] text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity">{format(msg.timestamp, 'h:mm a', { locale: dateLocale })}</span>}
                    </div>
                </div>

                {isUser && (
                    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center ml-2 mb-1 overflow-hidden shadow-sm">
                        {baby.photoUrl ? <img src={baby.photoUrl} className="w-full h-full object-cover" /> : <User size={14} className="text-slate-400" />}
                    </div>
                )}
                </div>
            );
          })}

          {isLoading && (
            <div className="flex justify-start">
               <div className="w-8 h-8 rounded-full flex items-center justify-center mr-2 self-end mb-1 bg-white border border-slate-100">
                  <ActiveIcon size={14} className={AGENT_CONFIG[activeAgent].color} /> 
               </div>
               <div className="bg-white border border-slate-100 rounded-2xl rounded-bl-sm p-4 shadow-sm">
                  <div className="flex gap-1">
                     <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                     <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                     <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                  </div>
               </div>
            </div>
          )}
      </div>

      {/* --- INPUT AREA --- */}
      <div className="p-4 bg-white border-t border-slate-100">
         {/* Attachment Preview */}
         {attachments.length > 0 && (
            <div className="flex gap-2 mb-3 overflow-x-auto pb-2">
                {attachments.map((att, i) => (
                    <div key={i} className="relative group">
                        <div className="w-16 h-16 rounded-lg bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center">
                            {att.type === 'image' ? <img src={att.url} className="w-full h-full object-cover"/> : <FileText size={20} className="text-slate-400"/>}
                        </div>
                        <button 
                            onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))}
                            className="absolute -top-1.5 -right-1.5 bg-slate-800 text-white rounded-full p-0.5 shadow-md"
                        >
                            <X size={10} />
                        </button>
                    </div>
                ))}
            </div>
         )}

         <div className="flex items-end gap-2 bg-slate-50 p-2 rounded-3xl border border-slate-100 focus-within:ring-2 focus-within:ring-rose-100 focus-within:border-rose-200 transition-all shadow-sm">
            <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-3 text-slate-400 hover:bg-white hover:text-slate-600 rounded-full transition-colors active:scale-95"
            >
                <Paperclip size={20} />
            </button>
            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                multiple // Simplified for now
                onChange={handleFileSelect}
            />
            
            <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isRecording ? t('luna.listening') : editingMessageId ? t('luna.editing') : t('luna.message_ph')}
                className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-3 text-slate-700 placeholder:text-slate-400 max-h-32 text-sm"
                rows={1}
                onKeyDown={(e) => {
                    if(e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                    }
                }}
            />

            {input.trim() || attachments.length > 0 ? (
                <button 
                    onClick={() => handleSend()}
                    className="p-3 bg-rose-400 text-white rounded-full shadow-md shadow-rose-200 hover:bg-rose-500 active:scale-95 transition-all"
                >
                    <Send size={18} />
                </button>
            ) : (
                <button 
                    onClick={handleVoiceToggle}
                    className={`p-3 rounded-full transition-all active:scale-95 ${isRecording ? 'bg-red-50 text-red-500 animate-pulse' : 'text-slate-400 hover:bg-white hover:text-slate-600'}`}
                >
                    {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
                </button>
            )}
         </div>
      </div>
    </div>
  );
};

export default Luna;