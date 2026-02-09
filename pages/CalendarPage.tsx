import React, { useState, useMemo } from 'react';
import { CalendarEvent } from '../types';
import { Card, Button, Input, Badge } from '../components/ui';
import { 
  ChevronLeft, ChevronRight, Plus, X, 
  Stethoscope, Syringe, Gift, Trophy, Calendar as CalendarIcon, 
  Clock, MapPin, Bell, PartyPopper, Star, Heart, ArrowRight
} from 'lucide-react';
import { 
  format, addMonths, subMonths, startOfMonth, endOfMonth, 
  eachDayOfInterval, isSameMonth, isSameDay, isToday, 
  isAfter, parseISO, startOfDay, differenceInDays 
} from 'date-fns';
import { useLanguage } from '../contexts/LanguageContext';

interface CalendarProps {
  events: CalendarEvent[];
  onAddEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
}

const CalendarPage: React.FC<CalendarProps> = ({ events, onAddEvent, onDeleteEvent }) => {
  const { t, dateLocale } = useLanguage();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isAdding, setIsAdding] = useState(false);

  // Form State
  const [formType, setFormType] = useState<string>('Custom');
  const [formTitle, setFormTitle] = useState('');
  const [formTime, setFormTime] = useState('09:00');
  const [formIsAllDay, setFormIsAllDay] = useState(false);
  const [formNotes, setFormNotes] = useState('');
  const [formLocation, setFormLocation] = useState('');

  // --- CONFIGURATION ---
  const EVENT_TYPES = {
    Doctor: { icon: Stethoscope, color: 'bg-blue-100 text-blue-600', dot: 'bg-blue-400', label: t('calendar.type.Doctor') },
    Vaccine: { icon: Syringe, color: 'bg-rose-100 text-rose-600', dot: 'bg-rose-400', label: t('calendar.type.Vaccine') },
    Birthday: { icon: Gift, color: 'bg-purple-100 text-purple-600', dot: 'bg-purple-400', label: t('calendar.type.Birthday') },
    Milestone: { icon: Trophy, color: 'bg-amber-100 text-amber-600', dot: 'bg-amber-400', label: t('calendar.type.Milestone') },
    Custom: { icon: CalendarIcon, color: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', label: t('calendar.type.Custom') },
  };

  // --- DERIVED STATE ---
  const days = useMemo(() => eachDayOfInterval({
    start: startOfMonth(currentDate),
    end: endOfMonth(currentDate),
  }), [currentDate]);

  const selectedEvents = useMemo(() => {
    return events
      .filter(e => isSameDay(new Date(e.date), selectedDate))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [events, selectedDate]);

  const upcomingEvent = useMemo(() => {
    const now = new Date();
    return events
      .filter(e => isAfter(new Date(e.date), now))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0];
  }, [events]);

  const hasSpecialEvent = useMemo(() => 
    selectedEvents.some(e => e.type === 'Birthday' || e.type === 'Milestone'), 
  [selectedEvents]);

  // --- HANDLERS ---
  const handleSaveEvent = () => {
    if (!formTitle.trim()) return;

    // Construct Date Object
    const [hours, minutes] = formTime.split(':').map(Number);
    const dateObj = new Date(selectedDate);
    dateObj.setHours(formIsAllDay ? 0 : hours);
    dateObj.setMinutes(formIsAllDay ? 0 : minutes);

    // Combine Location into Notes for storage (since Type is immutable)
    let finalDescription = formNotes;
    if (formLocation) {
        finalDescription = `📍 ${formLocation}\n\n${formNotes}`;
    }

    const newEvent: CalendarEvent = {
      id: Date.now().toString(),
      title: formTitle,
      date: dateObj.toISOString(),
      isAllDay: formIsAllDay,
      type: formType as any,
      description: finalDescription,
      // @ts-ignore
      color: EVENT_TYPES[formType]?.dot || 'bg-slate-400'
    };

    onAddEvent(newEvent);
    resetForm();
  };

  const resetForm = () => {
    setIsAdding(false);
    setFormTitle('');
    setFormNotes('');
    setFormLocation('');
    setFormTime('09:00');
    setFormIsAllDay(false);
    setFormType('Custom');
  };

  const selectTemplate = (type: keyof typeof EVENT_TYPES) => {
    setFormType(type);
    setFormTitle(EVENT_TYPES[type].label); // Pre-fill title
  };

  // --- RENDER HELPERS ---
  const renderEventDot = (type: string) => {
    // @ts-ignore
    const colorClass = EVENT_TYPES[type]?.dot || 'bg-slate-300';
    return <div className={`w-1.5 h-1.5 rounded-full ${colorClass}`} />;
  };

  const daysUntil = (dateStr: string) => {
    const days = differenceInDays(new Date(dateStr), startOfDay(new Date()));
    if (days === 0) return t('calendar.today');
    if (days === 1) return t('calendar.tomorrow');
    return t('calendar.in_days', { days });
  };

  return (
    <div className="pb-24 animate-in fade-in duration-500 relative min-h-screen bg-slate-50">
       
       {/* 1. UPCOMING PREVIEW (Anticipation) */}
       {upcomingEvent && !isAdding && (
         <div className="px-1 mb-4">
            <div className="bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl p-4 shadow-lg shadow-indigo-200 text-white flex justify-between items-center cursor-pointer hover:scale-[1.01] transition-transform"
                 onClick={() => setSelectedDate(new Date(upcomingEvent.date))}>
               <div>
                  <div className="flex items-center gap-2 mb-1 opacity-90">
                     <Star size={12} className="fill-white" />
                     <span className="text-xs font-bold uppercase tracking-wide">{t('calendar.coming_up')}</span>
                  </div>
                  <h3 className="font-bold text-lg leading-tight">{upcomingEvent.title}</h3>
                  <p className="text-sm opacity-80 mt-1 flex items-center gap-1">
                     <Clock size={12} /> {daysUntil(upcomingEvent.date)} • {format(new Date(upcomingEvent.date), 'EEEE, MMM d', { locale: dateLocale })}
                  </p>
               </div>
               <div className="bg-white/20 p-2 rounded-full">
                  <ArrowRight size={20} />
               </div>
            </div>
         </div>
       )}

       {/* 2. CALENDAR HEADER */}
       <div className="flex justify-between items-center mb-4 px-2">
         <h1 className="text-2xl font-bold text-slate-800 capitalize">
           {format(currentDate, 'MMMM yyyy', { locale: dateLocale })}
         </h1>
         <div className="flex gap-1 bg-white rounded-xl p-1 shadow-sm border border-slate-100">
           <button className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 transition-colors" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
             <ChevronLeft size={20} />
           </button>
           <button className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 transition-colors" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
             <ChevronRight size={20} />
           </button>
         </div>
       </div>

       {/* 3. MONTH GRID */}
       <Card className="mb-6 !p-4 bg-white border-none shadow-sm">
         <div className="grid grid-cols-7 mb-4 text-center">
           {['S','M','T','W','T','F','S'].map(d => (
             <div key={d} className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{d}</div>
           ))}
         </div>
         <div className="grid grid-cols-7 gap-y-4">
           {days.map(day => {
             const dayEvents = events.filter(e => isSameDay(new Date(e.date), day));
             const isSelected = isSameDay(day, selectedDate);
             const isCurrentMonth = isSameMonth(day, currentDate);
             const isDayToday = isToday(day);

             return (
               <div 
                 key={day.toString()} 
                 className="flex flex-col items-center gap-1 cursor-pointer relative" 
                 onClick={() => setSelectedDate(day)}
               >
                 <div className={`
                    w-9 h-9 flex items-center justify-center rounded-full text-sm font-medium transition-all duration-300 relative
                    ${isSelected ? 'bg-transparent ring-2 ring-rose-400 text-slate-800 font-bold' : ''}
                    ${isDayToday && !isSelected ? 'bg-rose-400 text-white shadow-md shadow-rose-200 font-bold' : ''}
                    ${!isDayToday && !isSelected ? 'text-slate-600 hover:bg-slate-50' : ''}
                    ${!isCurrentMonth ? 'opacity-20' : ''}
                 `}>
                   {format(day, 'd')}
                   {isDayToday && !isSelected && (
                     <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-200 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-400 border border-white"></span>
                     </span>
                   )}
                 </div>
                 
                 <div className="flex gap-0.5 h-1.5 justify-center">
                   {dayEvents.slice(0, 3).map((e, i) => (
                     <React.Fragment key={e.id}>
                        {renderEventDot(e.type)}
                     </React.Fragment>
                   ))}
                   {dayEvents.length > 3 && <div className="w-1.5 h-1.5 rounded-full bg-slate-200" />}
                 </div>
               </div>
             );
           })}
         </div>
       </Card>

       {/* 4. SELECTED DAY PANEL */}
       <div className="animate-in slide-in-from-bottom-4 duration-500">
         <div className="flex justify-between items-end mb-4 px-1">
            <div>
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 capitalize">
                    {isToday(selectedDate) ? t('calendar.today') : format(selectedDate, 'EEEE', { locale: dateLocale })}
                </h2>
                <p className="text-sm text-slate-400 font-medium capitalize">
                    {format(selectedDate, 'MMMM d, yyyy', { locale: dateLocale })}
                </p>
            </div>
            
            {!isAdding && (
                <Button onClick={() => setIsAdding(true)} className="!h-10 !px-4 shadow-rose-200 shadow-lg text-xs">
                    <Plus size={16} className="mr-1" /> {t('calendar.add')}
                </Button>
            )}
         </div>

         {/* ADD EVENT FORM */}
         {isAdding && (
           <div className="mb-8 bg-white rounded-3xl p-5 border border-rose-100 shadow-xl shadow-rose-50/50 animate-in zoom-in-95 relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-rose-300 to-purple-300"></div>
             
             <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-slate-700">{t('calendar.new_event')}</h3>
                <button onClick={resetForm}><X size={18} className="text-slate-300 hover:text-slate-500" /></button>
             </div>

             {/* Templates */}
             <div className="flex gap-2 overflow-x-auto pb-3 mb-2 no-scrollbar">
                {Object.entries(EVENT_TYPES).map(([type, config]) => (
                    <button 
                        key={type}
                        onClick={() => selectTemplate(type as any)}
                        className={`flex flex-col items-center gap-1 p-2 rounded-xl border min-w-[70px] transition-all
                            ${formType === type ? 'bg-slate-800 border-slate-800 text-white shadow-md scale-105' : 'bg-white border-slate-100 text-slate-500 hover:bg-slate-50'}
                        `}
                    >
                        <config.icon size={18} />
                        <span className="text-[9px] font-bold text-center leading-tight">{config.label}</span>
                    </button>
                ))}
             </div>

             <div className="space-y-3">
               <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1 block">{t('calendar.title_label')}</label>
                  <Input 
                      value={formTitle} 
                      onChange={e => setFormTitle(e.target.value)} 
                      placeholder="e.g. 2 Month Vaccines" 
                      className="!bg-slate-50 !border-slate-100"
                  />
               </div>

               <div className="flex gap-3">
                   <div className="flex-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1 block">{t('calendar.time_label')}</label>
                      <Input 
                          type="time"
                          value={formTime} 
                          onChange={e => setFormTime(e.target.value)}
                          disabled={formIsAllDay}
                          className={`!bg-slate-50 !border-slate-100 ${formIsAllDay ? 'opacity-50' : ''}`}
                      />
                   </div>
                   <div className="flex items-end pb-3">
                      <button 
                        onClick={() => setFormIsAllDay(!formIsAllDay)}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-colors ${formIsAllDay ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'bg-white border-slate-200 text-slate-500'}`}
                      >
                        {t('calendar.allday')}
                      </button>
                   </div>
               </div>

               <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1 block">{t('calendar.location')}</label>
                  <div className="relative">
                    <MapPin size={16} className="absolute left-3 top-3.5 text-slate-400" />
                    <Input 
                        value={formLocation} 
                        onChange={e => setFormLocation(e.target.value)} 
                        placeholder="Clinic, Grandma's House..." 
                        className="!pl-9 !bg-slate-50 !border-slate-100"
                    />
                  </div>
               </div>

               <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1 block">{t('calendar.notes')}</label>
                  <textarea 
                      value={formNotes} 
                      onChange={e => setFormNotes(e.target.value)} 
                      placeholder="Bring insurance card..." 
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-200 min-h-[80px]"
                  />
               </div>
               
               {/* Mock Reminder Toggles (Visual Only) */}
               {['Doctor', 'Vaccine'].includes(formType) && (
                   <div className="flex gap-2 mt-1">
                      <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-md border border-slate-100 flex items-center gap-1">
                        <Bell size={10} /> 1 day before
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-md border border-slate-100 flex items-center gap-1">
                        <Bell size={10} /> 2 hours before
                      </span>
                   </div>
               )}

               <Button onClick={handleSaveEvent} className="w-full mt-2">{t('common.save')}</Button>
             </div>
           </div>
         )}

         {/* EMOTIONAL BANNER */}
         {hasSpecialEvent && !isAdding && (
            <div className="mb-4 bg-amber-50 rounded-2xl p-4 flex items-center gap-3 border border-amber-100 animate-in fade-in">
               <div className="bg-white p-2 rounded-full text-amber-500 shadow-sm">
                  <PartyPopper size={20} />
               </div>
               <div>
                  <h4 className="font-bold text-amber-900 text-sm">{t('calendar.special')}</h4>
                  <p className="text-amber-700/80 text-xs">{t('calendar.capture')}</p>
               </div>
            </div>
         )}

         {/* EVENT LIST - HIDDEN DURING CREATION */}
         {!isAdding && (
           <div className="space-y-3 pb-8">
             {selectedEvents.length === 0 ? (
               <div className="text-center py-12 bg-white rounded-3xl border border-slate-100 border-dashed">
                  <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-300">
                      <Heart size={24} />
                  </div>
                  <h3 className="text-slate-600 font-bold">{t('calendar.empty.title')}</h3>
                  <p className="text-slate-400 text-xs mt-1">{t('calendar.empty.desc')}</p>
                  <Button variant="ghost" className="mt-2 text-rose-400 text-sm" onClick={() => setIsAdding(true)}>
                      + {t('calendar.add_plan')}
                  </Button>
               </div>
             ) : (
               selectedEvents.map(event => {
                  // @ts-ignore
                  const typeConfig = EVENT_TYPES[event.type] || EVENT_TYPES.Custom;
                  const TypeIcon = typeConfig.icon;
                  
                  return (
                   <div key={event.id} className="flex gap-3 group">
                      <div className="flex flex-col items-center min-w-[50px] pt-1">
                          <span className="text-xs font-bold text-slate-700">
                              {event.isAllDay ? t('calendar.allday') : format(parseISO(event.date), 'h:mm')}
                          </span>
                          {!event.isAllDay && (
                              <span className="text-[10px] text-slate-400 uppercase">{format(parseISO(event.date), 'a')}</span>
                          )}
                          <div className="h-full w-px bg-slate-100 mt-2 group-last:hidden"></div>
                      </div>
                      
                      <div className="flex-1 bg-white p-4 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden">
                         <div className={`absolute top-0 left-0 w-1 h-full ${typeConfig.dot}`}></div>
                         
                         <div className="flex justify-between items-start mb-1">
                            <div className={`flex items-center gap-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase w-fit mb-2 ${typeConfig.color}`}>
                               <TypeIcon size={10} /> {typeConfig.label}
                            </div>
                            <button onClick={() => onDeleteEvent(event.id)} className="text-slate-300 hover:text-red-400 p-1">
                               <X size={14} />
                            </button>
                         </div>
  
                         <h4 className="font-bold text-slate-800 text-lg leading-tight">{event.title}</h4>
                         
                         {event.description && (
                           <div className="mt-2 text-sm text-slate-500 whitespace-pre-wrap leading-relaxed">
                              {event.description}
                           </div>
                         )}
                      </div>
                   </div>
                 )})
             )}
           </div>
         )}
       </div>
    </div>
  );
};

export default CalendarPage;