import React, { useState, useEffect } from 'react';
import { Button, Input } from '../components/ui';
import { 
  Moon, Sparkles, Heart, ArrowRight, Loader2, Baby, Star, 
  User, Mail, ArrowLeft, CheckCircle2, Lock, KeyRound, 
  ShieldCheck, Eye, EyeOff 
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface LoginProps {
  onLogin: () => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const { t } = useLanguage();
  const [mode, setMode] = useState<AuthMode>('login');
  const [mounted, setMounted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  
  // Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    setMounted(true);
  }, []);

  // Clear errors when switching modes
  useEffect(() => {
    setError('');
    setSuccessMsg('');
    setEmail('');
    setPassword('');
    setName('');
    setShowPassword(false);
  }, [mode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    // Validation
    if (mode === 'forgot') {
        if (!email.includes('@')) {
            setError('Please enter a valid email address.');
            return;
        }
    } else {
        if (!email || !password) {
            setError('Please fill in all fields.');
            return;
        }
        if (mode === 'register' && !name) {
            setError('Please tell us your name.');
            return;
        }
    }
    
    setIsLoading(true);

    // Simulate Network Request
    setTimeout(() => {
      setIsLoading(false);
      
      if (mode === 'forgot') {
        setSuccessMsg(t('auth.link_sent'));
        return;
      }
      
      // For Login and Register, we proceed to the app
      onLogin();
    }, 2000);
  };

  const handleGoogleLogin = () => {
      setIsGoogleLoading(true);
      // Simulate Google Auth Delay
      setTimeout(() => {
          setIsGoogleLoading(false);
          onLogin();
      }, 2500);
  };

  return (
    <div className="h-full w-full bg-[#FAFAFA] flex flex-col items-center justify-center p-6 relative overflow-hidden min-h-screen">
      
      {/* Dynamic Background Elements */}
      <div className={`absolute top-[-10%] left-[-20%] w-[70%] h-[50%] bg-rose-200/30 rounded-full blur-[100px] transition-all duration-[2000ms] ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`} />
      <div className={`absolute bottom-[-10%] right-[-20%] w-[70%] h-[50%] bg-indigo-200/30 rounded-full blur-[100px] transition-all duration-[2000ms] delay-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`} />
      
      {/* Decorative Stars for warmth */}
      <Star className="absolute top-16 left-8 text-rose-300/40 animate-pulse duration-[3000ms]" size={14} />
      <Star className="absolute bottom-32 right-12 text-indigo-300/40 animate-pulse duration-[4000ms] delay-700" size={12} />

      {/* Main Card */}
      <div className="w-full max-w-sm relative z-10 flex flex-col">
        
        {/* Branding Area */}
        <div className={`flex flex-col items-center mb-8 transition-all duration-700 ease-out ${mode === 'login' ? 'translate-y-0' : '-translate-y-2'}`}>
          <div className="relative mb-5 group cursor-default">
            <div className="w-20 h-20 bg-gradient-to-tr from-rose-100 via-white to-indigo-50 rounded-[28px] flex items-center justify-center shadow-xl shadow-rose-100/50 transform rotate-3 transition-transform duration-700 group-hover:rotate-0 border border-white">
               <Moon size={36} className="text-slate-600 drop-shadow-sm" />
               <Sparkles size={16} className="text-rose-400 absolute top-4 right-4 animate-ping duration-[3000ms]" />
            </div>
          </div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight">{t('app.name')}</h1>
          <p className="text-sm text-slate-400 font-medium tracking-wide mt-1">{t('app.tagline')}</p>
        </div>

        {/* Auth Form Container */}
        <form 
            onSubmit={handleSubmit} 
            className="bg-white/70 backdrop-blur-xl p-8 rounded-[40px] border border-white/60 shadow-2xl shadow-slate-200/50 animate-in fade-in slide-in-from-bottom-8 duration-700 relative overflow-hidden"
        >
          {/* Subtle top highlight */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-rose-200/50 to-transparent opacity-50"></div>

          {/* Header Text */}
          <div className="text-center mb-6">
             <h2 className="text-xl font-bold text-slate-800 tracking-tight">
                 {mode === 'login' && t('auth.welcome')}
                 {mode === 'register' && t('auth.begin_journey')}
                 {mode === 'forgot' && t('auth.recover')}
             </h2>
             <p className="text-xs text-slate-400 mt-1.5 font-medium">
                 {mode === 'login' && t('auth.welcome_sub')}
                 {mode === 'register' && t('auth.register_sub')}
                 {mode === 'forgot' && t('auth.recover_sub')}
             </p>
          </div>

          {successMsg ? (
              <div className="bg-emerald-50/80 p-6 rounded-3xl border border-emerald-100 text-center animate-in zoom-in-95 duration-300">
                 <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center mx-auto mb-3 text-emerald-500 shadow-sm border border-emerald-50">
                    <CheckCircle2 size={28} />
                 </div>
                 <h3 className="font-bold text-emerald-900 text-sm mb-1">{t('auth.link_sent')}</h3>
                 <p className="text-xs text-emerald-700/80 mb-6 leading-relaxed px-2">{successMsg}</p>
                 
                 <button 
                    type="button" 
                    onClick={() => setMode('login')}
                    className="w-full py-3 bg-emerald-500 text-white rounded-2xl text-sm font-bold hover:bg-emerald-600 transition-all shadow-md shadow-emerald-200 hover:shadow-lg active:scale-95"
                 >
                    {t('auth.back_login')}
                 </button>
              </div>
          ) : (
             <div className="space-y-4">
                {/* Registration Name Field */}
                {mode === 'register' && (
                    <div className="space-y-1.5 animate-in slide-in-from-left-2 fade-in duration-300">
                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider ml-1">{t('auth.full_name')}</label>
                        <div className="relative group">
                            <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-rose-400 transition-colors" />
                            <Input 
                                type="text" 
                                placeholder={t('auth.name_placeholder')}
                                value={name}
                                onChange={e => setName(e.target.value)}
                                className="!bg-slate-50/50 !border-slate-100 focus:!bg-white focus:!border-rose-200 focus:!ring-4 focus:!ring-rose-50 !rounded-2xl h-12 pl-12 transition-all duration-300 placeholder:text-slate-300 text-slate-700 font-medium"
                            />
                        </div>
                    </div>
                )}

                {/* Email Field */}
                <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider ml-1">{t('input.email')}</label>
                    <div className="relative group">
                        <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-rose-400 transition-colors" />
                        <Input 
                            type="email" 
                            placeholder={t('input.email_placeholder')}
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            className="!bg-slate-50/50 !border-slate-100 focus:!bg-white focus:!border-rose-200 focus:!ring-4 focus:!ring-rose-50 !rounded-2xl h-12 pl-12 transition-all duration-300 placeholder:text-slate-300 text-slate-700 font-medium"
                        />
                    </div>
                </div>
                
                {/* Password Field */}
                {mode !== 'forgot' && (
                    <div className="space-y-1.5 animate-in slide-in-from-right-2 fade-in duration-300">
                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider ml-1">{t('input.password')}</label>
                        <div className="relative group">
                            <KeyRound size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-rose-400 transition-colors" />
                            <Input 
                                type={showPassword ? "text" : "password"} 
                                placeholder="••••••••" 
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                className="!bg-slate-50/50 !border-slate-100 focus:!bg-white focus:!border-rose-200 focus:!ring-4 focus:!ring-rose-50 !rounded-2xl h-12 pl-12 pr-12 transition-all duration-300 placeholder:text-slate-300 text-slate-700 font-medium"
                            />
                            <button 
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500 transition-colors"
                            >
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                        {mode === 'login' && (
                            <div className="flex justify-end pr-1">
                                <button type="button" onClick={() => setMode('forgot')} className="text-[11px] font-bold text-slate-400 hover:text-rose-500 transition-colors flex items-center gap-1">
                                    {t('auth.forgot_pass')}
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Error Message */}
                {error && (
                    <div className="text-center text-xs text-rose-500 font-bold bg-rose-50 py-3 rounded-2xl border border-rose-100 animate-in zoom-in-95 flex items-center justify-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 inline-block" /> {error}
                    </div>
                )}

                {/* Submit Button */}
                <div className="pt-4">
                    <Button 
                        onClick={() => {}} // Handled by form submit
                        disabled={isLoading || isGoogleLoading}
                        className="w-full !h-14 !rounded-2xl !bg-slate-800 text-white shadow-xl shadow-slate-200 hover:shadow-2xl hover:shadow-slate-300 hover:scale-[1.02] active:scale-[0.98] transition-all relative overflow-hidden group"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 opacity-0 group-hover:opacity-100 transition-opacity" />
                        
                        <div className="relative flex items-center justify-center gap-2">
                            {isLoading ? (
                                <>
                                    <Loader2 size={20} className="animate-spin text-slate-400" />
                                    <span className="text-slate-200 font-medium">Processing...</span>
                                </>
                            ) : (
                                <>
                                    <span className="font-bold text-base tracking-wide">
                                        {mode === 'login' && t('auth.login_btn')}
                                        {mode === 'register' && t('auth.create_account_btn')}
                                        {mode === 'forgot' && t('auth.send_link')}
                                    </span>
                                    {mode !== 'forgot' && <ArrowRight size={18} className="opacity-60 group-hover:translate-x-1 transition-transform" />}
                                </>
                            )}
                        </div>
                    </Button>

                    {/* Trust Microcopy */}
                    {mode !== 'forgot' && (
                        <div className="mt-4 flex items-center justify-center gap-1.5 opacity-60">
                            <ShieldCheck size={10} className="text-slate-400" />
                            <span className="text-[10px] text-slate-400 font-medium">{t('auth.secure_badge')}</span>
                        </div>
                    )}
                </div>
             </div>
          )}

          {mode === 'forgot' && !successMsg && (
             <div className="text-center pt-2">
                <button 
                    type="button" 
                    onClick={() => setMode('login')}
                    className="text-xs font-bold text-slate-400 hover:text-slate-600 flex items-center justify-center gap-1.5 mx-auto py-2"
                >
                    <ArrowLeft size={14} /> {t('auth.back_login')}
                </button>
             </div>
          )}
        </form>

        {/* Social / Divider (Login/Register Only) */}
        {mode !== 'forgot' && (
            <div className="mt-8 flex flex-col gap-5 animate-in fade-in duration-700 delay-200">
                <div className="flex items-center gap-4 px-6 opacity-60">
                    <div className="h-px bg-slate-200 flex-1" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('auth.or_continue')}</span>
                    <div className="h-px bg-slate-200 flex-1" />
                </div>

                <div className="grid grid-cols-2 gap-4 px-1">
                    <button 
                        type="button" 
                        onClick={handleGoogleLogin}
                        disabled={isGoogleLoading || isLoading}
                        className="flex items-center justify-center gap-2.5 p-3.5 rounded-2xl border border-slate-100 bg-white/80 text-slate-600 text-xs font-bold hover:bg-white hover:border-slate-200 hover:shadow-md hover:-translate-y-0.5 transition-all shadow-sm active:scale-95 disabled:opacity-70"
                    >
                        {isGoogleLoading ? (
                             <Loader2 size={16} className="animate-spin text-slate-400" />
                        ) : (
                             <svg className="w-4 h-4" viewBox="0 0 24 24"><path fill="currentColor" d="M12.545,10.239v3.821h5.445c-0.712,2.315-2.647,3.972-5.445,3.972c-3.332,0-6.033-2.701-6.033-6.032s2.701-6.032,6.033-6.032c1.498,0,2.866,0.549,3.921,1.453l2.814-2.814C17.503,2.988,15.139,2,12.545,2C7.021,2,2.543,6.477,2.543,12s4.478,10,10.002,10c8.396,0,10.249-7.85,9.426-11.748L12.545,10.239z"/></svg>
                        )}
                        <span>Google</span>
                    </button>
                    <button 
                        type="button" 
                        disabled={isGoogleLoading || isLoading}
                        className="flex items-center justify-center gap-2.5 p-3.5 rounded-2xl border border-slate-100 bg-white/80 text-slate-600 text-xs font-bold hover:bg-white hover:border-slate-200 hover:shadow-md hover:-translate-y-0.5 transition-all shadow-sm active:scale-95 disabled:opacity-70"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24"><path fill="currentColor" d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.78 1.18-.19 2.31-.89 3.51-.84 1.54.06 2.7.79 3.44 1.92-3.03 1.8-2.51 6.35.64 7.61-.24 1.23-.71 2.42-1.62 3.5zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>
                        <span>Apple</span>
                    </button>
                </div>

                <div className="text-center mt-2">
                    {mode === 'login' ? (
                        <p className="text-xs text-slate-400 font-medium">
                            {t('auth.new_here')} <button onClick={() => setMode('register')} className="text-rose-400 font-bold hover:text-rose-500 hover:underline transition-all">{t('auth.create_account_link')}</button>
                        </p>
                    ) : (
                        <p className="text-xs text-slate-400 font-medium">
                            {t('auth.already_member')} <button onClick={() => setMode('login')} className="text-rose-400 font-bold hover:text-rose-500 hover:underline transition-all">{t('auth.login_link')}</button>
                        </p>
                    )}
                </div>
            </div>
        )}
      </div>
      
      {/* Footer Text */}
      <div className="absolute bottom-6 left-0 w-full text-center opacity-40 animate-in fade-in duration-1000 delay-1000">
        <p className="text-[10px] text-slate-400 font-medium flex items-center justify-center gap-1.5">
           {t('splash.footer')}
        </p>
      </div>
    </div>
  );
};

export default Login;