import { useState } from 'react';
import { supabase } from '../../config/supabaseClient';
import { Hand, MapPin, Clock, ShieldCheck, KeyRound, Building2 } from 'lucide-react';

export default function NgoDashboard({ donations, userProfile, onRefresh, onOpenVerificationModal }) {
  const [loadingId, setLoadingId] = useState(null);

  const handleClaimRequest = async (donationId) => {
    setLoadingId(donationId);
    await supabase.from('donations').update({
      status: 'Claim Requested',
      ngo_id: userProfile?.id || 'ngo_user',
      ngo_name: userProfile?.orgName || 'Hope Foundation NGO',
      ngo_phone: userProfile?.phone || '+91 98765 43210',
      ngo_address: userProfile?.address || 'Near City Center, Davanagere'
    }).eq('id', donationId);

    setLoadingId(null);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        {donations.map((item) => {
          const activeOtp = item.otp_code || item.pickup_otp;

          return (
            <div key={item.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-4 flex flex-col justify-between">
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                      item.status === 'Available' ? 'bg-emerald-100 text-emerald-800' :
                      item.status === 'Claim Requested' ? 'bg-amber-100 text-amber-800' :
                      item.status === 'Pickup Pending' || item.status === 'Claim Approved' ? 'bg-blue-100 text-blue-800' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {item.status}
                    </span>

                    <span className="px-2.5 py-1 bg-purple-50 text-purple-700 text-[11px] font-bold rounded-full flex items-center gap-1 border border-purple-100">
                      <Building2 size={11} /> {userProfile?.orgName || 'NGO Portal'}
                    </span>
                  </div>

                  <span className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                    <Clock size={12} /> {item.expires_in || '4h remaining'}
                  </span>
                </div>

                <div className="flex gap-4">
                  {(item.food_image_data || item.image) && (
                    <img src={item.food_image_data || item.image} alt="Food" className="w-20 h-20 rounded-2xl object-cover border border-slate-100" />
                  )}
                  <div>
                    <h3 className="font-black text-slate-800 text-base">{item.food_type || item.title}</h3>
                    <p className="text-xs text-slate-500 font-medium">{item.restaurant_name || 'Restaurant'} • {item.quantity}</p>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                      <MapPin size={12} /> {item.location || item.pickup_address || 'Davanagere'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Status & Pass Code Section */}
              <div className="border-t border-slate-100 pt-4">
                {item.status === 'Available' && (
                  <button 
                    disabled={loadingId === item.id}
                    onClick={() => handleClaimRequest(item.id)} 
                    className="w-full py-3 bg-slate-800 text-white text-xs font-bold rounded-xl hover:bg-slate-900 transition-all flex items-center justify-center gap-1.5"
                  >
                    <Hand size={14} /> Claim Food Donation
                  </button>
                )}

                {item.status === 'Claim Requested' && (
                  <div className="p-3 bg-amber-50 text-amber-800 rounded-xl text-xs font-bold text-center">
                    Request pending restaurant approval...
                  </div>
                )}

                {/* SHOW OTP ONLY ON NGO DASHBOARD */}
                {(item.status === 'Pickup Pending' || item.status === 'Claim Approved') && (
                  <div className="space-y-3">
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-1">
                      <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Your Handover Pass Code</span>
                      <div className="text-2xl font-black text-emerald-900 tracking-widest">{activeOtp || '----'}</div>
                      <p className="text-[10px] text-emerald-700 font-medium">Show this code to restaurant during pickup</p>
                    </div>

                    {onOpenVerificationModal && (
                      <button 
                        onClick={() => onOpenVerificationModal(item)}
                        className="w-full py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1 hover:bg-emerald-700"
                      >
                        <KeyRound size={14} /> Verify Handover with AI Inspection
                      </button>
                    )}
                  </div>
                )}

                {item.status === 'Completed' && (
                  <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1">
                    <ShieldCheck size={14} /> Handover Completed
                  </div>
                )}
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}