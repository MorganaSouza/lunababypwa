import React, { useMemo, useState } from 'react';
import { BabyProfile, DiaryEntry, ActivityType, Mood } from '../types';
import { Card, Button, Badge } from '../components/ui';
import { 
  Plus, Milk, Moon, Smile, ArrowRight, Activity, 
  TrendingUp, TrendingDown, X, ChevronRight, Clock,
  Sparkles, Heart
} from 'lucide-react';
import { format, differenceInMonths, differenceInDays, getHours, subDays, isSameDay, parseISO, differenceInHours } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';

interface HomeProps {
  baby: BabyProfile;
  entries: DiaryEntry[];
}

const Home: React.FC<HomeProps> = ({ baby, entries }) => {
  const navigate = useNavigate();
  const { t, dateLocale } = useLanguage();
  const [showInsight, setShowInsight] = useState(true);

  // --- 1. Dynamic Greeting & Context ---
  const greeting = useMemo(() => {
    const h = getHours(new Date());
    if (h < 5) return t('home.greeting.early');
    if (h < 12) return t('home.greeting.morning');
    if (h < 17) return t('home.greeting.afternoon');
    if (h < 21) return t('home.greeting.evening');
    return t('home.greeting.night');
  }, [t]);

  // --- 2. Real-time Age ---
  const ageString = useMemo(() => {
    const birth = new Date(baby.birthDate);
    const months = differenceInMonths(new Date(), birth);
    const days = differenceInDays(new Date(), birth) % 30;
    return `${months}m ${days}d ${t('home.age_today')}`;
  }, [baby.birthDate, t]);

  // --- 3. Statistics & Trends ---
  const stats = useMemo(() => {
    const today = new Date();
    const yesterday = subDays(today, 1);

    const todayEntries = entries.filter(e => isSameDay(parseISO(e.date), today));
    const yestEntries = entries.filter(e => isSameDay(parseISO(e.date), yesterday));

    const sumValue = (arr: DiaryEntry[], type: ActivityType) => 
      arr.filter(e => e.type === type).reduce((acc, curr) => acc + (curr.value || 0), 0);

    const tMilk = sumValue(todayEntries, ActivityType.Feed);
    const yMilk = sumValue(yestEntries, ActivityType.Feed);
    
    const tSleep = sumValue(todayEntries, ActivityType.Sleep);
    const ySleep = sumValue(yestEntries, ActivityType.Sleep);

    // Moods
    const moods = todayEntries.flatMap(e => e.moods);
    const topMood = moods.length > 0 
      ? moods.sort((a,b) => moods.filter(v => v===a).length - moods.filter(v => v===b).length).pop()
      : null;

    return {
      today: { milk: tMilk, sleep: tSleep, mood: topMood, count: todayEntries.length },
      yest: { milk: yMilk, sleep: ySleep }
    };
  }, [entries]);

  // --- 4. Intelligent Insight Copy ---
  const insightContent = useMemo(() => {
    // Priority 1: Mood check
    if (stats.today.mood === Mood.Crying || stats.today.mood === Mood.Sick) {
      return {
        text: `${baby.name} seems to be having a tough day. It’s okay—tomorrow is a fresh start.`,
        trend: 'Supportive'
      };
    }
    // Priority 2: Growth Spurt (More sleep/food)
    if (stats.today.sleep > stats.yest.sleep + 60) {
       return {
         text: `${baby.name} is resting more than yesterday. Growth spurts often look exactly like this.`,
         trend: 'Growth'
       };
    }
    if (stats.today.milk > stats.yest.milk + 100) {
       return {
         text: `Appetite is up today! ${baby.name} is eating well, which is a healthy sign.`,
         trend: 'Growth'
       };
    }
    // Priority 3: Stability
    if (stats.today.count > 0) {
      return {
        text: `Compared to yesterday, ${baby.name} kept a steady rhythm. You're doing great.`,
        trend: 'Stable'
      };
    }
    // Fallback: Encouragement
    return {
      text: `Every entry helps Luna learn ${baby.name}'s unique patterns.`,
      trend: 'Learning'
    };
  }, [stats, baby.name]);

  // --- 5. Emotional Mood Sub-line ---
  const moodSubline = useMemo(() => {
    switch (stats.today.mood) {
      case Mood.Happy: return "Full of smiles today.";
      case Mood.Calm: return "A peaceful, balanced flow.";
      case Mood.Sleepy: return "Recharging energy.";
      case Mood.Crying: return "Sending you a hug.";
      case Mood.Sick: return "Hope they feel better soon.";
      case Mood.Irritated: return "Just a little fussy.";
      default: return "Emotions help track well-being.";
    }
  }, [stats.today.mood]);

  // --- 6. Recent & Nudge Logic ---
  const recentActivity = useMemo(() => {
     return [...entries]
       .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())
       .slice(0, 4);
  }, [entries]);

  const showNudge = useMemo(() => {
    if (recentActivity.length === 0) return false;
    const lastEntryTime = new Date(recentActivity[0].date);
    const hoursSince = differenceInHours(new Date(), lastEntryTime);
    return hoursSince > 4;
  }, [recentActivity]);

  // --- Helper for Diff Rendering ---
  const renderDiff = (current: number, previous: number, unit: string) => {
    if (previous === 0) return null;
    const diff = current - previous;
    if (diff === 0) return <span className="text-[10px] text-slate-400 font-medium">{t('home.diff.steady')}</span>;
    
    const isPositive = diff > 0;
    const color = isPositive ? 'text-emerald-500' : 'text-amber-500'; 
    
    return (
      <span className={`text-[10px] flex items-center gap-0.5 font-bold ${color}`}>
        {diff > 0 ? '+' : ''}{diff} {unit} {t('home.diff.vs_yest')}
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-24 bg-slate-50 min-h-screen">
      
      {/* Header Area */}
      <div className="flex justify-between items-center px-2 pt-2 animate-fade-in-up opacity-0 [animation-delay:0ms]">
        <div>
          <h2 className="text-slate-500 text-xs font-bold tracking-widest uppercase opacity-60 mb-0.5">{greeting}</h2>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight leading-tight">{baby.name}</h1>
          <div className="flex items-center gap-2 mt-1">
             <span className="bg-rose-50 text-rose-500 border border-rose-100 text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-sm">
               {ageString}
             </span>
          </div>
        </div>
        <div 
            className="w-14 h-14 rounded-full bg-cover bg-center border-4 border-white shadow-lg shadow-slate-200 cursor-pointer active:scale-95 transition-transform"
            style={{ backgroundImage: `url(${baby.photoUrl || 'https://picsum.photos/200'})` }}
            onClick={() => navigate('/profile')}
        />
      </div>

      {/* Insight Card (Dismissible) */}
      {showInsight && (
        <div className="animate-fade-in-up opacity-0 [animation-delay:100ms]">
          <Card className="bg-gradient-to-br from-indigo-50 to-white border-indigo-100 relative overflow-hidden !p-5 shadow-sm shadow-indigo-100/50">
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-2">
                 <div className="flex items-center gap-2">
                   <div className="bg-indigo-100 p-1.5 rounded-lg text-indigo-600"><Sparkles size={14} /></div>
                   <h3 className="font-bold text-indigo-900 text-xs uppercase tracking-wide">{t('home.insight.title')}</h3>
                 </div>
                 <button onClick={() => setShowInsight(false)} className="text-indigo-300 hover:text-indigo-500"><X size={16}/></button>
              </div>
              <p className="text-indigo-900/80 text-sm font-medium leading-relaxed mb-3">
                {insightContent.text}
              </p>
              <button onClick={() => navigate('/analytics')} className="text-xs font-bold text-indigo-500 flex items-center gap-1 hover:text-indigo-700 transition-colors">
                 {t('home.insight.trends')} <ArrowRight size={12}/>
              </button>
            </div>
            <div className="absolute -right-6 -bottom-6 opacity-[0.03] rotate-12">
              <Activity size={140} />
            </div>
          </Card>
        </div>
      )}

      {/* Quick Action FAB (Inline) */}
      <div className="px-1 animate-fade-in-up opacity-0 [animation-delay:200ms]">
         <Button onClick={() => navigate('/diary')} className="w-full !bg-slate-800 !text-white !py-4 shadow-xl shadow-slate-200 hover:shadow-slate-300 hover:scale-[1.01] transition-all flex justify-between group rounded-[20px]">
             <div className="flex items-center gap-3">
                <div className="bg-white/20 p-1.5 rounded-full"><Plus size={18} /></div>
                <span className="font-bold tracking-wide">{t('home.record')}</span>
             </div>
             <ChevronRight className="text-slate-400 group-active:translate-x-1 transition-transform" />
         </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 animate-fade-in-up opacity-0 [animation-delay:300ms]">
        {/* Feeding */}
        <Card className="bg-white border-slate-100 !p-4 hover:border-blue-200 transition-colors cursor-pointer group shadow-sm" onClick={() => navigate('/diary')}>
          <div className="flex justify-between items-start mb-3">
            <div className="p-2.5 bg-blue-50 rounded-2xl text-blue-500 shadow-sm group-hover:scale-105 transition-transform">
              <Milk size={18} />
            </div>
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider bg-slate-50 px-2 py-1 rounded-md">{t('common.today')}</span>
          </div>
          <div className="mb-1">
            <span className="text-2xl font-black text-slate-700">{stats.today.milk}</span>
            <span className="text-sm font-bold text-slate-400 ml-1">{t('common.ml')}</span>
          </div>
          {renderDiff(stats.today.milk, stats.yest.milk, t('common.ml'))}
        </Card>

        {/* Sleep */}
        <Card className="bg-white border-slate-100 !p-4 hover:border-purple-200 transition-colors cursor-pointer group shadow-sm" onClick={() => navigate('/diary')}>
          <div className="flex justify-between items-start mb-3">
            <div className="p-2.5 bg-purple-50 rounded-2xl text-purple-500 shadow-sm group-hover:scale-105 transition-transform">
              <Moon size={18} />
            </div>
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider bg-slate-50 px-2 py-1 rounded-md">{t('common.today')}</span>
          </div>
          <div className="mb-1">
             <span className="text-2xl font-black text-slate-700">
               {Math.floor(stats.today.sleep / 60)}<span className="text-lg font-normal text-slate-400">{t('common.hr')}</span> {stats.today.sleep % 60}<span className="text-lg font-normal text-slate-400">{t('common.min_short')}</span>
             </span>
          </div>
          {renderDiff(stats.today.sleep, stats.yest.sleep, t('common.min_short'))}
        </Card>
      </div>

      {/* Mood Today */}
      <div className="animate-fade-in-up opacity-0 [animation-delay:400ms]">
        <Card 
          className="bg-gradient-to-r from-orange-50/50 to-white border-orange-100 flex items-center justify-between !p-4 cursor-pointer active:scale-[0.99] transition-transform shadow-sm"
          onClick={() => navigate('/diary')}
        >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white rounded-full text-orange-400 shadow-sm border border-orange-50">
                  <Smile size={24} />
              </div>
              <div>
                  <h4 className="font-bold text-slate-700 text-sm">{t('home.vibe.title')}</h4>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {stats.today.mood ? moodSubline : t('home.vibe.subtitle')}
                  </p>
              </div>
            </div>
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm text-slate-300 border border-slate-50">
              <ChevronRight size={18} />
            </div>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="pt-2 animate-fade-in-up opacity-0 [animation-delay:500ms]">
        <div className="flex justify-between items-center mb-4 px-1">
          <h3 className="font-bold text-slate-700 flex items-center gap-2 text-sm">
            <Clock size={16} className="text-slate-400"/> {t('home.recent.title')} <span className="text-slate-300 font-normal text-xs">• {t('home.recent.subtitle')}</span>
          </h3>
          <button onClick={() => navigate('/diary')} className="text-rose-400 text-xs font-bold hover:text-rose-500 bg-rose-50 px-2 py-1 rounded-lg">{t('home.recent.view_all')}</button>
        </div>
        
        {showNudge && (
           <div className="mb-4 bg-slate-100/50 p-3 rounded-2xl flex items-center gap-3 border border-slate-100 animate-fade-in-up">
              <div className="bg-white p-1.5 rounded-full text-slate-400 shadow-sm"><Heart size={12}/></div>
              <p className="text-xs text-slate-500 font-medium">{t('home.nudge')}</p>
           </div>
        )}
        
        <div className="space-y-3">
          {recentActivity.map((entry, index) => (
            <div 
              key={entry.id} 
              className="flex gap-4 group cursor-pointer animate-fade-in-up opacity-0"
              style={{ animationDelay: `${500 + (index * 100)}ms` }}
              onClick={() => navigate('/diary')}
            >
              <div className="flex flex-col items-center">
                 <div className="w-2 h-2 rounded-full bg-slate-200 mt-2 group-hover:bg-rose-400 transition-colors ring-2 ring-white"></div>
                 <div className="w-0.5 h-full bg-slate-100 group-last:hidden my-1 rounded-full"></div>
              </div>
              <div className="flex-1 pb-2 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm group-hover:border-rose-100 transition-colors">
                <div className="flex justify-between mb-1">
                   <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t(`activity.${entry.type}`)}</span>
                   <span className="text-[10px] text-slate-400 font-medium">{format(parseISO(entry.date), 'h:mm a', { locale: dateLocale })}</span>
                </div>
                <div className="flex justify-between items-end">
                    <div className="text-sm text-slate-600 font-medium line-clamp-1">
                        {entry.value ? (
                          <span className="font-bold text-slate-700">
                             {entry.value} {entry.type === ActivityType.Feed ? t('common.ml') : t('common.min')}
                             <span className="font-normal text-slate-400 mx-1.5">•</span>
                          </span>
                        ) : null}
                        {entry.notes || <span className="text-slate-300 italic">No notes added</span>}
                    </div>
                    {entry.moods.length > 0 && (
                        <span className="text-[10px] bg-slate-50 text-slate-500 px-1.5 py-0.5 rounded-md font-bold border border-slate-100 ml-2 whitespace-nowrap">
                           {entry.moods[0]}
                        </span>
                    )}
                </div>
              </div>
            </div>
          ))}
          {recentActivity.length === 0 && (
            <div className="text-center py-10 bg-white rounded-3xl border border-dashed border-slate-200">
               <div className="bg-slate-50 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-2 text-slate-300">
                  <Sparkles size={20} />
               </div>
               <p className="text-slate-400 text-sm font-medium">{t('home.empty.title')}</p>
               <Button variant="ghost" className="text-rose-400 text-xs mt-1 font-bold" onClick={() => navigate('/diary')}>{t('home.empty.action')}</Button>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default Home;