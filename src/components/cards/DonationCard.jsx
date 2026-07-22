import { useEffect, useState } from 'react';
import { CheckCircle, Clock, MapPin, ShieldAlert, XCircle } from 'lucide-react';
import { MapContainer, Marker, Polyline, Popup, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const normalizeStatus = (status) =>
  String(status || 'available').trim().toLowerCase().replace(/\s+/g, '_');

const asNumber = (...values) => {
  for (const value of values) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
};

export default function DonationCard({ rawItem, onClaim, onAccept, onReject, onVerifyClick }) {
  const [timeLeft, setTimeLeft] = useState(rawItem.expires_in || 'Active');
  const [showMiniMap, setShowMiniMap] = useState(false);

  useEffect(() => {
    if (!rawItem.expires_at) {
      return undefined;
    }

    const updateCountdown = () => {
      const diff = new Date(rawItem.expires_at).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft('Expired');
        return;
      }

      const hours = Math.floor(diff / 3600000);
      const minutes = Math.floor((diff % 3600000) / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${hours}h ${minutes}m ${seconds}s left`);
    };

    updateCountdown();
    const interval = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(interval);
  }, [rawItem.expires_at, rawItem.expires_in]);

  const currentStatus = normalizeStatus(rawItem.status);
  const restaurantLat = asNumber(rawItem.latitude, rawItem.lat) ?? 13.4674;
  const restaurantLng = asNumber(rawItem.longitude, rawItem.lng) ?? 75.9218;
  const ngoLat = asNumber(rawItem.ngo_latitude, rawItem.ngo_lat);
  const ngoLng = asNumber(rawItem.ngo_longitude, rawItem.ngo_lng);
  const restoCoords = [restaurantLat, restaurantLng];
  const ngoCoords = ngoLat !== null && ngoLng !== null ? [ngoLat, ngoLng] : null;
  const imageSrc = rawItem.image || rawItem.image_url || rawItem.food_image_data;
  const pickupOtp = rawItem.otp_code || rawItem.pickup_otp;
  const expiryLabel = rawItem.expires_at ? timeLeft : rawItem.expires_in || 'Active';

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 space-y-4 flex flex-col justify-between">
      <div className="space-y-3">
        {imageSrc && (
          <div className="w-full h-36 rounded-2xl overflow-hidden bg-slate-100 relative">
            <img src={imageSrc} alt={rawItem.food_type || rawItem.title || 'Food batch'} className="w-full h-full object-cover" />
            <span className="absolute top-2 left-2 px-2.5 py-0.5 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold rounded-full uppercase">
              {rawItem.food_category || 'Veg'}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
            currentStatus === 'available' ? 'bg-emerald-50 text-emerald-600' :
            currentStatus.includes('claim') ? 'bg-amber-50 text-amber-600' :
            currentStatus === 'pickup_pending' ? 'bg-indigo-50 text-indigo-600' :
            currentStatus === 'rejected' ? 'bg-rose-50 text-rose-600' :
            currentStatus === 'completed' ? 'bg-slate-100 text-slate-700' : 'bg-slate-100 text-slate-600'
          }`}>
            {String(rawItem.status || 'available').replaceAll('_', ' ')}
          </span>
          <div className="flex items-center gap-1 text-[11px] font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full">
            <Clock size={12} />
            <span>{expiryLabel}</span>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-black text-slate-800 capitalize">{rawItem.food_type || rawItem.title}</h3>
          <p className="text-xs font-semibold text-slate-500">{rawItem.restaurant_name || 'Restaurant'} - Qty: {rawItem.quantity}</p>
          {rawItem.prepared_time && (
            <p className="text-[11px] font-bold text-slate-400 mt-1">Prepared: {rawItem.prepared_time}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-bold text-slate-600 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 truncate">
              <MapPin size={14} className="text-emerald-600 shrink-0" />
              <span className="truncate">{rawItem.pickup_address || rawItem.location || 'Pickup location'}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowMiniMap(!showMiniMap)}
              className="text-[11px] text-emerald-600 underline font-extrabold shrink-0 cursor-pointer"
            >
              {showMiniMap ? 'Hide Map' : 'Show Map'}
            </button>
          </div>

          {showMiniMap && (
            <div className="h-36 w-full rounded-xl overflow-hidden border relative mt-2">
              <MapContainer center={restoCoords} zoom={13} style={{ height: '100%', width: '100%' }} zoomControl={false} dragging={false}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker position={restoCoords}><Popup>Restaurant Location</Popup></Marker>
                {ngoCoords && <Marker position={ngoCoords}><Popup>NGO Location</Popup></Marker>}
                {ngoCoords && <Polyline positions={[restoCoords, ngoCoords]} color="#059669" weight={3} />}
              </MapContainer>
            </div>
          )}
        </div>

        {ngoCoords && (
          <div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-100 p-2 rounded-xl font-semibold">
            NGO GPS: {ngoCoords[0].toFixed(4)}, {ngoCoords[1].toFixed(4)}
          </div>
        )}

        {currentStatus === 'rejected' && (
          <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl font-medium space-y-1">
            <div className="font-bold flex items-center gap-1"><XCircle size={14} /> Claim Rejected by Restaurant</div>
            <div><strong className="font-semibold">Reason:</strong> {rawItem.rejection_reason || 'No specific reason provided.'}</div>
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-slate-100 space-y-2">
        {currentStatus === 'available' && (
          <button
            type="button"
            onClick={onClaim}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
          >
            Claim Donation
          </button>
        )}

        {(currentStatus === 'claim_requested' || currentStatus === 'claimed') && (
          <div className="space-y-2">
            <div className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-xl font-bold flex flex-col gap-1">
              <div className="flex items-center gap-1.5"><ShieldAlert size={14} /> NGO Claim Requested</div>
              {pickupOtp && <span className="font-mono text-slate-700">Pickup OTP: {pickupOtp}</span>}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onAccept}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
              >
                Approve Claim
              </button>
              <button
                type="button"
                onClick={() => {
                  const reason = window.prompt('Enter reason for rejection:');
                  if (reason !== null && reason.trim() !== '') {
                    onReject(rawItem.id, reason.trim());
                  }
                }}
                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <XCircle size={14} /> Reject
              </button>
            </div>
          </div>
        )}

        {currentStatus === 'pickup_pending' && (
          <button
            type="button"
            onClick={onVerifyClick}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle size={14} /> Verify Handover OTP
          </button>
        )}

        {currentStatus === 'completed' && (
          <div className="w-full py-2.5 bg-slate-100 text-slate-600 text-xs font-bold rounded-xl text-center">
            Handover Completed
          </div>
        )}

        {currentStatus === 'rejected' && (
          <div className="w-full py-2.5 bg-rose-50 text-rose-600 text-xs font-bold rounded-xl text-center">
            Claim Closed / Rejected
          </div>
        )}
      </div>
    </div>
  );
}
