import { useState } from 'react';
import { supabase } from '../../config/supabaseClient';
import { CheckCircle, XCircle, Key, Trash2, Edit3, Clock, MapPin, Building2, Phone, ShieldCheck, Utensils } from 'lucide-react';

export default function RestaurantDashboard({ donations, userProfile, onRefresh, onEditItem }) {
  const [otpInputs, setOtpInputs] = useState({});
  const [otpErrors, setOtpErrors] = useState({});
  const [loadingId, setLoadingId] = useState(null);

  // Approve NGO Claim & Generate 4-Digit OTP
  const handleApproveClaim = async (donationId) => {
    setLoadingId(donationId);
    const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
    
    await supabase.from('donations').update({
      status: 'Pickup Pending',
      otp_code: generatedOtp,
      pickup_otp: generatedOtp
    }).eq('id', donationId);

    setLoadingId(null);
    onRefresh();
  };

  // Reject Claim & Relist Item
  const handleRejectClaim = async (donationId) => {
    setLoadingId(donationId);
    await supabase.from('donations').update({
      status: 'Available',
      ngo_id: null,
      ngo_name: null,
      ngo_phone: null,
      ngo_address: null,
      otp_code: null,
      pickup_otp: null
    }).eq('id', donationId);

    setLoadingId(null);
    onRefresh();
  };

  // Handover Verification & Complete Handover
  const handleVerifyOtpAndComplete = async (donationId, correctOtp) => {
    const entered = otpInputs[donationId]?.trim();
    const targetCode = String(correctOtp || '').trim();

    if (entered && entered === targetCode) {
      setLoadingId(donationId);
      await supabase.from('donations').update({
        status: 'Completed',
        condition_status: 'Verified Fresh and Collected'
      }).eq('id', donationId);

      setOtpErrors({ ...otpErrors, [donationId]: null });
      setLoadingId(null);
      onRefresh();
    } else {
      setOtpErrors({ ...otpErrors, [donationId]: 'Invalid Pass Code. Ask NGO volunteer for their pass code.' });
    }
  };

  // Delete Listing
  const handleDeleteListing = async (donationId) => {
    if (window.confirm('Are you sure you want to delete this listing?')) {
      await supabase.from('donations').delete().eq('id', donationId);
      onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        {donations.map((item) => {
          const activeOtp = item.otp_code || item.pickup_otp;

          return (
            <div key={item.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-4 flex flex-col justify-between">
              
              <div className="space-y-3">
                {/* Header Row: Status Badge + Restaurant Name Tag */}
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
                    
                    {/* RESTAURANT PORTAL NAME TAG */}
                    <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-[11px] font-bold rounded-full flex items-center gap-1 border border-emerald-100">
                      <Utensils size={11} /> {item.restaurant_name || userProfile?.orgName || 'Restaurant Portal'}
                    </span>
                  </div>

                  <span className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                    <Clock size={12} /> {item.quantity || 'Batch'}
                  </span>
                </div>

                {/* Food Details */}
                <div className="flex gap-4">
                  {(item.food_image_data || item.image) && (
                    <img src={item.food_image_data || item.image} alt="Food" className="w-20 h-20 rounded-2xl object-cover border border-slate-100" />
                  )}
                  <div>
                    <h3 className="font-black text-slate-800 text-base">{item.food_type || item.title}</h3>
                    <p className="text-xs text-slate-500 font-medium">{item.restaurant_name || userProfile?.orgName || 'Kitchen Batch'} • {item.quantity}</p>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                      <MapPin size={12} /> {item.location || item.pickup_address || 'Davanagere'}
                    </p>
                  </div>
                </div>

                {/* NGO Contact Details Card (When Claimed) */}
                {item.ngo_name && (
                  <div className="p-3 bg-purple-50/50 rounded-2xl border border-purple-100 space-y-1 text-xs">
                    <p className="font-bold text-purple-900 flex items-center gap-1">
                      <Building2 size={13} className="text-purple-600" /> Claimed by: {item.ngo_name}
                    </p>
                    {item.ngo_phone && (
                      <p className="text-purple-700 flex items-center gap-1">
                        <Phone size={12} /> Contact: {item.ngo_phone}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Actions Section */}
              <div className="border-t border-slate-100 pt-4 space-y-3">
                {item.status === 'Claim Requested' && (
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      disabled={loadingId === item.id}
                      onClick={() => handleApproveClaim(item.id)} 
                      className="py-2.5 bg-emerald-600 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1 hover:bg-emerald-700 transition-all"
                    >
                      <CheckCircle size={14} /> Approve Claim
                    </button>
                    <button 
                      disabled={loadingId === item.id}
                      onClick={() => handleRejectClaim(item.id)} 
                      className="py-2.5 bg-rose-600 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1 hover:bg-rose-700 transition-all"
                    >
                      <XCircle size={14} /> Reject
                    </button>
                  </div>
                )}

                {/* VERIFICATION INPUT (NO OTP SHOWN TO RESTAURANT) */}
                {(item.status === 'Pickup Pending' || item.status === 'Claim Approved') && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>Enter NGO Volunteer Pass Code:</span>
                    </div>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        maxLength={4} 
                        placeholder="4-digit OTP" 
                        value={otpInputs[item.id] || ''} 
                        onChange={(e) => setOtpInputs({ ...otpInputs, [item.id]: e.target.value })}
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold w-full text-center tracking-widest focus:ring-2 focus:ring-slate-800 outline-none"
                      />
                      <button 
                        disabled={loadingId === item.id}
                        onClick={() => handleVerifyOtpAndComplete(item.id, activeOtp)} 
                        className="px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center gap-1 hover:bg-slate-900 transition-all"
                      >
                        <Key size={12} /> Verify & Complete
                      </button>
                    </div>
                    {otpErrors[item.id] && <p className="text-[11px] font-bold text-rose-600">{otpErrors[item.id]}</p>}
                  </div>
                )}

                {item.status === 'Completed' && (
                  <div className="py-2 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl text-center flex items-center justify-center gap-1 border border-emerald-100">
                    <ShieldCheck size={14} /> Handover Verified & Completed
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-50">
                  <button onClick={() => onEditItem(item)} className="p-1.5 text-slate-400 hover:text-slate-700 text-xs font-bold flex items-center gap-1 transition-colors">
                    <Edit3 size={14} /> Edit
                  </button>
                  <button onClick={() => handleDeleteListing(item.id)} className="p-1.5 text-rose-400 hover:text-rose-600 text-xs font-bold flex items-center gap-1 transition-colors">
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}