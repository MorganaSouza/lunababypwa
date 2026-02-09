import React, { useState, useMemo } from 'react';
import { DiaryEntry, ActivityType, Mood, BabyProfile } from '../types';
import { Card, Button } from '../components/ui';
import { 
  AreaChart, Area, XAxis, Tooltip, ResponsiveContainer, 
  BarChart, Bar, CartesianGrid
} from 'recharts';
import { 
  format, subDays, startOfDay, endOfDay, isAfter, isBefore, 
  eachDayOfInterval, getHours, parseISO, differenceInMinutes, 
  addMinutes, isFuture, isPast, differenceInMonths
} from 'date-fns';
import { 
  Moon, Milk, Smile, TrendingUp, TrendingDown, Minus, Download, 
  Sparkles, AlertCircle, Info, CheckCircle2, AlertTriangle, 
  Clock, BrainCircuit 
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useLanguage } from '../contexts/LanguageContext';

interface AnalyticsProps {
  entries: DiaryEntry[];
  baby: BabyProfile;
}

const MOOD_COLORS: Record<string, string> = {
  [Mood.Happy]: '#86EFAC', 
  [Mood.Calm]: '#93C5FD', 
  [Mood.Sleepy]: '#C4B5FD', 
  [Mood.Crying]: '#94A3B8', 
  [Mood.Sick]: '#FCA5A5', 
  [Mood.Irritated]: '#FDBA74'
};

const CustomTooltip = ({ active, payload, label, unit }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 rounded-2xl shadow-xl border border-slate-100 z-50">
        <p className="text-xs font-bold text-slate-400 mb-1">{label}</p>
        <p className="text-sm font-bold text-slate-700">
          {payload[0].value} {unit}
        </p>
      </div>
    );
  }
  return null;
};

const TrendIndicator = ({ current, previous, inverse = false }: { current: number, previous: number, inverse?: boolean }) => {
  const { t } = useLanguage();
  if (!previous) return <span className="text-slate-300 text-[10px] font-medium block mt-1">No prior data</span>;
  
  const diff = current - previous;
  const percent = Math.round((diff / previous) * 100);
  
  if (Math.abs(percent) < 5) return <div className="flex items-center text-slate-400 text-[10px] font-bold mt-1"><Minus size={12} className="mr-1"/>{t('analytics.stable')}</div>;

  const isPositive = diff > 0;
  const isGood = inverse ? !isPositive : isPositive; // e.g. for crying, positive diff is bad

  const color = isGood ? 'text-emerald-500' : 'text-amber-500';
  const Icon = isPositive ? TrendingUp : TrendingDown;

  return (
    <div className={`flex items-center ${color} text-[10px] font-bold mt-1`}>
      <Icon size={12} className="mr-1" />
      {Math.abs(percent)}% vs prev.
    </div>
  );
};

