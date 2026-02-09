import React, { useState, useMemo, useEffect, useRef } from 'react';
import { DiaryEntry, ActivityType, Mood } from '../types';
import { Card, Button, Input, Badge } from '../components/ui';
import { 
  Plus, Calendar as CalIcon, Camera, Mic, 
  Smile, Frown, Coffee, Moon, Syringe, X, Check,
  Sun, Droplet, Star, Quote, Clock, Milk, Layers, Trophy,
  Sparkles, CheckCircle2, Minus, Play, Pause, Trash2, StopCircle, Edit3,
  Video, Music, FileAudio, MoreHorizontal, Share2, MoreVertical, Copy, CalendarClock
} from 'lucide-react';
import { format, isToday, parseISO } from 'date-fns';
import { useLanguage } from '../contexts/LanguageContext';

interface DiaryProps {
  entries: DiaryEntry[];
  onAddEntry: (entry: DiaryEntry) => void;
  onUpdateEntry: (entry: DiaryEntry) => void;
  onDeleteEntry: (id: string) => void;
}

const Diary: React.FC<DiaryProps> = ({ entries, onAddEntry, onUpdateEntry, onDeleteEntry }) => {
  const { t, dateLocale } = useLanguage();
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  
  // Creation State
  const [entryDate, setEntryDate] = useState<string>(new Date().toISOString());
  const [selectedType, setSelectedType] = useState<ActivityType>(ActivityType.Feed);
  const [selectedMoods, setSelectedMoods] = useState<Mood[]>([]);
  const [notes, setNotes] = useState('');
  const [value, setValue] = useState<string>('');
  
  // Media State
  const [media, setMedia] = useState<string[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  
  // Menu State for Cards
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Auto-hide success message
  useEffect(() => {
    if (showSuccess) {
      const timer = setTimeout(() => setShowSuccess(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showSuccess]);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
        if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setOpenMenuId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  // --- HELPER CONFIG ---
  const ACTIVITY_CONFIG: Record<ActivityType, { icon: any, color: string, label: string, prompt: string }> = {
    [ActivityType.Sleep]: { 
      icon: Moon, color: 'text-indigo-500 bg-indigo-50', label: t('activity.Sleep'),
      prompt: t('prompt.sleep') 
    },
    [ActivityType.Feed]: { 
      icon: Milk, color: 'text-pink-500 bg-pink-50', label: t('activity.Feed'),
      prompt: t('prompt.feed') 
    },
    [ActivityType.Diaper]: { 
      icon: Layers, color: 'text-orange-500 bg-orange-50', label: t('activity.Diaper'),
      prompt: t('prompt.diaper')
    },
    [ActivityType.Play]: { 
      icon: Sun, color: 'text-yellow-500 bg-yellow-50', label: t('activity.Play'),
      prompt: t('prompt.play')
    },
    [ActivityType.Health]: { 
      icon: Syringe, color: 'text-red-500 bg-red-50', label: t('activity.Health'),
      prompt: t('prompt.health')
    },
    [ActivityType.Milestone]: { 
      icon: Trophy, color: 'text-amber-500 bg-amber-50', label: t('activity.Milestone'),
      prompt: t('prompt.milestone')
    },
    [ActivityType.Note]: { 
      icon: Quote, color: 'text-slate-500 bg-slate-50', label: t('activity.Note'),
      prompt: t('prompt.note')
    },
  };

  const MOOD_ICONS: Record<Mood, { icon: any, color: string }> = {
    [Mood.Happy]: { icon: Smile, color: 'text-green-500' },
    [Mood.Calm]: { icon: Coffee, color: 'text-blue-400' },
    [Mood.Sleepy]: { icon: Moon, color: 'text-purple-400' },
    [Mood.Crying]: { icon: Frown, color: 'text-blue-600' },
    [Mood.Sick]: { icon: Syringe, color: 'text-red-400' },
    [Mood.Irritated]: { icon: X, color: 'text-orange-500' }
  };

  // --- DAILY SUMMARY STATS ---
  const dailyStats = useMemo(() => {
    const todayEntries = entries.filter(e => isToday(parseISO(e.date)));
    const feedCount = todayEntries.filter(e => e.type === ActivityType.Feed).length;
    const sleepCount = todayEntries.filter(e => e.type === ActivityType.Sleep).length;
    
    // Most frequent mood
    const allMoods = todayEntries.flatMap(e => e.moods);
    const moodCounts = allMoods.reduce((acc, mood) => {
        acc[mood] = (acc[mood] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);
    const topMood = Object.keys(moodCounts).sort((a, b) => moodCounts[b] - moodCounts[a])[0];

    return { 
      count: todayEntries.length,
      feedCount, 
      sleepCount, 
      topMood 
    };
  }, [entries]);

  // --- HANDLERS ---
  const handleMoodToggle = (mood: Mood) => {
    setSelectedMoods(prev => 
      prev.includes(mood) ? prev.filter(m => m !== mood) : [...prev, mood]
    );
  };

  const handleEditClick = (e: React.MouseEvent, entry: DiaryEntry) => {
    e.stopPropagation();
    setEditingId(entry.id);
    setEntryDate(entry.date);
    setSelectedType(entry.type);
    setSelectedMoods(entry.moods);
    setNotes(entry.notes || '');
    setValue(entry.value ? entry.value.toString() : '');
    setMedia(entry.media || []);
    setIsCreating(true);
    setOpenMenuId(null);
  };

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if(window.confirm("Delete this memory?")) {
      onDeleteEntry(id);
    }
    setOpenMenuId(null);
  };

  const resetForm = () => {
    setIsCreating(false);
    setEditingId(null);
    setEntryDate(new Date().toISOString());
    setNotes('');
    setValue('');
    setSelectedMoods([]);
    setMedia([]);
    setIsRecording(false);
    setRecordingTime(0);
  };

  const handleSave = () => {
    const newEntry: DiaryEntry = {
      id: editingId || Date.now().toString(),
      date: entryDate,
      type: selectedType,
      moods: selectedMoods,
      notes,
      value: value ? parseFloat(value) : undefined,
      media: media 
    };
    
    if (editingId) {
        onUpdateEntry(newEntry);
    } else {
        onAddEntry(newEntry);
    }

    resetForm();
    setShowSuccess(true);
  };

  const handleShare = async (e: React.MouseEvent, entry: DiaryEntry) => {
    e.stopPropagation();
    const config = ACTIVITY_CONFIG[entry.type];
    const dateStr = format(parseISO(entry.date), 'MMMM d • h:mm a', { locale: dateLocale });
    
    let text = `✨ ${t('diary.share.title')} ✨\n\n`;
    text += `📅 ${dateStr}\n`;
    text += `🏷️ ${config.label}\n\n`;
    
    if (entry.value) {
      const unit = entry.type === ActivityType.Feed ? t('common.ml') : t('common.min');
      text += `📊 ${entry.value} ${unit}\n`;
    }
    
    if (entry.notes) {
      text += `📝 ${entry.notes}\n`;
    }
    
    if (entry.moods.length > 0) {
      text += `💭 ${t('diary.share.mood')} ${entry.moods.join(', ')}\n`;
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Luna Baby Diary',
          text: text,
        });
      } catch (err) {
        console.log('Share cancelled');
      }
    } else {
      // Fallback
      navigator.clipboard.writeText(text);
      alert(t('diary.toast.copied'));
    }
  };

  // Media Handlers
  const handlePhotoClick = () => photoInputRef.current?.click();
  const handleVideoClick = () => videoInputRef.current?.click();
  const handleAudioUploadClick = () => audioInputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
            setMedia(prev => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRecordClick = async () => {
    if (isRecording) {
      // Stop recording
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingTime(0);
    } else {
      // Start recording
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
           throw new Error("Browser does not support audio recording.");
        }
        
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        audioChunksRef.current = [];

        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
              audioChunksRef.current.push(event.data);
          }
        };

        recorder.onstop = () => {
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
            const audioUrl = URL.createObjectURL(audioBlob);
            setMedia(prev => [...prev, audioUrl]);
            
            // Stop all tracks to release microphone
            stream.getTracks().forEach(track => track.stop());
        };

        recorder.start();
        setIsRecording(true);
        setRecordingTime(0);
        timerRef.current = setInterval(() => {
            setRecordingTime(prev => prev + 1);
        }, 1000);
      } catch (err: any) {
        console.error("Error accessing microphone:", err);
        alert("Could not access microphone.");
      }
    }
  };

  const removeMedia = (index: number) => {
    setMedia(prev => prev.filter((_, i) => i !== index));
  };

  const formatTime = (seconds: number) => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Helper to render media content safely in Create/Edit preview
  const renderPreviewItem = (src: string, index?: number) => {
      const isVideo = src.startsWith('data:video');
      const isAudio = src.startsWith('data:audio') || src.startsWith('blob:');

      if (isVideo) {
          return (
            <video src={src} className="w-full h-full object-cover rounded-lg bg-black" controls />
          );
      }
      if (isAudio) {
          return (
            <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50 rounded-lg border border-slate-200">
               <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-500 mb-1">
                  <Music size={14} />
               </div>
               <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wide">{t('diary.form.audio')}</span>
            </div>
          );
      }
      return (
         <img src={src} className="w-full h-full object-cover rounded-lg bg-slate-100" />
      );
  };

  // --- RENDER: CREATION MODE ---
  if (isCreating) {
    const config = ACTIVITY_CONFIG[selectedType];
    
    return (
      <div className="pb-24 animate-in slide-in-from-bottom duration-300 bg-white min-h-[85vh] rounded-t-[32px] shadow-2xl relative z-10 -mt-4 pt-6 px-4">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-6 border-b border-slate-50 pb-4">
          <Button variant="ghost" onClick={resetForm} className="text-slate-400">{t('common.cancel')}</Button>
          <h2 className="text-lg font-bold text-slate-800">{editingId ? t('diary.form.edit') : t('diary.form.new')}</h2>
          <Button variant="ghost" className="text-rose-500 font-bold" onClick={handleSave}>{t('common.save')}</Button>
        </div>

        <div className="space-y-6">
          
          {/* 1. Date & Time Picker */}
          <section className="flex justify-center">
             <div className="bg-slate-50 rounded-2xl p-2 flex items-center gap-3 border border-slate-100 shadow-sm">
                <CalendarClock size={20} className="text-rose-400 ml-2" />
                <input 
                  type="datetime-local"
                  value={format(parseISO(entryDate), "yyyy-MM-dd'T'HH:mm")}
                  onChange={(e) => setEntryDate(new Date(e.target.value).toISOString())}
                  className="bg-transparent text-slate-600 font-bold text-sm focus:outline-none py-1"
                />
             </div>
          </section>

          {/* 2. Type Selector */}
          <section>
            <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
              {Object.values(ActivityType).map(t => {
                const conf = ACTIVITY_CONFIG[t];
                const Icon = conf.icon;
                const isSelected = selectedType === t;
                return (
                  <button
                    key={t}
                    onClick={() => setSelectedType(t)}
                    className={`
                      flex flex-col items-center justify-center min-w-[72px] h-[72px] rounded-2xl transition-all duration-300
                      ${isSelected 
                        ? 'bg-rose-400 text-white shadow-lg shadow-rose-200 scale-105' 
                        : 'bg-slate-50 text-slate-400 border border-slate-100 hover:bg-slate-100'}
                    `}
                  >
                    <Icon size={24} className="mb-1" />
                    <span className="text-[10px] font-bold">{conf.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Value Input (PRESERVED LOGIC) */}
          {(selectedType === ActivityType.Feed || selectedType === ActivityType.Sleep) && (
            <section className="animate-in fade-in slide-in-from-top-2">
               <label className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 block ml-1">
                 {selectedType === ActivityType.Feed ? t('diary.form.amount_ml') : t('diary.form.duration_min')}
               </label>
               
               <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-2xl border border-slate-100">
                  <button 
                    onClick={() => {
                        const current = parseFloat(value) || 0;
                        const step = selectedType === ActivityType.Feed ? 10 : 5;
                        const next = Math.max(0, current - step);
                        setValue(next.toString());
                    }}
                    className="w-16 h-16 flex items-center justify-center bg-white rounded-xl shadow-sm border border-slate-200 text-slate-400 active:scale-95 active:bg-slate-50 transition-all hover:bg-slate-50 hover:shadow-md"
                  >
                    <Minus size={28} />
                  </button>

                  <div className="flex-1 flex flex-col items-center justify-center h-16 relative">
                     <div className="flex items-baseline gap-1">
                        <input
                            type="number"
                            value={value}
                            onChange={e => setValue(e.target.value)}
                            placeholder="0"
                            className="w-24 text-center bg-transparent text-3xl font-bold text-slate-700 focus:outline-none placeholder:text-slate-300"
                        />
                        <span className="text-sm font-bold text-slate-400">
                            {selectedType === ActivityType.Feed ? t('common.ml') : t('common.min')}
                        </span>
                     </div>
                  </div>

                  <button 
                    onClick={() => {
                        const current = parseFloat(value) || 0;
                        const step = selectedType === ActivityType.Feed ? 10 : 5;
                        const next = current + step;
                        setValue(next.toString());
                    }}
                    className="w-16 h-16 flex items-center justify-center bg-rose-400 rounded-xl shadow-lg shadow-rose-200 text-white active:scale-95 active:bg-rose-500 transition-all hover:bg-rose-500 hover:shadow-xl"
                  >
                    <Plus size={28} />
                  </button>
               </div>

               <div className="flex justify-center gap-2 mt-3 overflow-x-auto pb-2 no-scrollbar">
                   {selectedType === ActivityType.Feed ? (
                       [60, 90, 120, 150, 180].map(amt => (
                           <button 
                               key={amt} 
                               onClick={() => setValue(amt.toString())}
                               className="px-3 py-1.5 bg-white border border-slate-100 rounded-full text-xs font-bold text-slate-500 shadow-sm active:bg-slate-50 transition-colors whitespace-nowrap hover:bg-slate-50 hover:shadow-md"
                           >
                               {amt}{t('common.ml')}
                           </button>
                       ))
                   ) : (
                       [15, 30, 45, 60, 90, 120].map(amt => (
                           <button 
                               key={amt} 
                               onClick={() => setValue(amt.toString())}
                               className="px-3 py-1.5 bg-white border border-slate-100 rounded-full text-xs font-bold text-slate-500 shadow-sm active:bg-slate-50 transition-colors whitespace-nowrap hover:bg-slate-50 hover:shadow-md"
                           >
                               {amt}{t('common.min_short')}
                           </button>
                       ))
                   )}
               </div>
            </section>
          )}

          {/* 4. Contextual Note */}
          <section>
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 block ml-1">{t('diary.form.notes')}</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder={config.prompt}
              className="w-full h-28 bg-slate-50 border border-slate-100 rounded-2xl p-4 text-base text-slate-700 resize-none focus:outline-none focus:ring-2 focus:ring-rose-200 placeholder:text-slate-400/70"
            ></textarea>
          </section>

          {/* 5. Moods */}
          <section>
             <label className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 block ml-1">{t('diary.form.mood')}</label>
             <div className="grid grid-cols-3 gap-3">
               {Object.values(Mood).map(m => {
                 const mConfig = MOOD_ICONS[m];
                 const Icon = mConfig.icon;
                 const isSelected = selectedMoods.includes(m);
                 return (
                   <div 
                     key={m}
                     onClick={() => handleMoodToggle(m)}
                     className={`
                       flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none
                       ${isSelected
                         ? 'bg-rose-50 border-rose-300 ring-1 ring-rose-300 shadow-sm scale-105'
                         : 'bg-white border-slate-100 hover:border-slate-200 hover:bg-slate-50'}
                     `}
                   >
                      <Icon size={20} className={isSelected ? 'text-rose-500' : 'text-slate-300'} />
                      <span className={`text-xs font-bold ${isSelected ? 'text-rose-600' : 'text-slate-500'}`}>{m}</span>
                   </div>
                 );
               })}
             </div>
          </section>

          {/* 6. Media Actions */}
          <section>
             <label className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 block ml-1">{t('diary.form.media')}</label>
             
             {/* Preview Grid */}
             {media.length > 0 && (
                <div className="flex gap-3 mb-4 overflow-x-auto pb-2">
                   {media.map((src, idx) => (
                      <div key={idx} className="relative shrink-0 w-24 h-24 rounded-xl shadow-sm group">
                         {renderPreviewItem(src, idx)}
                         <button 
                            onClick={() => removeMedia(idx)}
                            className="absolute top-1 right-1 bg-white/90 p-1 rounded-full text-slate-400 hover:text-red-500 shadow-sm z-10"
                         >
                            <Trash2 size={12} />
                         </button>
                      </div>
                   ))}
                </div>
             )}

             <div className="grid grid-cols-2 gap-3 pt-2">
                <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
                <input type="file" ref={videoInputRef} className="hidden" accept="video/*" onChange={handleFileChange} />
                <input type="file" ref={audioInputRef} className="hidden" accept="audio/*" onChange={handleFileChange} />
                
                <Button variant="secondary" className="!bg-blue-50 !text-blue-500 !border-blue-100" icon={Camera} onClick={handlePhotoClick}>{t('diary.form.photo')}</Button>
                <Button variant="secondary" className="!bg-green-50 !text-green-500 !border-green-100" icon={Video} onClick={handleVideoClick}>{t('diary.form.video')}</Button>
                <Button variant="secondary" className="!bg-amber-50 !text-amber-500 !border-amber-100" icon={FileAudio} onClick={handleAudioUploadClick}>{t('diary.form.audio')}</Button>
                
                <Button 
                    variant={isRecording ? "danger" : "secondary"} 
                    className={`${isRecording ? '!bg-red-50 !text-red-500 animate-pulse' : '!bg-purple-50 !text-purple-500'}`} 
                    icon={isRecording ? StopCircle : Mic}
                    onClick={handleRecordClick}
                >
                   {isRecording ? formatTime(recordingTime) : t('diary.form.record')}
                </Button>
             </div>
          </section>
        </div>
      </div>
    );
  }

  // --- RENDER: INSTAGRAM STYLE FEED ---
  return (
    <div className="pb-24 animate-in fade-in relative">
       {/* SUCCESS TOAST */}
       {showSuccess && (
         <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-slate-800/90 backdrop-blur-md text-white px-4 py-2 rounded-full shadow-xl flex items-center gap-2 animate-in zoom-in-95 fade-in slide-in-from-top-2">
            <CheckCircle2 size={16} className="text-emerald-400" />
            <span className="text-xs font-bold">{editingId ? t('diary.toast.updated') : t('diary.toast.added')}</span>
         </div>
       )}

       <div className="flex justify-between items-center mb-6 px-1">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">{t('diary.title')}</h1>
            <p className="text-xs text-slate-400 font-medium">{t('diary.subtitle')}</p>
          </div>
          <Button onClick={() => setIsCreating(true)} className="!w-12 !h-12 !rounded-full !p-0 shadow-rose-200 shadow-lg bg-rose-400 hover:bg-rose-500 hover:scale-110 hover:shadow-xl transition-all">
            <Plus size={24} />
          </Button>
       </div>

       {/* DAILY OVERVIEW */}
       {dailyStats.count > 0 && (
         <div className="mb-6 mx-1 bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex justify-between items-center relative overflow-hidden">
            <div className="absolute left-0 top-0 w-1 h-full bg-rose-300"></div>
            <div>
               <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{t('diary.overview')}</h3>
               <div className="flex items-center gap-4 text-sm font-bold text-slate-700">
                  <span className="flex items-center gap-1.5"><Milk size={14} className="text-pink-400"/> {dailyStats.feedCount}</span>
                  <span className="flex items-center gap-1.5"><Moon size={14} className="text-indigo-400"/> {dailyStats.sleepCount}</span>
                  {dailyStats.topMood && <span className="flex items-center gap-1.5"><Smile size={14} className="text-green-400"/> {dailyStats.topMood}</span>}
               </div>
            </div>
         </div>
       )}

       <div className="space-y-6">
          {entries.length === 0 ? (
            <div className="text-center py-20 px-6">
               <div className="bg-slate-50 w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center border border-slate-100">
                  <Sparkles size={32} className="text-rose-300" />
               </div>
               <h3 className="text-lg font-bold text-slate-700">{t('diary.empty.title')}</h3>
               <p className="text-sm text-slate-400 mt-1 max-w-xs mx-auto leading-relaxed">
                  {t('diary.empty.desc')}
               </p>
            </div>
          ) : (
             entries.map(entry => {
                const config = ACTIVITY_CONFIG[entry.type] || ACTIVITY_CONFIG[ActivityType.Note];
                const Icon = config.icon;
                const isMenuOpenForThis = openMenuId === entry.id;

                return (
                <div key={entry.id} className="bg-white rounded-[32px] shadow-sm border border-slate-100 overflow-hidden animate-in slide-in-from-bottom-2 duration-500 relative">
                   
                   {/* POST HEADER */}
                   <div className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                         <div className={`w-10 h-10 rounded-full flex items-center justify-center ${config.color} shadow-sm ring-4 ring-white`}>
                            <Icon size={18} />
                         </div>
                         <div>
                            <h3 className="font-bold text-slate-800 text-sm leading-tight">{config.label}</h3>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                               {format(new Date(entry.date), 'MMMM d • h:mm a', { locale: dateLocale })}
                            </p>
                         </div>
                      </div>
                      
                      {/* Context Menu Trigger */}
                      <div className="relative">
                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                setOpenMenuId(isMenuOpenForThis ? null : entry.id);
                            }}
                            className="p-2 text-slate-300 hover:bg-slate-50 hover:text-slate-600 rounded-full transition-colors"
                        >
                            <MoreHorizontal size={20} />
                        </button>
                        
                        {/* Dropdown Menu */}
                        {isMenuOpenForThis && (
                            <div className="absolute right-0 top-full mt-1 bg-white rounded-xl shadow-xl border border-slate-100 py-1 w-32 z-20 animate-in fade-in zoom-in-95">
                                <button 
                                    onClick={(e) => handleEditClick(e, entry)}
                                    className="w-full text-left px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-2"
                                >
                                    <Edit3 size={14} /> {t('diary.menu.edit')}
                                </button>
                                <button 
                                    onClick={(e) => handleDeleteClick(e, entry.id)}
                                    className="w-full text-left px-4 py-2.5 text-xs font-bold text-red-500 hover:bg-red-50 flex items-center gap-2"
                                >
                                    <Trash2 size={14} /> {t('diary.menu.delete')}
                                </button>
                            </div>
                        )}
                      </div>
                   </div>

                   {/* MEDIA CAROUSEL (SWIPEABLE) */}
                   {entry.media && entry.media.length > 0 && (
                      <div className="w-full bg-slate-50 border-y border-slate-50 relative group">
                         {/* Snap container */}
                         <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth">
                            {entry.media.map((src, i) => {
                               const isVideo = src.startsWith('data:video');
                               const isAudio = src.startsWith('data:audio') || src.startsWith('blob:');
                               return (
                                  <div key={i} className="min-w-full snap-center flex items-center justify-center bg-black/5 relative aspect-square sm:aspect-video">
                                     {isVideo ? (
                                        <video 
                                            src={src} 
                                            controls 
                                            preload="metadata"
                                            className="w-full h-full object-contain max-h-[500px]" 
                                        />
                                     ) : isAudio ? (
                                        <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50 p-6">
                                           <div className="w-20 h-20 bg-gradient-to-tr from-purple-400 to-indigo-400 rounded-full flex items-center justify-center text-white shadow-lg mb-4 animate-pulse">
                                              <Music size={32} />
                                           </div>
                                           <audio src={src} controls className="w-full max-w-[200px]" />
                                        </div>
                                     ) : (
                                        <img src={src} className="w-full h-full object-cover" loading="lazy" />
                                     )}
                                  </div>
                               )
                            })}
                         </div>
                         
                         {/* Pagination Dots */}
                         {entry.media.length > 1 && (
                            <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 pointer-events-none">
                               {entry.media.map((_, i) => (
                                  <div key={i} className="w-1.5 h-1.5 rounded-full bg-white/80 shadow-sm backdrop-blur-sm" />
                               ))}
                            </div>
                         )}
                      </div>
                   )}

                   {/* POST CONTENT */}
                   <div className="p-4 pt-3">
                      {/* Action Bar */}
                      <div className="flex items-center justify-between mb-3">
                         <div className="flex gap-4">
                             <button 
                                onClick={(e) => handleShare(e, entry)}
                                className="text-slate-700 hover:text-rose-500 transition-colors"
                                title="Share"
                             >
                                <Share2 size={22} />
                             </button>
                         </div>

                         {/* Mood Pills */}
                         <div className="flex gap-1">
                            {entry.moods.map(m => {
                               const MIcon = MOOD_ICONS[m].icon;
                               return (
                                  <div key={m} className="w-6 h-6 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400" title={m}>
                                     <MIcon size={12} className={MOOD_ICONS[m].color} />
                                  </div>
                               )
                            })}
                         </div>
                      </div>

                      {/* Caption/Notes Area */}
                      <div className="space-y-1">
                          {entry.value && (
                            <div className="text-xs font-bold text-slate-800 mb-1">
                                {entry.value} {entry.type === ActivityType.Feed ? t('common.ml') : t('common.min')}
                            </div>
                          )}
                          
                          {entry.notes ? (
                             <div className="text-sm text-slate-600 leading-relaxed">
                                <span className="font-bold text-slate-800 mr-2">{config.label}</span>
                                {entry.notes}
                             </div>
                          ) : (
                             <div className="text-sm text-slate-600 leading-relaxed">
                                <span className="font-bold text-slate-800 mr-2">{config.label}</span>
                             </div>
                          )}
                      </div>
                      
                      <div className="mt-2 text-[10px] text-slate-300 font-medium uppercase tracking-wide">
                          {format(parseISO(entry.date), 'MMMM d', { locale: dateLocale })}
                      </div>
                   </div>
                </div>
             )})
          )}
       </div>
    </div>
  );
};

export default Diary;