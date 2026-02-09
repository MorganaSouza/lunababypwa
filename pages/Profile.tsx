import React, { useMemo, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BabyProfile, Caregiver, CaregiverRole, AccessLevel } from '../types';
import { Button, Card, Badge, Input } from '../components/ui';
import { 
  Camera, Settings, Shield, ChevronRight, 
  UserPlus, Heart, Ruler, Weight, Droplet, Stethoscope, 
  Cloud, Lock, Sparkles, Edit3, Baby, LogOut, 
  TrendingUp, CheckCircle2, Clock, ShieldCheck, MapPin, X, Upload, Trash2, Mail, Check, Phone
} from 'lucide-react';
import { 
  differenceInYears, differenceInMonths, differenceInDays, 
  addYears, addMonths, format, subMonths, subDays 
} from 'date-fns';
import { useLanguage } from '../contexts/LanguageContext';

interface ProfileProps {
  baby: BabyProfile;
  onUpdateBaby: (updates: Partial<BabyProfile>) => void;
}

const Profile: React.FC<ProfileProps> = ({ baby, onUpdateBaby }) => {
  const navigate = useNavigate();
  const { t, dateLocale } = useLanguage();
  
  // --- STATE: Health Info (Local state for functionality) ---
  const [healthInfo, setHealthInfo] = useState({
    bloodType: 'A+',
    allergies: '', 
    pediatrician: 'Dr. Sarah Smith',
    pediatricianPhone: '555-0123'
  });

  // --- STATE: Edit Profile ---
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    birthDate: '',
    bio: '',
    photoUrl: '',
    weight: '',
    height: '',
    bloodType: '',
    allergies: '',
    pediatrician: '',
    pediatricianPhone: ''
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- STATE: Invite Flow ---
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteStep, setInviteStep] = useState<1 | 2 | 3>(1);
  const [inviteData, setInviteData] = useState<{ name: string; email: string; role: CaregiverRole; access: AccessLevel }>({
    name: '', email: '', role: 'Partner', access: 'Can Contribute'
  });
  const [showInviteSuccess, setShowInviteSuccess] = useState(false);

  // --- 1. Age Calculation Logic ---
  const ageDetails = useMemo(() => {
    const birth = new Date(baby.birthDate);
    const today = new Date();
    
    const years = differenceInYears(today, birth);
    const months = differenceInMonths(today, birth) % 12;
    const days = differenceInDays(today, addMonths(addYears(birth, years), months));
    
    let text = '';
    if (years > 0) text += `${years}y `;
    if (months > 0) text += `${months}m `;
    text += `${days}d`;
    
    return { text, years, months, days };
  }, [baby.birthDate]);

  const journeyStats = {
    daysUsingApp: 45,
    entries: 128,
    photos: 42,
    entriesThisWeek: 12,
    photosThisWeek: 3
  };

  const completeness = useMemo(() => {
    const fields = [
      baby.photoUrl,
      baby.weight,
      baby.height,
      healthInfo.bloodType,
      healthInfo.pediatrician,
      healthInfo.allergies,
      baby.bio
    ];
    const filled = fields.filter(Boolean).length;
    const total = fields.length;
    return Math.round((filled / total) * 100);
  }, [baby, healthInfo]);

  const joinedDate = format(subMonths(new Date(), 2), 'MMMM yyyy', { locale: dateLocale });
  const pendingCount = (baby.caregivers || []).filter(c => c.status === 'pending').length;

  // --- EDIT HANDLERS ---
  const handleEditOpen = () => {
    setEditForm({
      name: baby.name,
      birthDate: baby.birthDate.split('T')[0], // Ensure YYYY-MM-DD format for date input
      bio: baby.bio || '',
      photoUrl: baby.photoUrl || '',
      weight: baby.weight ? baby.weight.toString() : '',
      height: baby.height ? baby.height.toString() : '',
      bloodType: healthInfo.bloodType,
      allergies: healthInfo.allergies || '',
      pediatrician: healthInfo.pediatrician,
      pediatricianPhone: healthInfo.pediatricianPhone
    });
    setIsEditing(true);
  };

  const handleEditSave = () => {
    onUpdateBaby({
      name: editForm.name,
      birthDate: editForm.birthDate,
      bio: editForm.bio,
      photoUrl: editForm.photoUrl,
      weight: parseFloat(editForm.weight) || baby.weight,
      height: parseFloat(editForm.height) || baby.height
    });
    setHealthInfo({
      bloodType: editForm.bloodType,
      allergies: editForm.allergies,
      pediatrician: editForm.pediatrician,
      pediatricianPhone: editForm.pediatricianPhone
    });
    setIsEditing(false);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditForm(prev => ({ ...prev, photoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCallPediatrician = () => {
    if (healthInfo.pediatricianPhone) {
        window.location.href = `tel:${healthInfo.pediatricianPhone}`;
    }
  };

  // --- INVITE HANDLERS ---
  const openInviteModal = () => {
    setInviteStep(1);
    setInviteData({ name: '', email: '', role: 'Partner', access: 'Can Contribute' });
    setIsInviteOpen(true);
  };

  const handleSendInvite = () => {
    const newCaregiver: Caregiver = {
      id: Date.now().toString(),
      name: inviteData.name || 'Invited User',
      email: inviteData.email,
      role: inviteData.role,
      access: inviteData.access,
      status: 'pending',
      initials: (inviteData.name || inviteData.email).slice(0, 2).toUpperCase()
    };
    
    const updatedCaregivers = [...(baby.caregivers || []), newCaregiver];
    onUpdateBaby({ caregivers: updatedCaregivers });
    
    setIsInviteOpen(false);
    setShowInviteSuccess(true);
    setTimeout(() => setShowInviteSuccess(false), 3000);
  };

  const removeCaregiver = (id: string) => {
    if (window.confirm("Are you sure you want to remove this person from the family circle?")) {
        const updated = (baby.caregivers || []).filter(c => c.id !== id);
        onUpdateBaby({ caregivers: updated });
    }
  };

  return (
    <div className="pb-24 animate-in slide-in-from-right duration-300 bg-slate-50 min-h-screen relative">
      
      {/* 1) EMOTIONAL HEADER */}
      <div className="bg-white rounded-b-[40px] shadow-sm pb-8 pt-2 relative overflow-hidden mb-6">
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-rose-50 to-white opacity-60 z-0"></div>
        
        <div className="relative z-10 flex flex-col items-center">
           {/* Photo & Edit */}
           <div className="relative mb-3 group cursor-pointer" onClick={handleEditOpen}>
              <div 
                className="w-28 h-28 rounded-full bg-cover bg-center border-4 border-white shadow-xl shadow-rose-100 transition-transform group-active:scale-95"
                style={{ backgroundImage: `url(${baby.photoUrl || 'https://picsum.photos/200'})` }}
              />
              <div className="absolute bottom-1 right-1 bg-white text-rose-500 p-2 rounded-full shadow-md border border-rose-50">
                <Camera size={14} />
              </div>
           </div>
           
           <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
             {baby.name}
             <button onClick={handleEditOpen} className="text-slate-300 hover:text-rose-400 bg-slate-50 p-1 rounded-full"><Edit3 size={14}/></button>
           </h1>
           
           {/* Age Pill */}
           <div className="flex items-center gap-2 mt-2">
              <div className="bg-rose-50 text-rose-500 font-bold px-4 py-1.5 rounded-full text-sm shadow-sm border border-rose-100 flex items-center gap-2">
                <Sparkles size={12} className="text-rose-400" />
                {ageDetails.text} old
              </div>
           </div>

           <div className="text-center mt-3">
             <p className="text-slate-400 text-xs font-medium">
                {t('profile.journey_start')} {joinedDate}
             </p>
             <p className="text-rose-400/80 text-[10px] font-medium mt-1 italic px-4">
               "{baby.bio || "Every day tells a new story."}"
             </p>
           </div>

           {/* Profile Completeness */}
           {completeness < 100 && (
             <div className="mt-4 flex items-center gap-3 bg-indigo-50/50 px-4 py-2 rounded-xl border border-indigo-50">
               <div className="w-8 h-8 rounded-full border-2 border-indigo-200 flex items-center justify-center text-[10px] font-bold text-indigo-500">
                 {completeness}%
               </div>
               <div className="text-left">
                  <p className="text-xs font-bold text-indigo-900 flex items-center gap-1">
                      {t('profile.completeness')} 
                      {completeness > 80 && <span className="text-rose-400">❤️</span>}
                  </p>
                  <p className="text-[10px] text-indigo-400">
                     {completeness > 80 ? t('profile.almost_there') : t('profile.complete_desc')}
                  </p>
               </div>
             </div>
           )}
        </div>
      </div>

      <div className="px-5 space-y-6">

        {/* 2) LIFE STATS */}
        <div className="grid grid-cols-3 gap-3">
           <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm text-center relative overflow-hidden">
              <div className="text-xl font-bold text-slate-700">{journeyStats.daysUsingApp}</div>
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">{t('profile.stats.days')}</div>
              <div className="absolute top-0 right-0 p-1 opacity-10"><Clock size={40} /></div>
           </div>
           
           <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm text-center">
              <div className="text-xl font-bold text-slate-700">{journeyStats.entries}</div>
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wide mb-1">{t('profile.stats.memories')}</div>
              <div className="text-[9px] bg-green-50 text-green-600 px-1.5 py-0.5 rounded-full inline-block font-bold">
                 +{journeyStats.entriesThisWeek} {t('profile.stats.week')}
              </div>
           </div>
           
           <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm text-center">
              <div className="text-xl font-bold text-slate-700">{journeyStats.photos}</div>
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wide mb-1">{t('profile.stats.photos')}</div>
              <div className="text-[9px] bg-blue-50 text-blue-500 px-1.5 py-0.5 rounded-full inline-block font-bold">
                 +{journeyStats.photosThisWeek} {t('profile.stats.new')}
              </div>
           </div>
        </div>

        {/* 3) GROWTH SNAPSHOT */}
        <section>
          <div className="flex justify-between items-center mb-3 px-1">
             <h3 className="text-sm font-bold text-slate-700 flex items-center gap-2">
               <Baby size={18} className="text-rose-400"/> {t('profile.growth.title')}
             </h3>
             <div className="text-right">
                <span className="text-[10px] text-slate-500 block">{t('profile.growth.last_recorded')} {format(subDays(new Date(), 3), 'MMM d', { locale: dateLocale })}</span>
                <span className="text-[9px] text-slate-400 block font-normal">{t('profile.growth.updated')}</span>
             </div>
          </div>
          <Card className="flex items-center justify-between bg-white !p-4 relative overflow-hidden">
             <div className="absolute top-0 left-0 w-1 h-full bg-rose-400"></div>
             
             <div className="flex items-center gap-3 flex-1">
                <div className="bg-blue-50 p-2.5 rounded-full text-blue-400">
                  <Weight size={20} />
                </div>
                <div>
                   <p className="text-xl font-bold text-slate-700">{baby.weight} <span className="text-sm font-normal text-slate-400">{t('common.kg')}</span></p>
                   <p className="text-[10px] text-slate-400 font-bold uppercase">{t('profile.growth.weight')}</p>
                </div>
             </div>
             
             <div className="w-px h-10 bg-slate-100 mx-2"></div>
             
             <div className="flex items-center gap-3 flex-1 pl-2">
                <div className="bg-green-50 p-2.5 rounded-full text-green-400">
                  <Ruler size={20} />
                </div>
                <div>
                   <p className="text-xl font-bold text-slate-700">{baby.height} <span className="text-sm font-normal text-slate-400">{t('common.cm')}</span></p>
                   <p className="text-[10px] text-slate-400 font-bold uppercase">{t('profile.growth.height')}</p>
                </div>
             </div>

             <div className="absolute right-2 top-2">
                <TrendingUp size={14} className="text-green-400" />
             </div>
             
             <div className="absolute bottom-2 right-4 text-[9px] text-slate-300 italic">
                {t('profile.growth.steady')}
             </div>
          </Card>
        </section>

        {/* 4) VITAL INFO */}
        <section>
          <div className="flex justify-between items-center mb-3 px-1">
            <h3 className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <ShieldCheck size={18} className="text-emerald-400"/> {t('profile.health.title')}
            </h3>
            {healthInfo.bloodType && healthInfo.pediatrician && (
                <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full">
                    <CheckCircle2 size={10} /> {t('profile.health.emergency')}
                </span>
            )}
          </div>
          
          <div className="grid grid-cols-2 gap-3">
             <Card className="!p-3 bg-white border-slate-100 flex flex-col gap-1">
                <div className="flex items-center gap-2 mb-1">
                   <Droplet size={14} className="text-rose-400" />
                   <span className="text-xs font-bold text-slate-500">{t('profile.health.blood')}</span>
                </div>
                <div className="font-bold text-slate-700 text-lg">{healthInfo.bloodType || '--'}</div>
             </Card>
             
             <Card 
               onClick={handleEditOpen}
               className={`!p-3 border-slate-100 flex flex-col gap-1 cursor-pointer transition-colors hover:bg-slate-50 ${healthInfo.allergies ? 'bg-white' : 'bg-slate-50 border-dashed'}`}
             >
                <div className="flex items-center gap-2 mb-1">
                   <Shield size={14} className="text-orange-400" />
                   <span className="text-xs font-bold text-slate-500">{t('profile.health.allergies')}</span>
                </div>
                {healthInfo.allergies ? (
                    <div className="font-bold text-slate-700">{healthInfo.allergies}</div>
                ) : (
                    <div className="text-[10px] text-slate-400 leading-tight">
                        {t('profile.health.no_allergies')} <br/><span className="text-slate-300">{t('profile.health.tap_update')}</span>
                    </div>
                )}
             </Card>
             
             <Card className="!p-3 bg-gradient-to-br from-white to-blue-50 border-blue-100 flex flex-col gap-1 col-span-2 shadow-sm">
                <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2 mb-1">
                        <Stethoscope size={14} className="text-blue-500" />
                        <span className="text-xs font-bold text-blue-900">{t('profile.health.pediatrician')}</span>
                    </div>
                    {healthInfo.pediatrician ? (
                        <button 
                            onClick={handleCallPediatrician}
                            className="text-[10px] bg-blue-500 text-white px-3 py-1 rounded-full font-bold shadow-sm shadow-blue-200 active:scale-95 transition-transform"
                        >
                            {t('profile.health.call')}
                        </button>
                    ) : (
                         <span className="text-[10px] text-rose-400 font-bold animate-pulse">{t('profile.health.missing')}</span>
                    )}
                </div>
                
                {healthInfo.pediatrician ? (
                     <div>
                        <div className="font-bold text-slate-700">{healthInfo.pediatrician}</div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <MapPin size={10} /> City Clinic • {healthInfo.pediatricianPhone}
                        </div>
                        <div className="mt-2 text-[10px] text-blue-400 font-bold bg-blue-50/50 p-1.5 rounded-lg inline-block">
                           {t('profile.health.important')}
                        </div>
                     </div>
                ) : (
                    <div className="text-xs text-slate-400">{t('profile.health.add_doc')}</div>
                )}
             </Card>
          </div>
        </section>

        {/* 5) FAMILY CIRCLE (ENHANCED) */}
        <section>
           <div className="flex justify-between items-center mb-3 px-1">
             <h3 className="text-sm font-bold text-slate-700">{t('profile.family.title')}</h3>
             <div className="flex items-center gap-2">
                {pendingCount > 0 && (
                  <span className="text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full animate-in fade-in">
                      {pendingCount} {t('profile.family.pending')}
                  </span>
                )}
                <button 
                  onClick={openInviteModal}
                  className="text-xs font-bold text-rose-400 flex items-center gap-1 bg-rose-50 px-2 py-1 rounded-lg hover:bg-rose-100 transition-colors"
                >
                    <UserPlus size={14} /> {t('profile.family.invite')}
                </button>
             </div>
           </div>
           
           <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-50 shadow-sm overflow-hidden">
              {/* Owner */}
              <div className="p-3 flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-rose-100 flex items-center justify-center text-rose-500 font-bold text-sm border-2 border-white shadow-sm">M</div>
                    <div>
                       <p className="text-sm font-bold text-slate-700">{t('profile.family.mom')}</p>
                       <p className="text-[10px] text-slate-400">{t('profile.family.primary')}</p>
                    </div>
                 </div>
                 <Badge color="bg-green-50 text-green-600 text-[10px]">{t('profile.family.owner')}</Badge>
              </div>

              {/* Invited Caregivers List */}
              {baby.caregivers && baby.caregivers.map(person => (
                <div key={person.id} className="p-3 flex items-center justify-between group">
                   <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-purple-100 flex items-center justify-center text-purple-500 font-bold text-xs border border-purple-50">
                          {person.initials}
                      </div>
                      <div>
                         <p className="text-sm font-bold text-slate-700">{person.name} {person.status === 'pending' && <span className="text-slate-300 font-normal italic">(Pending)</span>}</p>
                         <p className="text-[10px] text-slate-400 flex items-center gap-1">
                             {person.role} • {person.access}
                         </p>
                      </div>
                   </div>
                   <button 
                     onClick={() => removeCaregiver(person.id)}
                     className="text-slate-300 hover:text-red-400 p-2 opacity-0 group-hover:opacity-100 transition-opacity"
                   >
                       <Trash2 size={14} />
                   </button>
                </div>
              ))}

              {/* Placeholder / Add New Trigger */}
              {(!baby.caregivers || baby.caregivers.length === 0) && (
                  <div 
                    onClick={openInviteModal}
                    className="p-3 flex items-center justify-between opacity-60 hover:opacity-100 transition-opacity cursor-pointer bg-slate-50/50"
                  >
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 border border-dashed border-slate-300">
                        <UserPlus size={16} />
                        </div>
                        <div>
                        <p className="text-sm font-bold text-slate-700">{t('profile.family.partner')}</p>
                        <p className="text-[10px] text-slate-400">{t('profile.family.invite_desc')}</p>
                        </div>
                    </div>
                    <ChevronRight size={16} className="text-slate-300"/>
                  </div>
              )}
           </div>
        </section>

        {/* SEPARATOR */}
        <div className="border-t border-slate-200/60 my-2"></div>

        {/* 6) BACKUP & SYSTEM */}
        <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1">{t('profile.backup.title')}</h3>
            <div className="bg-white rounded-2xl p-4 flex items-center gap-3 border border-slate-100 mb-4 shadow-sm">
                <div className="bg-blue-50 p-2 rounded-full text-blue-400 shadow-sm">
                    <Cloud size={18} />
                </div>
                <div className="flex-1">
                    <h4 className="text-sm font-bold text-slate-700">{t('profile.backup.safe')}</h4>
                    <p className="text-[10px] text-slate-400">{t('profile.backup.desc')}</p>
                </div>
                <Lock size={16} className="text-green-400" />
            </div>

            <Button 
                variant="secondary" 
                className="w-full justify-between !bg-white border border-slate-100 !text-slate-700 mb-6"
                onClick={() => navigate('/settings')}
            >
                <span className="flex items-center gap-2"><Settings size={18}/> {t('profile.backup.settings')}</span>
                <ChevronRight size={16} className="text-slate-300"/>
            </Button>
            
            <div className="flex justify-center pb-8">
                <button className="flex items-center gap-2 text-rose-300 text-xs font-bold hover:text-rose-500 transition-colors">
                    <LogOut size={14} /> {t('profile.logout')}
                </button>
            </div>
            
            <div className="text-center text-[10px] text-slate-300 pb-2">
                Logged in as mom@example.com • Luna v1.0.2
            </div>
        </div>

      </div>

      {/* --- MODAL 1: EDIT PROFILE IDENTITY --- */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm animate-in fade-in" onClick={() => setIsEditing(false)}></div>
          <div className="bg-white w-full max-w-sm rounded-t-[32px] sm:rounded-3xl p-6 relative z-10 animate-in slide-in-from-bottom duration-300 shadow-2xl overflow-y-auto max-h-[85vh] no-scrollbar">
            
            <div className="flex justify-between items-center mb-6">
               <h2 className="text-lg font-bold text-slate-800">{t('profile.edit.title')}</h2>
               <button onClick={() => setIsEditing(false)} className="bg-slate-50 p-2 rounded-full text-slate-400 hover:text-slate-600">
                  <X size={18} />
               </button>
            </div>

            <div className="space-y-6">
               <div className="flex flex-col items-center">
                  <div className="relative mb-3">
                    <div 
                      className="w-24 h-24 rounded-full bg-cover bg-center border-4 border-white shadow-md bg-slate-100"
                      style={{ backgroundImage: `url(${editForm.photoUrl || 'https://via.placeholder.com/200?text=No+Photo'})` }}
                    />
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute bottom-0 right-0 bg-rose-500 text-white p-2 rounded-full shadow-md hover:bg-rose-600 transition-colors"
                    >
                       <Upload size={14} />
                    </button>
                    <input 
                       type="file" 
                       ref={fileInputRef} 
                       className="hidden" 
                       accept="image/*"
                       onChange={handlePhotoUpload}
                    />
                  </div>
               </div>

               {/* IDENTITY */}
               <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 block ml-1">{t('profile.edit.identity')}</label>
                  <div className="space-y-3">
                      <Input 
                        value={editForm.name}
                        onChange={(e) => setEditForm(prev => ({...prev, name: e.target.value}))}
                        placeholder={t('profile.edit.baby_name')}
                        className="!bg-slate-50 !border-slate-100"
                      />
                       <div className="relative">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1 block">{t('profile.edit.birth_date')}</label>
                          <Input 
                            type="date"
                            value={editForm.birthDate}
                            onChange={(e) => setEditForm(prev => ({...prev, birthDate: e.target.value}))}
                            className="!bg-slate-50 !border-slate-100"
                          />
                       </div>
                      <Input 
                        value={editForm.bio}
                        onChange={(e) => setEditForm(prev => ({...prev, bio: e.target.value}))}
                        placeholder={t('profile.edit.bio_ph')}
                        className="!bg-slate-50 !border-slate-100"
                      />
                  </div>
               </div>

               {/* GROWTH */}
               <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 block ml-1">{t('profile.edit.growth')}</label>
                  <div className="flex gap-3">
                      <div className="flex-1 relative">
                          <Input 
                            type="number"
                            value={editForm.weight}
                            onChange={(e) => setEditForm(prev => ({...prev, weight: e.target.value}))}
                            placeholder="0.0"
                            className="!bg-slate-50 !border-slate-100"
                          />
                          <span className="absolute right-4 top-3.5 text-xs font-bold text-slate-400">{t('common.kg')}</span>
                      </div>
                      <div className="flex-1 relative">
                          <Input 
                            type="number"
                            value={editForm.height}
                            onChange={(e) => setEditForm(prev => ({...prev, height: e.target.value}))}
                            placeholder="0.0"
                            className="!bg-slate-50 !border-slate-100"
                          />
                          <span className="absolute right-4 top-3.5 text-xs font-bold text-slate-400">{t('common.cm')}</span>
                      </div>
                  </div>
               </div>

               {/* MEDICAL */}
               <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2 block ml-1">{t('profile.edit.medical')}</label>
                  <div className="space-y-3">
                      <div className="flex gap-3">
                          <Input 
                            value={editForm.bloodType}
                            onChange={(e) => setEditForm(prev => ({...prev, bloodType: e.target.value}))}
                            placeholder="Blood Type (e.g. A+)"
                            className="!bg-slate-50 !border-slate-100 w-1/3"
                          />
                           <Input 
                            value={editForm.allergies}
                            onChange={(e) => setEditForm(prev => ({...prev, allergies: e.target.value}))}
                            placeholder="Allergies (Optional)"
                            className="!bg-slate-50 !border-slate-100 flex-1"
                          />
                      </div>
                      <div className="relative">
                          <Stethoscope size={16} className="absolute left-3 top-3.5 text-slate-400" />
                          <Input 
                            value={editForm.pediatrician}
                            onChange={(e) => setEditForm(prev => ({...prev, pediatrician: e.target.value}))}
                            placeholder="Pediatrician Name"
                            className="!bg-slate-50 !border-slate-100 !pl-10"
                          />
                      </div>
                      <div className="relative">
                          <Phone size={16} className="absolute left-3 top-3.5 text-slate-400" />
                          <Input 
                            value={editForm.pediatricianPhone}
                            onChange={(e) => setEditForm(prev => ({...prev, pediatricianPhone: e.target.value}))}
                            placeholder="Clinic Phone Number"
                            className="!bg-slate-50 !border-slate-100 !pl-10"
                          />
                      </div>
                  </div>
               </div>

               <div className="flex gap-3 pt-2">
                  <Button variant="ghost" onClick={() => setIsEditing(false)} className="flex-1">{t('common.cancel')}</Button>
                  <Button onClick={handleEditSave} className="flex-1">{t('common.save')}</Button>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 2: INVITE FLOW --- */}
      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm animate-in fade-in" onClick={() => setIsInviteOpen(false)}></div>
           <div className="bg-white w-full max-w-sm rounded-t-[32px] sm:rounded-3xl p-6 relative z-10 animate-in slide-in-from-bottom duration-300 shadow-2xl overflow-hidden">
              
              <div className="flex justify-between items-center mb-6">
                 <div>
                    <h2 className="text-lg font-bold text-slate-800">{t('profile.invite.title')}</h2>
                    <p className="text-xs text-slate-400">{t('profile.invite.step', { step: inviteStep })}</p>
                 </div>
                 <button onClick={() => setIsInviteOpen(false)} className="bg-slate-50 p-2 rounded-full text-slate-400 hover:text-slate-600">
                    <X size={18} />
                 </button>
              </div>

              {/* Progress Bar */}
              <div className="flex gap-1 mb-6">
                  {[1, 2, 3].map(step => (
                     <div key={step} className={`h-1 flex-1 rounded-full ${step <= inviteStep ? 'bg-rose-400' : 'bg-slate-100'}`}></div>
                  ))}
              </div>

              <div className="space-y-6">
                 {/* STEP 1: WHO */}
                 {inviteStep === 1 && (
                    <div className="space-y-4 animate-in slide-in-from-right">
                       <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1 block">{t('profile.invite.name')}</label>
                          <Input 
                             value={inviteData.name}
                             onChange={(e) => setInviteData({...inviteData, name: e.target.value})}
                             placeholder="e.g. Grandma Alice"
                             className="!bg-slate-50 !border-slate-100"
                          />
                       </div>
                       <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1 block">{t('profile.invite.email')}</label>
                          <div className="relative">
                             <Mail size={16} className="absolute left-3 top-3.5 text-slate-400" />
                             <Input 
                                value={inviteData.email}
                                onChange={(e) => setInviteData({...inviteData, email: e.target.value})}
                                placeholder="alice@example.com"
                                className="!bg-slate-50 !border-slate-100 !pl-10"
                                type="email"
                             />
                          </div>
                          <p className="text-[10px] text-slate-400 mt-2 flex gap-1">
                             <Shield size={12}/> {t('profile.invite.email_desc')}
                          </p>
                       </div>
                       <Button 
                          onClick={() => setInviteStep(2)} 
                          className="w-full mt-4"
                          disabled={!inviteData.email}
                       >
                          {t('common.next')}
                       </Button>
                    </div>
                 )}

                 {/* STEP 2: ROLE */}
                 {inviteStep === 2 && (
                    <div className="space-y-4 animate-in slide-in-from-right">
                       <p className="text-sm font-bold text-slate-700">{t('profile.invite.role')}</p>
                       <div className="grid grid-cols-2 gap-3">
                          {['Partner', 'Grandparent', 'Caregiver', 'Relative', 'Other'].map(role => (
                             <button
                                key={role}
                                onClick={() => setInviteData({...inviteData, role: role as CaregiverRole})}
                                className={`p-3 rounded-xl border text-sm font-bold transition-all ${
                                   inviteData.role === role 
                                   ? 'bg-rose-50 border-rose-300 text-rose-500 shadow-sm' 
                                   : 'bg-white border-slate-100 text-slate-500 hover:bg-slate-50'
                                }`}
                             >
                                {role}
                             </button>
                          ))}
                       </div>
                       <Button onClick={() => setInviteStep(3)} className="w-full mt-4">{t('common.next')}</Button>
                    </div>
                 )}

                 {/* STEP 3: ACCESS */}
                 {inviteStep === 3 && (
                    <div className="space-y-4 animate-in slide-in-from-right">
                       <p className="text-sm font-bold text-slate-700">{t('profile.invite.access')}</p>
                       <div className="space-y-3">
                          {[
                             { id: 'View Only', desc: 'Can only view timeline & photos.' },
                             { id: 'Can Contribute', desc: 'Can add entries and upload photos.' },
                             { id: 'Full Access', desc: 'Can edit profile and manage settings.' }
                          ].map((level) => (
                             <button
                                key={level.id}
                                onClick={() => setInviteData({...inviteData, access: level.id as AccessLevel})}
                                className={`w-full text-left p-4 rounded-xl border transition-all flex justify-between items-center ${
                                   inviteData.access === level.id 
                                   ? 'bg-rose-50 border-rose-300 shadow-sm' 
                                   : 'bg-white border-slate-100'
                                }`}
                             >
                                <div>
                                   <div className={`font-bold text-sm ${inviteData.access === level.id ? 'text-rose-600' : 'text-slate-700'}`}>{level.id}</div>
                                   <div className="text-[10px] text-slate-400">{level.desc}</div>
                                </div>
                                {inviteData.access === level.id && <CheckCircle2 size={18} className="text-rose-500"/>}
                             </button>
                          ))}
                       </div>
                       
                       <p className="text-[10px] text-slate-400 text-center px-4">
                          You can revoke or change this access at any time from the Family Circle settings.
                       </p>

                       <Button onClick={handleSendInvite} className="w-full mt-2">
                          {t('profile.invite.send')}
                       </Button>
                    </div>
                 )}
              </div>
           </div>
        </div>
      )}

      {/* SUCCESS TOAST */}
      {showInviteSuccess && (
         <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] bg-slate-800/90 backdrop-blur-md text-white px-4 py-2 rounded-full shadow-xl flex items-center gap-2 animate-in zoom-in-95 fade-in slide-in-from-top-2">
            <Check size={16} className="text-emerald-400" />
            <span className="text-xs font-bold">{t('profile.invite.sent')}</span>
         </div>
      )}
    </div>
  );
};

export default Profile;