import React from 'react';
import { LucideIcon } from 'lucide-react';

export const Card: React.FC<{ children: React.ReactNode; className?: string; onClick?: () => void }> = ({ children, className = '', onClick }) => (
  <div onClick={onClick} className={`bg-white rounded-3xl shadow-sm border border-slate-100 p-5 transition-all duration-300 hover:shadow-md ${className}`}>
    {children}
  </div>
);

export const Button: React.FC<{
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  className?: string;
  onClick?: () => void;
  icon?: LucideIcon;
  disabled?: boolean;
}> = ({ children, variant = 'primary', className = '', onClick, icon: Icon, disabled }) => {
  const base = "px-6 py-3 rounded-2xl font-semibold transition-all duration-200 flex items-center justify-center gap-2 select-none";
  const interaction = disabled 
    ? "opacity-50 cursor-not-allowed grayscale" 
    : "active:scale-95 cursor-pointer hover:-translate-y-0.5 hover:brightness-105 hover:shadow-lg";
  
  const variants = {
    primary: "bg-rose-400 text-white shadow-md shadow-rose-200 ring-2 ring-transparent hover:ring-rose-200",
    secondary: "bg-blue-50 text-slate-600 border border-transparent hover:border-blue-200",
    ghost: "bg-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-700",
    danger: "bg-red-50 text-red-500 border border-red-100 hover:bg-red-100 hover:border-red-200"
  };

  return (
    <button 
      onClick={!disabled ? onClick : undefined} 
      disabled={disabled}
      className={`${base} ${interaction} ${variants[variant]} ${className}`}
    >
      {Icon && <Icon size={20} />}
      {children}
    </button>
  );
};

export const Badge: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = 'bg-slate-100 text-slate-600' }) => (
  <span className={`px-3 py-1 rounded-full text-xs font-bold ${color}`}>
    {children}
  </span>
);

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
  <input 
    {...props} 
    className={`w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-200 transition-shadow duration-200 ${props.className}`} 
  />
);

export const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={`animate-pulse bg-slate-200 rounded-xl ${className}`}></div>
);