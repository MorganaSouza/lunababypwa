import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Shield, FileText, HelpCircle, LogOut, Trash2, Lock, Mail, ChevronRight, X, Heart, AlertTriangle, CheckCircle2, Loader2, Calendar } from 'lucide-react';
import { Card, Button } from '../components/ui';
import { addDays, format } from 'date-fns';
import { useLanguage } from '../contexts/LanguageContext';

interface SettingsProps {
  onLogout: () => void;
}

const Settings: React.FC<SettingsProps> = ({ onLogout }) => {
  const navigate = useNavigate();
  const { t, dateLocale } = useLanguage();
  
  // --- SUB-PAGE CONTENT MOCKS ---
  const PAGES = {
    PRIVACY: {
      title: t('settings.privacy_policy'),
      content: (
        <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
          <p><strong>Last Updated: January 2024</strong></p>
          <p>At Luna, your family's privacy is our heartbeat. We understand that the data you track—your baby's growth, health, and memories—is deeply personal.</p>
          <h3 className="font-bold text-slate-800 mt-4">1. Information We Collect</h3>
          <p>We only store the data you explicitly enter: baby details, diary logs, and photos. We do not track your location in the background or sell your data to advertisers.</p>
          <h3 className="font-bold text-slate-800 mt-4">2. How We Use Data</h3>
          <p>Your data is used solely to provide you with insights, charts, and memories within the app. All processing happens securely.</p>
          <h3 className="font-bold text-slate-800 mt-4">3. Security</h3>
          <p>We use industry-standard encryption to protect your memories both in transit and at rest.</p>
        </div>
      )
    },
    TERMS: {
      title: t('settings.terms'),
      content: (
        <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
          <p>Welcome to Luna. By using our app, you agree to these terms, written with respect for you and your family.</p>
          <h3 className="font-bold text-slate-800 mt-4">1. Usage</h3>
          <p>Luna is a support tool, not a medical device. Always consult a pediatrician for health concerns.</p>
          <h3 className="font-bold text-slate-800 mt-4">2. User Conduct</h3>
          <p>You agree to use Luna for personal, non-commercial purposes to track your family's journey.</p>
        </div>
      )
    },
    DATA: {
      title: t('settings.data_ownership'),
      content: (
        <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
          <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 flex items-start gap-3">
             <CheckCircle2 className="text-emerald-500 shrink-0 mt-0.5" size={18} />
             <div>
                <h4 className="font-bold text-emerald-800 text-sm">You are in control.</h4>
                <p className="text-xs text-emerald-700 mt-1">Your data belongs to you, not us.</p>
             </div>
          </div>
          <p>We believe parents should own their digital memories. Here is how we ensure that:</p>
          <ul className="list-disc pl-5 space-y-2">
             <li><strong>Export Rights:</strong> You can request a full export of your data at any time.</li>
             <li><strong>Right to be Forgotten:</strong> If you delete your account, we wipe your data from our servers permanently.</li>
             <li><strong>Transparency:</strong> We will never hide how your data is used.</li>
          </ul>
        </div>
      )
    },
    HELP: {
      title: t('settings.help'),
      content: (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
             <h4 className="font-bold text-slate-700 text-sm mb-2">How do I back up my data?</h4>
             <p className="text-xs text-slate-500 leading-relaxed">Luna automatically backs up your data to the secure cloud whenever you are connected to the internet.</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
             <h4 className="font-bold text-slate-700 text-sm mb-2">Can I invite my partner?</h4>
             <p className="text-xs text-slate-500 leading-relaxed">Yes! Go to Profile &gt; Family Circle to send an invite link.</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
             <h4 className="font-bold text-slate-700 text-sm mb-2">How do I edit an entry?</h4>
             <p className="text-xs text-slate-500 leading-relaxed">Simply tap on any card in the Home or Diary feed to open the detailed view, then tap the Edit icon.</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
             <h4 className="font-bold text-slate-700 text-sm mb-2">Is Luna free?</h4>
             <p className="text-xs text-slate-500 leading-relaxed">Luna offers a generous free tier. Some advanced AI features may require a subscription in the future.</p>
          </div>
        </div>
      )
    }
  };

  const [activePage, setActivePage] = useState<keyof typeof PAGES | null>(null);
  
  // Confirmation States
  const [confirmAction, setConfirmAction] = useState<'logout' | 'delete' | null>(null);
  const [deleteStep, setDeleteStep] = useState<'confirm' | 'processing' | 'done'>('confirm');

  // --- HANDLERS ---
  const handleSupportClick = () => {
    window.location.href = "mailto:support@luna.app?subject=Luna%20Support%20Request";
  };

  const handleDeleteStart = () => {
    setConfirmAction('delete');
    setDeleteStep('confirm');
  };

  const handleDeleteConfirm = () => {
    setDeleteStep('processing');
    
    // Simulate API delay for deletion
    setTimeout(() => {
      setDeleteStep('done');
      
      // Auto logout after showing success message
      setTimeout(() => {
        onLogout();
      }, 4000);
    }, 2500);
  };

  // --- SUB-PAGE RENDERER (Simulates Webview) ---
  if (activePage) {
    const page = PAGES[activePage];
    return (
      <div className="bg-white min-h-screen animate-in slide-in-from-right duration-300">
        <div className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-100 px-6 pt-12 pb-4 flex items-center gap-4 z-10">
           <button onClick={() => setActivePage(null)} className="p-2 -ml-2 hover:bg-slate-50 rounded-full transition-colors">
              <ChevronLeft size={24} className="text-slate-600" />
           </button>
           <h2 className="text-lg font-bold text-slate-800">{page.title}</h2>
        </div>
        <div className="p-6 pb-24">
           {page.content}
        </div>
      </div>
    );
  }

  const recoveryDate = format(addDays(new Date(), 30), 'MMMM d, yyyy', { locale: dateLocale });

  return (
    <div className="pb-24 animate-in slide-in-from-right duration-300 bg-slate-50 min-h-screen relative">
      
      {/* Header */}
      <div className="bg-white px-6 pt-6 pb-4 shadow-sm mb-6 sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-slate-400 hover:bg-slate-50 rounded-full transition-colors">
            <ChevronLeft size={24} />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-800">{t('settings.title')}</h1>
            <p className="text-xs text-slate-400">{t('settings.subtitle')}</p>
          </div>
        </div>
      </div>

      <div className="px-5 space-y-6">
        
        {/* About Luna */}
        <section>
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1">{t('settings.about')}</h3>
          <Card className="bg-gradient-to-br from-rose-50 to-white border-rose-100 flex items-center gap-4 mb-3">
             <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm text-2xl">
                🌙
             </div>
             <div>
                <h2 className="font-bold text-slate-800">Luna Baby Tracker</h2>
                <p className="text-xs text-slate-500">Version 1.0.2 (Build 2024.1)</p>
             </div>
          </Card>
          <p className="px-4 text-xs text-slate-400 italic leading-relaxed text-center">
            {t('settings.about_quote')}
          </p>
        </section>

        {/* Privacy & Trust */}
        <section>
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1">{t('settings.privacy')}</h3>
          <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-50 shadow-sm overflow-hidden">
             <SettingsItem 
                icon={Shield} 
                label={t('settings.privacy_policy')} 
                onClick={() => setActivePage('PRIVACY')}
             />
             <SettingsItem 
                icon={FileText} 
                label={t('settings.terms')} 
                onClick={() => setActivePage('TERMS')}
             />
             <SettingsItem 
                icon={Lock} 
                label={t('settings.data_ownership')} 
                subtitle={t('settings.data_desc')}
                onClick={() => setActivePage('DATA')}
             />
          </div>
          <div className="mt-2 px-2 flex items-center gap-1.5 justify-center opacity-60">
             <Lock size={10} className="text-slate-400" />
             <p className="text-[10px] text-slate-400">{t('settings.encrypted')}</p>
          </div>
        </section>

        {/* Support */}
        <section>
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1">{t('settings.support')}</h3>
           <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-50 shadow-sm overflow-hidden">
             <SettingsItem 
                icon={Mail} 
                label={t('settings.contact')} 
                subtitle={t('settings.contact_desc')}
                onClick={handleSupportClick}
             />
             <SettingsItem 
                icon={HelpCircle} 
                label={t('settings.help')} 
                onClick={() => setActivePage('HELP')}
             />
          </div>
        </section>

        {/* Account Actions */}
        <section>
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1">{t('settings.account')}</h3>
          <div className="space-y-3">
             <button 
                onClick={() => setConfirmAction('logout')}
                className="w-full bg-white border border-slate-100 rounded-2xl p-4 flex items-center gap-3 text-slate-600 font-bold shadow-sm active:scale-[0.98] transition-transform hover:bg-slate-50"
             >
                <LogOut size={18} className="text-slate-400" /> {t('profile.logout')}
             </button>
             <button 
                onClick={handleDeleteStart}
                className="w-full bg-white border border-rose-100 rounded-2xl p-4 flex items-center gap-3 text-rose-500 font-bold shadow-sm active:scale-[0.98] transition-transform hover:bg-rose-50"
             >
                <Trash2 size={18} /> {t('settings.delete')}
             </button>
          </div>
          <div className="mt-4 text-center">
             <p className="text-[10px] text-slate-300">Luna ID: 8829-192-33 • Server: US-East</p>
             <div className="mt-6 text-xs font-bold text-slate-400 flex flex-col items-center gap-1">
                <span>© Luna Care</span>
                <span className="font-normal opacity-70">{t('settings.made_with')}</span>
             </div>
          </div>
        </section>
      </div>

      {/* CONFIRMATION OVERLAYS */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
           <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm animate-in fade-in" onClick={() => deleteStep !== 'processing' && setConfirmAction(null)} />
           <div className="bg-white w-full max-w-sm rounded-3xl p-6 relative z-10 animate-in zoom-in-95 shadow-2xl transition-all duration-300">
              
              {/* Close Button (Hidden during processing) */}
              {deleteStep !== 'processing' && deleteStep !== 'done' && (
                  <button 
                     onClick={() => setConfirmAction(null)}
                     className="absolute top-4 right-4 text-slate-300 hover:text-slate-500"
                  >
                     <X size={20} />
                  </button>
              )}

              {/* LOGOUT MODE */}
              {confirmAction === 'logout' && (
                 <div className="text-center">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                       <LogOut size={28} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800 mb-2">{t('settings.logout_confirm')}</h3>
                    <p className="text-sm text-slate-500 mb-6 px-4">
                       {t('settings.logout_desc')}
                    </p>
                    <div className="flex gap-3">
                       <Button variant="ghost" onClick={() => setConfirmAction(null)} className="flex-1">{t('common.cancel')}</Button>
                       <Button onClick={onLogout} className="flex-1 !bg-slate-800">{t('profile.logout')}</Button>
                    </div>
                 </div>
              )}

              {/* DELETE MODE */}
              {confirmAction === 'delete' && (
                 <div className="text-center">
                    {deleteStep === 'confirm' && (
                        <div className="animate-in fade-in slide-in-from-bottom-2">
                            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500 border border-red-100 shadow-sm">
                                <AlertTriangle size={32} />
                            </div>
                            <h3 className="text-lg font-bold text-slate-800 mb-2">{t('settings.delete_confirm')}</h3>
                            
                            <div className="bg-red-50/50 rounded-xl p-3 mb-4 text-left border border-red-100">
                                <p className="text-xs text-red-800 font-bold flex items-center gap-1.5 mb-1.5">
                                    <Trash2 size={12}/> {t('settings.delete_what')}
                                </p>
                                <ul className="list-disc pl-4 space-y-1 text-[11px] text-red-700/80">
                                    <li>Your profile and baby data will be archived.</li>
                                    <li>Family members will lose access to logs.</li>
                                    <li>Photos will be removed from shared streams.</li>
                                </ul>
                            </div>

                            <div className="bg-emerald-50 rounded-xl p-3 mb-6 text-left border border-emerald-100">
                                <p className="text-xs text-emerald-700 font-bold flex items-center gap-1.5 mb-1">
                                    <Calendar size={12}/> {t('settings.delete_recovery')}
                                </p>
                                <p className="text-[11px] text-emerald-600/90 leading-relaxed">
                                    You can recover your account by logging in before <strong>{recoveryDate}</strong>. After 30 days, your data is permanently deleted.
                                </p>
                            </div>

                            <div className="flex flex-col gap-2">
                                <Button onClick={handleDeleteConfirm} variant="danger" className="w-full">
                                    {t('settings.delete')}
                                </Button>
                                <Button variant="ghost" onClick={() => setConfirmAction(null)} className="w-full">
                                    {t('settings.keep')}
                                </Button>
                            </div>
                        </div>
                    )}

                    {deleteStep === 'processing' && (
                        <div className="py-8 animate-in fade-in">
                            <div className="relative w-16 h-16 mx-auto mb-4">
                                <div className="absolute inset-0 rounded-full border-4 border-slate-100"></div>
                                <div className="absolute inset-0 rounded-full border-4 border-rose-400 border-t-transparent animate-spin"></div>
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <Loader2 size={24} className="text-rose-400 animate-pulse" />
                                </div>
                            </div>
                            <h3 className="text-lg font-bold text-slate-700 mb-1">{t('settings.deactivating')}</h3>
                            <p className="text-xs text-slate-400">{t('profile.backup.desc')}</p>
                        </div>
                    )}

                    {deleteStep === 'done' && (
                        <div className="py-4 animate-in zoom-in">
                            <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-500 border border-emerald-100 shadow-sm">
                                <CheckCircle2 size={32} />
                            </div>
                            <h3 className="text-lg font-bold text-slate-800 mb-2">{t('settings.deactivated')}</h3>
                            <p className="text-sm text-slate-500 leading-relaxed px-2">
                                We're sorry to see you go. Remember, you can log in anytime before <strong>{recoveryDate}</strong> to restore your data.
                            </p>
                            <p className="text-xs text-slate-400 mt-4 animate-pulse">
                                Redirecting to login...
                            </p>
                        </div>
                    )}
                 </div>
              )}
           </div>
        </div>
      )}
    </div>
  );
};

const SettingsItem = ({ 
  icon: Icon, 
  label, 
  subtitle,
  onClick 
}: { 
  icon: any, 
  label: string, 
  subtitle?: string,
  onClick?: () => void
}) => (
  <button 
    onClick={onClick}
    className="w-full flex items-center justify-between p-4 hover:bg-slate-50 active:bg-slate-100 transition-colors text-left group"
  >
     <div className="flex items-center gap-3">
        <div className="text-slate-400 group-hover:text-rose-400 transition-colors"><Icon size={18} /></div>
        <div>
           <div className="text-sm font-bold text-slate-700">{label}</div>
           {subtitle && <div className="text-[10px] text-slate-400 leading-tight mt-0.5">{subtitle}</div>}
        </div>
     </div>
     <ChevronRight size={16} className="text-slate-300" />
  </button>
);

export default Settings;