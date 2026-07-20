import { motion } from 'framer-motion';
import { Heart, ShieldCheck, ArrowRight, Activity, Building2, Store } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Landing() {
  const fadeInUp = {
    initial: { opacity: 0, y: 30 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, ease: "easeOut" }
  };

  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-rose-50/60 via-white to-pink-50/20 min-h-screen pt-24">
      
      {/* Background Decorative Mesh Orbs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-pink-200/30 rounded-full blur-3xl -z-10 pointer-events-none" />
      <div className="absolute top-20 right-1/4 w-80 h-80 bg-rose-200/20 rounded-full blur-3xl -z-10 pointer-events-none" />

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-12 text-center lg:text-left lg:grid lg:grid-cols-12 lg:gap-12 items-center">
        
        {/* Left Content Column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-100 rounded-full text-brand-primary font-semibold text-sm shadow-sm">
            <Activity size={16} className="animate-pulse" />
            <span>Live Food Logistics Network</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-brand-dark tracking-tight leading-tight">
            Bridging Surplus Food <br />
            <span className="text-brand-primary">With Human Need</span>
          </h1>

          <p className="text-slate-600 text-lg md:text-xl max-w-2xl font-light leading-relaxed">
            FoodBridge empowers premium hotels and restaurants to redirect pristine surplus food straight into the hands of local verified rescue shelters instantly.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start pt-4">
            <Link 
              to="/register" 
              className="group px-8 py-4 bg-brand-primary text-white font-bold rounded-xl shadow-md hover:bg-emerald-600 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Donate Surplus Now</span>
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link 
              to="/dashboard" 
              className="px-8 py-4 bg-white text-brand-dark border border-slate-200 font-semibold rounded-xl shadow-sm hover:bg-slate-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              Explore Available Claims
            </Link>
          </div>
        </div>

        {/* Right Graphic/Visual Column */}
        <div className="hidden lg:block lg:col-span-5 relative">
          <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
            <img 
              src="https://images.unsplash.com/photo-1593113598332-cd288d649433?w=600&auto=format&fit=crop&q=80" 
              alt="Community Redistribution" 
              className="w-full object-cover h-[450px]"
            />
            <div className="absolute bottom-6 left-6 right-6 bg-white/90 backdrop-blur-md p-6 rounded-2xl shadow-md border border-white/40">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-brand-primary rounded-xl text-white">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-brand-dark text-lg">100% Secure & Verified</h4>
                  <p className="text-sm text-slate-600">Every donation tracked with digital receipt verifications.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="bg-brand-dark text-white py-12 relative z-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            <div>
              <h3 className="text-3xl md:text-5xl font-black text-brand-primary">14.2K+</h3>
              <p className="text-slate-400 font-medium text-xs uppercase tracking-widest mt-1">Surplus Managed (KG)</p>
            </div>
            <div>
              <h3 className="text-3xl md:text-5xl font-black text-brand-secondary">11,400+</h3>
              <p className="text-slate-400 font-medium text-xs uppercase tracking-widest mt-1">Meals Re-routed</p>
            </div>
            <div>
              <h3 className="text-3xl md:text-5xl font-black text-emerald-400">82</h3>
              <p className="text-slate-400 font-medium text-xs uppercase tracking-widest mt-1">Hotels & Providers</p>
            </div>
            <div>
              <h3 className="text-3xl md:text-5xl font-black text-sky-400">48</h3>
              <p className="text-slate-400 font-medium text-xs uppercase tracking-widest mt-1">Verified Food Banks</p>
            </div>
          </div>
        </div>
      </section>

      {/* Ecosystem Roles Section */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center space-y-3 mb-16">
          <h2 className="text-3xl md:text-4xl font-black text-brand-dark">The FoodBridge Ecosystem</h2>
          <p className="text-slate-500 max-w-xl mx-auto text-base">Integrated roles cooperating to wipe out municipal food allocation gaps.</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 transition-all hover:shadow-md group">
            <div className="p-4 bg-emerald-50 rounded-xl text-brand-primary w-fit group-hover:bg-brand-primary group-hover:text-white transition-colors">
              <Store size={28} />
            </div>
            <h3 className="text-xl font-bold text-brand-dark mt-6 mb-2">Food Providers</h3>
            <p className="text-slate-600 text-sm leading-relaxed">Restaurants, dynamic buffets, and hotels log surplus assets instantly to eliminate carbon penalties.</p>
          </div>

          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 transition-all hover:shadow-md group">
            <div className="p-4 bg-amber-50 rounded-xl text-brand-secondary w-fit group-hover:bg-brand-secondary group-hover:text-white transition-colors">
              <Building2 size={28} />
            </div>
            <h3 className="text-xl font-bold text-brand-dark mt-6 mb-2">Rescue Agencies</h3>
            <p className="text-slate-600 text-sm leading-relaxed">Local NGOs receive automatic notifications to accept, claim, and distribute warm nutrition efficiently.</p>
          </div>

          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 transition-all hover:shadow-md group">
            <div className="p-4 bg-indigo-50 rounded-xl text-brand-accent w-fit group-hover:bg-brand-accent group-hover:text-white transition-colors">
              <Heart size={28} />
            </div>
            <h3 className="text-xl font-bold text-brand-dark mt-6 mb-2">The Community</h3>
            <p className="text-slate-600 text-sm leading-relaxed">Every transaction reduces landfill impact, feeding vulnerable homes while contributing to public environmental scores.</p>
          </div>
        </div>
      </section>

    </div>
  );
}