import { Clock, MapPin, Weight, ShieldCheck, AlertTriangle, Hand } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function DonationCard({ rawItem, onClaim, onVerifyClick, actionLoading }) {
  const [timeLeft, setTimeLeft] = useState('Calculating...');

  // Live real-time internal countdown logic
  useEffect(() => {
    if (!rawItem.created_at) return;

    const expiryTime = new Date(rawItem.created_at).getTime() + (2 * 60 * 60 * 1000);

    const timer = setInterval(() => {
      const now = new Date().getTime();
      const distance = expiryTime - now;

      if (distance < 0) {
        clearInterval(timer);
        setTimeLeft("EXPIRED");
      } else {
        const h = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const m = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((distance % (1000 * 60)) / 1000);
        setTimeLeft(`${h}h ${m}m ${s}s`);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [rawItem.created_at]);

  // Clean 12-hour AM/PM Time Formatter for the block presentation
  const preparedTime = rawItem.created_at ? (() => {
    const dateObj = new Date(rawItem.created_at);
    let hours = dateObj.getHours();
    const minutes = String(dateObj.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    
    hours = hours % 12;
    hours = hours ? hours : 12; // Formats hour '0' to '12'
    return `${hours}:${minutes} ${ampm}`;
  })() : 'N/A';

  const statusColors = {
    Available: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    Accepted: 'bg-amber-50 text-amber-700 border-amber-100',
    Completed: 'bg-slate-100 text-slate-600 border-slate-200'
  };

  // Dynamic fallback image selector to prevent rendering broken blank panels
  const cardImage = rawItem.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60';

  return (
    <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between h-full group">
      
      {/* Top Graphic Image Cover Frame */}
      <div className="relative h-44 w-full bg-slate-50 overflow-hidden">
        <img 
          src={cardImage} 
          alt={rawItem.food_type} 
          className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60';
          }}
        />
        
        {/* State Lifecycle Indicator Tag */}
        <span className={`absolute top-4 right-4 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded-full border shadow-sm ${statusColors[rawItem.status] || 'bg-slate-100 text-slate-600'}`}>
          {rawItem.status}
        </span>
      </div>

      {/* Details Core Interactive Content Panel */}
      <div className="p-5 flex flex-col flex-grow justify-between space-y-4">
        
        {/* Information Headings Typography Group */}
        <div className="space-y-1">
          <span className="text-[10px] font-black tracking-wider uppercase text-slate-400 block">
            {rawItem.restaurant_name || 'UNKNOWN RESTAURANT'}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
            <h3 className="text-base font-black text-brand-dark tracking-tight line-clamp-1">
              {rawItem.food_type}
            </h3>
          </div>
          {rawItem.description && (
            <p className="text-slate-500 text-xs line-clamp-2 font-light leading-relaxed pt-0.5">
              {rawItem.description}
            </p>
          )}
        </div>

        {/* Dynamic Warning Alert Bar (Triggers if item fails custom inspection metrics) */}
        {rawItem.condition_status === 'Rejected on PickUp' && (
          <div className="p-2.5 bg-rose-50/60 rounded-xl border border-rose-100 text-[10px] text-rose-800 font-medium">
            <span className="font-bold flex items-center gap-1">
              <AlertTriangle size={12} className="text-rose-600"/> Flagged PickUp Incident:
            </span>
            <p className="italic mt-0.5 text-slate-600">"{rawItem.rejection_reason}"</p>
          </div>
        )}

        {/* Tactical Parameters Specifications Grid */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2 text-[11px] font-bold text-slate-600">
            <div className="flex items-center gap-1.5 bg-slate-50/80 p-2 rounded-xl border border-slate-100/50">
              <Weight size={13} className="text-brand-primary" />
              <span>{rawItem.quantity || 'N/A'}</span>
            </div>
            
            <div className={`flex items-center gap-1.5 p-2 rounded-xl border ${timeLeft === "EXPIRED" ? "bg-rose-50 text-rose-600 border-rose-100" : "bg-slate-50/80 border-slate-100/50"}`}>
              <Clock size={13} className={timeLeft === "EXPIRED" ? "text-rose-500" : "text-brand-primary"} />
              <span className="font-mono">{timeLeft}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50/80 p-2.5 rounded-xl text-[11px] font-bold text-slate-600 border border-slate-100/50">
            <MapPin size={13} className="text-indigo-500 shrink-0" />
            <span className="truncate">{rawItem.location || 'No distribution routing address set.'}</span>
          </div>
        </div>

        {/* Bottom Timestamp Diagnostics & Process Actions Strip */}
        <div className="pt-3 border-t border-slate-100 flex flex-col gap-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 px-0.5">
            <span className="flex items-center gap-1">⏰ Prepared:</span>
            <span className="text-brand-dark font-black bg-slate-100 px-2 py-0.5 rounded-md text-[10px]">
              {preparedTime}
            </span>
          </div>

          {/* Contextual Transaction Workflow Buttons */}
          {rawItem.status === 'Available' && (
            <button
              onClick={() => onClaim(rawItem.id)}
              disabled={actionLoading || timeLeft === "EXPIRED"}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 bg-brand-dark text-white rounded-xl text-xs font-bold shadow-sm hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Hand size={14} />
              <span>{timeLeft === "EXPIRED" ? "Expired Asset" : "Claim Donation"}</span>
            </button>
          )}

          {rawItem.status === 'Accepted' && (
            <button
              onClick={onVerifyClick}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 bg-brand-primary text-white rounded-xl text-xs font-bold shadow-md hover:bg-pink-600 transition-all cursor-pointer"
            >
              <ShieldCheck size={14} />
              <span>Verify Delivery</span>
            </button>
          )}

          {rawItem.status === 'Completed' && (
            <div className="w-full py-2.5 bg-slate-50 text-slate-400 text-center rounded-xl text-xs font-bold border border-slate-100 select-none">
              Claim Settled ✓
            </div>
          )}
        </div>

      </div>
    </div>
  );
}