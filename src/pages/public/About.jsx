import { Target, Users, Landmark } from 'lucide-react';

export default function About() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-rose-50/40 via-white to-white pt-28 pb-16 px-6">
      <div className="max-w-4xl mx-auto space-y-16">
        
        {/* Intro Hero Header */}
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <h1 className="text-4xl font-black text-brand-dark tracking-tight">
            Our Mission to Target <span className="text-brand-primary">Zero Waste</span>
          </h1>
          <p className="text-slate-600 font-light text-base leading-relaxed">
            FoodBridge acts as an instantaneous zero-friction logistical infrastructure connecting high-volume food networks directly to localized redistribution hubs.
          </p>
        </div>

        {/* Pillars Core Metrics Layout */}
        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-3">
            <div className="p-3 bg-pink-100 rounded-xl text-brand-primary w-fit"><Target size={20} /></div>
            <h3 className="font-bold text-brand-dark text-base">Instant Velocity</h3>
            <p className="text-xs text-slate-500 leading-relaxed">Moving cooked edible provisions safely before short window expiry timestamps dissolve usability profiles.</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-3">
            <div className="p-3 bg-rose-100 rounded-xl text-brand-secondary w-fit"><Users size={20} /></div>
            <h3 className="font-bold text-brand-dark text-base">Hyperlocal Focus</h3>
            <p className="text-xs text-slate-500 leading-relaxed">Matching regional hotel assets directly within exact geometric kilometer radii limits for immediate operations.</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-3">
            <div className="p-3 bg-purple-100 rounded-xl text-brand-accent w-fit"><Landmark size={20} /></div>
            <h3 className="font-bold text-brand-dark text-base">Audit Transparency</h3>
            <p className="text-xs text-slate-500 leading-relaxed">Ensuring verified tracking parameters so commercial operations meet structural regulatory guidelines easily.</p>
          </div>
        </div>

      </div>
    </div>
  );
}