import React from 'react';
import { Utensils, MapPin, KeyRound, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function DonationCard({ rawItem, onClaim, onAccept, onVerifyClick }) {
  const { userProfile } = useAuth();

  // Normalize user role and status to avoid case-sensitivity bugs
  const userRole = (userProfile?.role || '').toLowerCase();
  const isNgo = userRole === 'ngo' || userRole === 'receiver';

  const status = (rawItem.status || 'Available').trim();
  const lowerStatus = status.toLowerCase();

  // Fallback field mappings
  const foodType = rawItem.food_type || rawItem.title || 'Surplus Food';
  const restaurantName = rawItem.restaurant_name || rawItem.donor_name || 'Local Kitchen';
  const quantity = rawItem.quantity || 'Standard Batch';
  const location = rawItem.location || rawItem.pickup_address || 'Davanagere Hub';
  const imageUrl = rawItem.image || rawItem.image_url;

  return (
    <div className="relative bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 flex flex-col justify-between hover:shadow-md transition-all">
      
      <div className="space-y-3">
        {/* Food Image */}
        {imageUrl ? (
          <img src={imageUrl} alt={foodType} className="w-full h-44 object-cover rounded-2xl" />
        ) : (
          <div className="w-full h-36 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400">
            <Utensils size={32} />
          </div>
        )}

        {/* Header Title & Status Badge */}
        <div className="flex justify-between items-start gap-2">
          <h3 className="font-extrabold text-slate-800 text-base">{foodType}</h3>
          <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full shrink-0 ${
            lowerStatus === 'available' ? 'bg-emerald-100 text-emerald-700' :
            lowerStatus === 'claim requested' ? 'bg-amber-100 text-amber-700' :
            lowerStatus === 'pickup pending' ? 'bg-blue-100 text-blue-700' :
            'bg-slate-100 text-slate-600'
          }`}>
            {status}
          </span>
        </div>

        {/* Details */}
        <p className="text-xs text-slate-500 font-medium">{restaurantName} • {quantity}</p>
        
        <div className="flex items-center gap-1 text-[11px] text-slate-400">
          <MapPin size={12} /> {location}
        </div>

        {/* GREEN OTP PASS - ONLY SHOWS TO NGO */}
        {lowerStatus === 'pickup pending' && rawItem.otp_code && isNgo && (
          <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-2xl space-y-1 text-center">
            <span className="text-[10px] font-black uppercase text-emerald-600 tracking-wider">NGO Pickup Pass OTP</span>
            <div className="text-2xl font-black text-emerald-800 tracking-widest">{rawItem.otp_code}</div>
            <p className="text-[10px] text-emerald-600 font-medium">Show this code to the restaurant at pickup</p>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="pt-2">
        {lowerStatus === 'available' && (
          <button
            onClick={() => onClaim && onClaim(rawItem.id)}
            className="w-full py-2.5 bg-emerald-600 text-white font-bold text-xs rounded-xl hover:bg-emerald-700 cursor-pointer transition-all shadow-sm"
          >
            Request Claim
          </button>
        )}

        {lowerStatus === 'claim requested' && (
          <button
            onClick={() => onAccept && onAccept(rawItem.id)}
            className="w-full py-2.5 bg-amber-500 text-white font-bold text-xs rounded-xl hover:bg-amber-600 cursor-pointer transition-all shadow-sm animate-pulse"
          >
            Approve NGO Claim
          </button>
        )}

        {lowerStatus === 'pickup pending' && (
          <button
            onClick={() => onVerifyClick && onVerifyClick(rawItem)}
            className="w-full py-2.5 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-700 cursor-pointer transition-all shadow-sm flex items-center justify-center gap-2"
          >
            <KeyRound size={14} /> Verify Handover OTP
          </button>
        )}

        {lowerStatus === 'completed' && (
          <div className="flex items-center justify-center gap-1 text-xs font-bold text-emerald-600 py-2 bg-emerald-50 rounded-xl">
            <Check size={16} /> Handover Completed
          </div>
        )}
      </div>

    </div>
  );
}