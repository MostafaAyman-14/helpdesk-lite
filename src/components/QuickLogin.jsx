import React from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Shield, Briefcase } from 'lucide-react';

export default function QuickLogin({ onLoginSuccess }) {
  const { login } = useAuth();

  const handleQuickLogin = async (email) => {
    try {
      await login(email, 'password123');
      if (onLoginSuccess) onLoginSuccess();
    } catch (err) {
      console.error('Quick login failed:', err);
    }
  };

  return (
    <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          ⚡ One-Click Demo Accounts
        </h4>
        <span className="text-[10px] text-slate-500 font-mono">Password: password123</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => handleQuickLogin('alice@company.com')}
          className="flex items-center space-x-2 p-2.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 hover:border-slate-600 rounded-lg text-left transition-all group"
        >
          <div className="p-1.5 bg-blue-500/10 text-blue-400 rounded group-hover:bg-blue-500/20">
            <User className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-200">Alice Vance</div>
            <div className="text-[10px] text-slate-400">Employee</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleQuickLogin('bob@company.com')}
          className="flex items-center space-x-2 p-2.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 hover:border-slate-600 rounded-lg text-left transition-all group"
        >
          <div className="p-1.5 bg-indigo-500/10 text-indigo-400 rounded group-hover:bg-indigo-500/20">
            <Briefcase className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-200">Bob Smith</div>
            <div className="text-[10px] text-slate-400">Support Agent</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleQuickLogin('dana@company.com')}
          className="flex items-center space-x-2 p-2.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 hover:border-slate-600 rounded-lg text-left transition-all group"
        >
          <div className="p-1.5 bg-purple-500/10 text-purple-400 rounded group-hover:bg-purple-500/20">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-200">Dana White</div>
            <div className="text-[10px] text-slate-400">Manager</div>
          </div>
        </button>
      </div>
    </div>
  );
}
