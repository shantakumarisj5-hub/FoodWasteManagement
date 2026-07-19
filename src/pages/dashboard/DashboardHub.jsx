import { useState } from 'react';
import { LayoutDashboard, PlusCircle, Radio, Settings, ShieldCheck, User } from 'lucide-react';
import AvailableDonations from '../donations/AvailableDonations';
import PostDonation from '../restaurant/PostDonation';
import { useAuth } from '../../context/AuthContext';

export default function DashboardHub() {
  const [activeTab, setActiveTab] = useState('feed'); // 'feed' or 'post'
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50/50 pt-24 flex flex-col lg:flex-row">
      
      {/* Dynamic Command Sidebar Panel */}
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200/60 p-6 space-y-6 shrink-0">
        <div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Management Hub</span>
          <h2 className="text-lg font-black text-brand-dark mt-0.5">Console Workspace</h2>
          
          {/* Advanced Profile Info Integration Widget */}
          {user && (
            <div className="flex items-center gap-1.5 mt-2 px-2.5 py-1.5 bg-slate-50 border border-slate-100 rounded-xl text-[11px] font-medium text-slate-500 max-w-full">
              <User size={12} className="text-brand-primary shrink-0" />
              <span className="truncate">{user.email}</span>
            </div>
          )}
        </div>

        <nav className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-3 lg:pb-0 scrollbar-none">
          <button
            onClick={() => setActiveTab('feed')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'feed'
                ? 'bg-brand-light text-brand-primary shadow-sm shadow-pink-100'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Radio size={18} />
            <span>NGO Claims Feed</span>
          </button>

          <button
            onClick={() => setActiveTab('post')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'post'
                ? 'bg-brand-light text-brand-primary shadow-sm shadow-pink-100'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <PlusCircle size={18} />
            <span>Add Surplus Item</span>
          </button>
        </nav>

        <div className="hidden lg:block pt-6 border-t border-slate-100 space-y-4">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
            <div className="flex items-center gap-2 text-brand-dark font-bold text-xs uppercase tracking-wider">
              <ShieldCheck size={14} className="text-brand-primary" />
              <span>Verified Node</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Connected securely to the secure local FoodBridge distribution mesh network layer.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Workspace Dynamic Active Content Area */}
      <main className="flex-grow overflow-y-auto">
        {activeTab === 'feed' ? (
          <div className="-mt-16"><AvailableDonations /></div>
        ) : (
          <div className="-mt-16"><PostDonation /></div>
        )}
      </main>

    </div>
  );
}