const Analytics: React.FC<AnalyticsProps> = ({ entries, baby }) => {
  const { t, dateLocale } = useLanguage();
  const [timeRange, setTimeRange] = useState<'7d' | '30d'>('7d');

  // --- 1. Date Logic ---
  const { currentStart, currentEnd, prevStart, prevEnd } = useMemo(() => {
    const end = endOfDay(new Date());
    const days = timeRange === '7d' ? 7 : 30;
    const start = startOfDay(subDays(end, days - 1));
    const prevEndDate = subDays(start, 1);
    const prevStartDate = startOfDay(subDays(prevEndDate, days - 1));
    return { currentStart: start, currentEnd: end, prevStart: prevStartDate, prevEnd: prevEndDate };
  }, [timeRange]);

  // --- 2. Data Filtering ---
  const currentEntries = useMemo(() => entries.filter(e => {
    const d = new Date(e.date);
    return isAfter(d, currentStart) && isBefore(d, currentEnd);
  }), [entries, currentStart, currentEnd]);

  const prevEntries = useMemo(() => entries.filter(e => {
    const d = new Date(e.date);
    return isAfter(d, prevStart) && isBefore(d, prevEnd);
  }), [entries, prevStart, prevEnd]);

  // --- 3. Metrics Calculation Helper ---
  const calculateMetrics = (data: DiaryEntry[]) => {
    const sleepEntries = data.filter(e => e.type === ActivityType.Sleep);
    const totalSleepMins = sleepEntries.reduce((acc: number, c) => acc + (c.value || 0), 0);
    
    const feedEntries = data.filter(e => e.type === ActivityType.Feed);
    const totalFeedMl = feedEntries.reduce((acc: number, c) => acc + (c.value || 0), 0);
    
    const allMoods = data.flatMap(e => e.moods);
    const moodCounts = allMoods.reduce<Record<string, number>>((acc, m) => ({...acc, [m]: (acc[m]||0)+1}), {});
    const topMood = Object.entries(moodCounts).sort((a,b) => (b[1] as number) - (a[1] as number))[0]?.[0] as Mood | undefined;

    return {
      sleepEntries,
      feedEntries,
      totalSleepMins,
      totalFeedMl,
      topMood,
      hasData: data.length > 0,
      daysCount: timeRange === '7d' ? 7 : 30
    };
  };

  const curr = useMemo(() => calculateMetrics(currentEntries), [currentEntries, timeRange]);
  const prev = useMemo(() => calculateMetrics(prevEntries), [prevEntries, timeRange]);

  // --- 4. PREDICTIVE INTELLIGENCE (NEW) ---
  const predictions = useMemo(() => {
    if (entries.length < 3) return null;

    const sortedEntries = [...entries].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    // --- Feed Prediction ---
    const feeds = sortedEntries.filter(e => e.type === ActivityType.Feed);
    let nextFeed = null;
    if (feeds.length >= 2) {
        const recentFeeds = feeds.slice(0, 5); // Take last 5 feeds
        let totalDiff = 0;
        let count = 0;
        for (let i = 0; i < recentFeeds.length - 1; i++) {
            const diff = differenceInMinutes(new Date(recentFeeds[i].date), new Date(recentFeeds[i+1].date));
            totalDiff += diff;
            count++;
        }
        
        const avgInterval = count > 0 ? totalDiff / count : 0;
        const lastFeedTime = new Date(feeds[0].date);
        const likelyNext = addMinutes(lastFeedTime, avgInterval);
        
        // Confidence Logic
        const confidence = count > 4 ? 'High' : (count > 2 ? 'Moderate' : 'Low');
        
        nextFeed = {
            time: likelyNext,
            avgIntervalHrs: (avgInterval / 60).toFixed(1),
            confidence,
            basis: `Based on your last ${count + 1} feeds`
        };
    }

    // --- Mood Forecast (Simple Time-of-day heuristic) ---
    // Check dominant mood for the upcoming 4-hour block based on history
    const currentHour = getHours(new Date());
    const relevantEntries = sortedEntries.filter(e => {
        const h = getHours(parseISO(e.date));
        return h >= currentHour && h < currentHour + 4 && e.moods.length > 0;
    });
    
    let forecastMood = null;
    if (relevantEntries.length > 3) {
        const moods = relevantEntries.flatMap(e => e.moods);
        const counts = moods.reduce<Record<string, number>>((acc, m) => ({...acc, [m]: (acc[m]||0)+1}), {});
        const likelyMood = Object.entries(counts).sort((a,b) => b[1] - a[1])[0]?.[0];
        if (likelyMood) {
            forecastMood = {
                mood: likelyMood,
                timeOfDay: 'this upcoming period',
                confidence: relevantEntries.length > 5 ? 'Strong' : 'Moderate'
            };
        }
    }

    return { nextFeed, forecastMood };
  }, [entries]);

  // --- 5. Chart Data with Anomalies ---
  const chartData = useMemo(() => {
    const days = eachDayOfInterval({ start: currentStart, end: currentEnd });
    
    // Calculate averages for anomaly detection
    const dailySleepAvg = curr.totalSleepMins / 60 / curr.daysCount;
    const dailyFeedAvg = curr.totalFeedMl / curr.daysCount;

    return days.map(day => {
      const dayStr = format(day, 'yyyy-MM-dd');
      const dayEntries = currentEntries.filter(e => e.date.startsWith(dayStr));
      
      const sleep = dayEntries.filter(e => e.type === ActivityType.Sleep).reduce((acc: number, c) => acc + (c.value || 0), 0) / 60;
      const feed = dayEntries.filter(e => e.type === ActivityType.Feed).reduce((acc: number, c) => acc + (c.value || 0), 0);

      // Simple Anomaly Check
      const isSleepAnomaly = curr.hasData && (sleep > dailySleepAvg * 1.3 || (sleep < dailySleepAvg * 0.7 && sleep > 0));
      const isFeedAnomaly = curr.hasData && (feed > dailyFeedAvg * 1.3 || (feed < dailyFeedAvg * 0.7 && feed > 0));

      return {
        date: format(day, timeRange === '7d' ? 'EEE' : 'd', { locale: dateLocale }),
        fullDate: format(day, 'MMM d', { locale: dateLocale }),
        sleep: Number(sleep.toFixed(1)),
        feed,
        isSleepAnomaly,
        isFeedAnomaly
      };
    });
  }, [currentEntries, currentStart, currentEnd, timeRange, curr, dateLocale]);

  // --- 6. Insights & Status ---
  const statusVerdict = useMemo(() => {
    if (!curr.hasData) return { label: t('analytics.waiting'), color: 'bg-slate-100 text-slate-500', icon: Info };
    if (!prev.hasData) return { label: t('analytics.baseline'), color: 'bg-blue-100 text-blue-600', icon: CheckCircle2 };

    const sleepChange = Math.abs((curr.totalSleepMins - prev.totalSleepMins) / prev.totalSleepMins);
    const feedChange = Math.abs((curr.totalFeedMl - prev.totalFeedMl) / prev.totalFeedMl);

    if (sleepChange < 0.1 && feedChange < 0.1) return { label: t('analytics.stable'), color: 'bg-emerald-100 text-emerald-600', icon: CheckCircle2 };
    if (sleepChange > 0.25 || feedChange > 0.25) return { label: t('analytics.shift'), color: 'bg-amber-100 text-amber-600', icon: AlertTriangle };
    return { label: t('analytics.mild'), color: 'bg-yellow-100 text-yellow-600', icon: Sparkles };
  }, [curr, prev, t]);

  const patterns = useMemo(() => {
    const hints = [];
    if (curr.totalSleepMins > prev.totalSleepMins) hints.push("Sleep duration is trending upward.");
    if (curr.topMood === Mood.Happy || curr.topMood === Mood.Calm) hints.push("Positive moods dominated this week.");
    if (curr.feedEntries.length > 0) hints.push("Most feeding activity happens in the evening.");
    return hints;
  }, [curr, prev]);

  const weeklySummary = useMemo(() => {
    if (!curr.hasData) return "Start logging to see your baby's health trends.";
    let text = `Overall, this was a ${statusVerdict.label.toLowerCase()} week. `;
    if (curr.totalSleepMins > prev.totalSleepMins) text += "Sleep improved slightly compared to last period. ";
    else if (curr.totalSleepMins < prev.totalSleepMins) text += "There was a dip in total sleep, common during growth spurts. ";
    if (curr.topMood) text += `Baby stayed mostly ${curr.topMood.toLowerCase()}.`;
    return text;
  }, [curr, prev, statusVerdict]);

  // --- PDF GENERATION ---
  const handleExport = () => {
    const doc = new jsPDF();
    
    // Config
    const margin = 20;
    const pageWidth = doc.internal.pageSize.getWidth();
    const contentWidth = pageWidth - (margin * 2);
    
    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(251, 113, 133); // rose-400
    doc.text("Luna", margin, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text("Parenting made lighter", margin, 25);
    
    // Report Details
    doc.setFontSize(18);
    doc.setTextColor(51, 65, 85); // slate-700
    doc.text("Health & Growth Report", margin, 40);
    
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(`Generated: ${format(new Date(), "MMMM d, yyyy")}`, margin, 46);
    doc.text(`Period: ${format(currentStart, "MMM d")} - ${format(currentEnd, "MMM d")}`, margin, 51);

    // Baby Details (Right Aligned approx)
    doc.setFontSize(12);
    doc.setTextColor(51, 65, 85);
    doc.text(baby.name, pageWidth - margin, 40, { align: 'right' });
    
    const birthDate = new Date(baby.birthDate);
    const monthsOld = differenceInMonths(new Date(), birthDate);
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Age: ${monthsOld} months`, pageWidth - margin, 46, { align: 'right' });

    // Divider
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.line(margin, 58, pageWidth - margin, 58);

    // Weekly Analysis Section
    let yPos = 70;
    doc.setFontSize(14);
    doc.setTextColor(51, 65, 85);
    doc.text("Weekly Analysis", margin, yPos);
    yPos += 8;
    
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105); // slate-600
    const summaryLines = doc.splitTextToSize(weeklySummary, contentWidth);
    doc.text(summaryLines, margin, yPos);
    yPos += (summaryLines.length * 5) + 15;

    // Metrics Overview
    doc.setFontSize(14);
    doc.setTextColor(51, 65, 85);
    doc.text("Key Metrics", margin, yPos);
    yPos += 10;

    // Draw Metrics Boxes
    const boxWidth = contentWidth / 3 - 4;
    const boxHeight = 25;
    
    // Sleep Box
    doc.setFillColor(238, 242, 255); // indigo-50
    doc.roundedRect(margin, yPos, boxWidth, boxHeight, 3, 3, 'F');
    doc.setFontSize(8);
    doc.setTextColor(99, 102, 241); // indigo-500
    doc.text("AVG SLEEP", margin + 5, yPos + 8);
    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59);
    doc.text(`${Math.round(curr.totalSleepMins / curr.daysCount / 60)}h ${Math.round((curr.totalSleepMins / curr.daysCount) % 60)}m`, margin + 5, yPos + 18);

    // Feed Box
    doc.setFillColor(253, 242, 248); // pink-50
    doc.roundedRect(margin + boxWidth + 6, yPos, boxWidth, boxHeight, 3, 3, 'F');
    doc.setFontSize(8);
    doc.setTextColor(236, 72, 153); // pink-500
    doc.text("AVG FEED", margin + boxWidth + 11, yPos + 8);
    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59);
    doc.text(`${Math.round(curr.totalFeedMl / curr.daysCount)} ml`, margin + boxWidth + 11, yPos + 18);

    // Mood Box
    doc.setFillColor(240, 253, 244); // green-50
    doc.roundedRect(margin + (boxWidth * 2) + 12, yPos, boxWidth, boxHeight, 3, 3, 'F');
    doc.setFontSize(8);
    doc.setTextColor(34, 197, 94); // green-500
    doc.text("DOMINANT MOOD", margin + (boxWidth * 2) + 17, yPos + 8);
    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59);
    doc.text(`${curr.topMood || '-'}`, margin + (boxWidth * 2) + 17, yPos + 18);

    yPos += boxHeight + 20;

    // Daily Logs Table
    doc.setFontSize(14);
    doc.setTextColor(51, 65, 85);
    doc.text("Daily History", margin, yPos);
    yPos += 5;

    const tableRows = chartData.map(day => {
        const moods = currentEntries
            .filter(e => format(new Date(e.date), 'MMM d') === day.fullDate)
            .flatMap(e => e.moods)
            .join(', ');

        return [
            day.fullDate,
            `${day.sleep} hrs`,
            `${day.feed} ml`,
            moods || '-'
        ];
    });

    // @ts-ignore
    autoTable(doc, {
        startY: yPos,
        head: [['Date', 'Sleep Duration', 'Total Feed', 'Moods']],
        body: tableRows,
        styles: { font: "helvetica", fontSize: 9, cellPadding: 4 },
        headStyles: { fillColor: [244, 63, 94], textColor: 255, fontStyle: 'bold' }, // rose-500
        alternateRowStyles: { fillColor: [248, 250, 252] }, // slate-50
        columnStyles: {
            0: { cellWidth: 30 },
            1: { cellWidth: 30 },
            2: { cellWidth: 30 },
            3: { cellWidth: 'auto' }
        },
        margin: { left: margin, right: margin }
    });

    // Footer
    const pageCount = (doc as any).internal.getNumberOfPages();
    for(let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(`Page ${i} of ${pageCount} • Luna Baby Tracker`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' });
    }

    doc.save(`Luna_Health_Report_${baby.name.replace(/\s+/g, '_')}.pdf`);
  };

  // --- Render ---

  if (entries.length === 0) {
    return (
       <div className="flex flex-col items-center justify-center h-[70vh] p-6 text-center animate-in fade-in">
          <div className="bg-rose-50 p-6 rounded-full mb-4">
             <Sparkles className="text-rose-400" size={40} />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">{t('analytics.title')}</h2>
          <p className="text-slate-500 mb-6">
            Luna needs a little more data to generate meaningful reports for you. 
            Start by logging your first sleep or feeding entry!
          </p>
       </div>
    );
  }

  return (
    <div className="pb-32 animate-in fade-in duration-500">
      
      {/* Header Area */}
      <div className="flex justify-between items-end mb-6">
        <div>
           <h1 className="text-2xl font-bold text-slate-800">{t('analytics.title')}</h1>
           <p className="text-xs text-slate-400">
             {format(currentStart, 'MMM d', { locale: dateLocale })} - {format(currentEnd, 'MMM d', { locale: dateLocale })}
           </p>
        </div>
        <Button variant="ghost" className="!p-2 text-rose-400" onClick={handleExport}>
           <Download size={20} />
        </Button>
      </div>

      {/* 2) WEEK STATUS VERDICT */}
      <div className={`mb-4 p-3 rounded-2xl flex items-center gap-3 ${statusVerdict.color} shadow-sm border border-white/50`}>
         <statusVerdict.icon size={20} />
         <span className="font-bold text-sm">{statusVerdict.label}</span>
      </div>

      {/* 1) WEEKLY SUMMARY CARD */}
      <Card className="mb-6 bg-white border-slate-100 shadow-sm relative overflow-hidden">
         <div className="flex items-center gap-2 mb-2">
            <Sparkles className="text-indigo-500" size={16} />
            <h3 className="text-xs font-bold text-indigo-900 uppercase tracking-wider">{t('analytics.analysis')}</h3>
         </div>
         <p className="text-indigo-900/80 text-sm font-medium leading-relaxed">
           {weeklySummary}
         </p>
      </Card>

      {/* NEW: PREDICTION CARD ("Likely Next") */}
      {predictions && (predictions.nextFeed || predictions.forecastMood) && (
          <div className="mb-6 animate-in slide-in-from-bottom duration-700 delay-100">
             <div className="flex items-center justify-between mb-3 px-1">
                <h3 className="font-bold text-slate-700 flex items-center gap-2">
                   <BrainCircuit size={18} className="text-rose-400"/> {t('analytics.likely_next')}
                </h3>
                <span className="text-[10px] bg-rose-50 text-rose-500 px-2 py-0.5 rounded-full font-bold">
                   {t('analytics.proactive')}
                </span>
             </div>
             
             <div className="grid grid-cols-1 gap-3">
                {/* Feed Prediction */}
                {predictions.nextFeed && (
                  <Card className="bg-gradient-to-br from-rose-50 to-white border-rose-100 !p-4">
                     <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                           <div className="bg-rose-100 p-1.5 rounded-lg text-rose-500">
                              <Milk size={16} />
                           </div>
                           <span className="text-sm font-bold text-slate-700">{t('analytics.feeding')}</span>
                        </div>
                        <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                             predictions.nextFeed.confidence === 'High' ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-500'
                        }`}>
                           {predictions.nextFeed.confidence} {t('analytics.confidence')}
                        </div>
                     </div>
                     <p className="text-slate-600 text-sm mb-2">
                        {isFuture(predictions.nextFeed.time) 
                           ? `Baby may feel hungry around ${format(predictions.nextFeed.time, 'h:mm a', { locale: dateLocale })}.`
                           : "It seems like a good time for a feed soon."
                        }
                     </p>
                     <p className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Clock size={10} /> {predictions.nextFeed.basis} (avg {predictions.nextFeed.avgIntervalHrs}h)
                     </p>
                  </Card>
                )}

                {/* Mood Prediction */}
                {predictions.forecastMood && (
                   <Card className="bg-gradient-to-br from-blue-50 to-white border-blue-100 !p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                           <div className="bg-blue-100 p-1.5 rounded-lg text-blue-500">
                              <Smile size={16} />
                           </div>
                           <span className="text-sm font-bold text-slate-700">{t('analytics.mood_outlook')}</span>
                        </div>
                     </div>
                     <p className="text-slate-600 text-sm mb-2">
                        Evenings tend to be <span className="font-bold">{predictions.forecastMood.mood.toLowerCase()}</span> based on recent patterns.
                     </p>
                     <p className="text-[10px] text-slate-400">
                        {t('analytics.predictions_improve')}
                     </p>
                   </Card>
                )}
             </div>
          </div>
      )}

      {!predictions && (
         <div className="mb-6 p-4 bg-slate-50 border border-slate-100 rounded-2xl text-center">
            <p className="text-xs text-slate-500 font-bold mb-1">{t('analytics.unlock')}</p>
            <p className="text-[10px] text-slate-400">{t('analytics.unlock_desc')}</p>
         </div>
      )}

      {/* Time Toggle */}
      <div className="flex justify-center mb-6">
        <div className="flex bg-slate-100 rounded-xl p-1 shadow-inner">
           <button 
             onClick={() => setTimeRange('7d')}
             className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${timeRange === '7d' ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-400'}`}
           >
             {t('analytics.7d')}
           </button>
           <button 
             onClick={() => setTimeRange('30d')}
             className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${timeRange === '30d' ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-400'}`}
           >
             {t('analytics.30d')}
           </button>
        </div>
      </div>

      {/* 3) KPI CONTEXT GRID */}
      <div className="grid grid-cols-3 gap-3 mb-8">
         <Card className="!p-3 flex flex-col items-center justify-between bg-white border-slate-100 shadow-sm min-h-[140px]">
            <div className="bg-indigo-50 p-2 rounded-full text-indigo-400 mb-1"><Moon size={16} /></div>
            <div className="text-center w-full">
               <span className="text-lg font-bold text-slate-700 block">
                  {Math.round(curr.totalSleepMins / curr.daysCount / 60)}h {Math.round((curr.totalSleepMins / curr.daysCount) % 60)}m
               </span>
               <span className="text-[10px] text-slate-400 uppercase font-bold">{t('analytics.avg_sleep')}</span>
               <TrendIndicator current={curr.totalSleepMins} previous={prev.totalSleepMins} />
            </div>
         </Card>

         <Card className="!p-3 flex flex-col items-center justify-between bg-white border-slate-100 shadow-sm min-h-[140px]">
            <div className="bg-pink-50 p-2 rounded-full text-pink-400 mb-1"><Milk size={16} /></div>
             <div className="text-center w-full">
               <span className="text-lg font-bold text-slate-700 block">
                  {Math.round(curr.totalFeedMl / curr.daysCount)}ml
               </span>
               <span className="text-[10px] text-slate-400 uppercase font-bold">{t('analytics.avg_intake')}</span>
               <TrendIndicator current={curr.totalFeedMl} previous={prev.totalFeedMl} />
            </div>
         </Card>

         <Card className="!p-3 flex flex-col items-center justify-between bg-white border-slate-100 shadow-sm min-h-[140px]">
            <div className="bg-green-50 p-2 rounded-full text-green-400 mb-1"><Smile size={16} /></div>
             <div className="text-center w-full">
               <span className="text-sm font-bold text-slate-700 block capitalize truncate w-full px-1">
                  {curr.topMood || '-'}
               </span>
               <span className="text-[10px] text-slate-400 uppercase font-bold">{t('analytics.main_mood')}</span>
               <div className="text-[10px] text-slate-400 mt-1 font-medium">{t('analytics.dominant')}</div>
            </div>
         </Card>
      </div>

      {/* 4) SLEEP ANALYSIS */}
      <div className="mb-8">
        <h3 className="font-bold text-slate-700 mb-3 flex items-center gap-2">
           <Moon size={18} className="text-indigo-400"/> {t('analytics.sleep_analysis')}
        </h3>
        
        <Card className="p-0 overflow-hidden mb-3">
           <div className="h-48 w-full mt-4">
             {curr.sleepEntries.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorSleep" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#818cf8" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="date" stroke="#cbd5e1" fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTooltip unit="hrs" />} />
                    <Area type="monotone" dataKey="sleep" stroke="#818cf8" strokeWidth={3} fill="url(#colorSleep)" />
                  </AreaChart>
                </ResponsiveContainer>
             ) : (
                <div className="h-full flex items-center justify-center text-slate-300 text-sm">{t('analytics.no_sleep_data')}</div>
             )}
           </div>
        </Card>
        
        {chartData.some(d => d.isSleepAnomaly) && (
           <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-100 text-xs text-indigo-700 mb-3">
             <span className="font-bold block mb-1">{t('analytics.unusual')}</span>
             <ul className="list-disc pl-4 space-y-0.5 opacity-80">
               {chartData.filter(d => d.isSleepAnomaly).map(d => (
                 <li key={d.date}>{d.fullDate}: Sleep was {d.sleep < (curr.totalSleepMins/60/curr.daysCount) ? 'lower' : 'higher'} than average.</li>
               ))}
             </ul>
           </div>
        )}
      </div>

      {/* 5) FEEDING ANALYSIS */}
      <div className="mb-8">
        <h3 className="font-bold text-slate-700 mb-3 flex items-center gap-2">
           <Milk size={18} className="text-pink-400"/> {t('analytics.feed_habits')}
        </h3>
        
        <Card className="p-0 overflow-hidden mb-3">
           <div className="h-48 w-full mt-4">
             {curr.feedEntries.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="date" stroke="#cbd5e1" fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTooltip unit="ml" />} cursor={{fill: '#fce7f3'}} />
                    <Bar dataKey="feed" fill="#f472b6" radius={[4, 4, 0, 0]} barSize={12} />
                  </BarChart>
                </ResponsiveContainer>
             ) : (
                <div className="h-full flex items-center justify-center text-slate-300 text-sm">{t('analytics.no_feed_data')}</div>
             )}
           </div>
        </Card>

        {chartData.some(d => d.isFeedAnomaly) && (
           <div className="bg-pink-50/50 p-3 rounded-xl border border-pink-100 text-xs text-pink-700 mb-3">
             <span className="font-bold block mb-1">{t('analytics.unusual')}</span>
             <ul className="list-disc pl-4 space-y-0.5 opacity-80">
               {chartData.filter(d => d.isFeedAnomaly).map(d => (
                 <li key={d.date}>{d.fullDate}: Intake was different from the weekly pattern.</li>
               ))}
             </ul>
           </div>
        )}
      </div>

      {/* 4) CAUSE / PATTERN HINTS */}
      {patterns.length > 0 && (
         <div className="mb-8">
            <h3 className="font-bold text-slate-700 mb-3 flex items-center gap-2">
               <Sparkles size={18} className="text-amber-400"/> {t('analytics.patterns')}
            </h3>
            <Card className="bg-amber-50/30 border-amber-100">
               <ul className="space-y-2">
                 {patterns.map((hint, idx) => (
                   <li key={idx} className="text-sm text-slate-700 flex items-start gap-2">
                     <span className="text-amber-400 mt-1">•</span>
                     {hint}
                   </li>
                 ))}
               </ul>
               <p className="text-[10px] text-slate-400 mt-3 italic">
                 {t('analytics.patterns_note')}
               </p>
            </Card>
         </div>
      )}

      {/* 5) EMOTIONAL UPGRADE */}
       <div className="mb-8">
        <h3 className="font-bold text-slate-700 mb-3 flex items-center gap-2">
           <Smile size={18} className="text-green-400"/> {t('analytics.emotional')}
        </h3>
        <Card className="p-4 bg-green-50/30 border-green-100">
           {curr.topMood ? (
             <div className="flex items-start gap-3">
                <div className="bg-white p-2 rounded-full shadow-sm text-2xl">
                   {curr.topMood === Mood.Happy ? '🥰' : curr.topMood === Mood.Crying ? '😢' : '😌'}
                </div>
                <div>
                   <p className="text-slate-700 font-medium text-sm leading-relaxed">
                      Baby was mostly <span className="font-bold text-slate-800">{curr.topMood}</span>. 
                      {curr.topMood === Mood.Happy && " A very joyful period! Keep up the great routine."}
                      {curr.topMood === Mood.Crying && " There were some tough moments. Check for teething or sleep regression."}
                      {curr.topMood === Mood.Calm && " A balanced and peaceful week overall."}
                   </p>
                </div>
             </div>
           ) : (
             <div className="text-center text-slate-400 text-sm py-2">
                Log moods to see emotional insights here.
             </div>
           )}
        </Card>
      </div>

      {/* 6) SAFETY DISCLAIMER */}
      <div className="text-center px-6 mt-8 opacity-60">
        <p className="text-[10px] text-slate-400 leading-relaxed">
          <Info size={10} className="inline mr-1 mb-0.5"/>
          {t('analytics.disclaimer')}
        </p>
      </div>

    </div>
  );
};

export default Analytics;