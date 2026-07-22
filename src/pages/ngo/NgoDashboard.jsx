import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  Key,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle
} from 'lucide-react';
import { supabase } from '../../config/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import LiveMapTracker from '../../components/routes/LiveMapTracker';
import { calculateDistance, getCurrentPositionAsync } from '../../utils/locationUtils';

const normalizeStatus = (status) =>
  String(status || 'available').trim().toLowerCase().replace(/\s+/g, '_');

const asNumber = (...values) => {
  for (const value of values) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
};

const getRestaurantCoords = (item) => ({
  lat: asNumber(item.latitude, item.lat),
  lng: asNumber(item.longitude, item.lng),
});

const getNgoCoords = (item) => ({
  lat: asNumber(item.ngo_latitude, item.ngo_lat),
  lng: asNumber(item.ngo_longitude, item.ngo_lng),
});

const generatePickupOtp = () => String(Math.floor(1000 + Math.random() * 9000));

const DONATION_SELECT =
  'id,title,food_type,restaurant_name,quantity,pickup_address,location,expires_at,expires_in,food_category,prepared_time,image,image_url,food_image_data,user_id,status,lat,lng,latitude,longitude,created_at,claimed_by,claimed_at,ngo_lat,ngo_lng,ngo_latitude,ngo_longitude,ngo_id,ngo_name,ngo_email,ngo_phone,rejection_reason,otp_code,pickup_otp,condition_status,completed_at';

function FoodImage({ item }) {
  const imageSrc = item.image || item.image_url || item.food_image_data;
  if (!imageSrc) return null;

  return (
    <div className="relative h-48 w-full bg-slate-100">
      <img src={imageSrc} alt={item.food_type || item.title || 'Food batch'} className="w-full h-full object-cover" />
      <span className="absolute top-3 left-3 px-2.5 py-1 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold rounded-full uppercase">
        {item.food_category || 'Veg'}
      </span>
    </div>
  );
}

function ExpiryBadge({ item }) {
  const [label, setLabel] = useState(item.expires_in || 'Active');
  const displayLabel = item.expires_at ? label : item.expires_in || 'Active';

  useEffect(() => {
    if (!item.expires_at) {
      return undefined;
    }

    const update = () => {
      const diff = new Date(item.expires_at).getTime() - Date.now();
      if (diff <= 0) {
        setLabel('Expired');
        return;
      }
      const hours = Math.floor(diff / 3600000);
      const minutes = Math.floor((diff % 3600000) / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setLabel(`${hours}h ${minutes}m ${seconds}s left`);
    };

    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [item.expires_at, item.expires_in]);

  return (
    <span className="text-xs font-bold text-slate-700 flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-full">
      <Clock size={12} /> {displayLabel}
    </span>
  );
}

export default function NgoDashboard() {
  const { user, userProfile } = useAuth();
  const [availableDonations, setAvailableDonations] = useState([]);
  const [claimedDonations, setClaimedDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [ngoCoords, setNgoCoords] = useState(null);
  const [selectedMapDonationId, setSelectedMapDonationId] = useState(null);
  const [activeRouteDonation, setActiveRouteDonation] = useState(null);
  const [otpMap, setOtpMap] = useState({});

  useEffect(() => {
    getCurrentPositionAsync()
      .then(pos => setNgoCoords(pos))
      .catch(err => console.log('Could not auto-fetch NGO GPS:', err));
  }, []);

  const getNgoIdentifiers = useCallback(() => new Set([
    user?.id,
    userProfile?.id,
    userProfile?.email,
    userProfile?.orgName,
  ].filter(Boolean)), [user, userProfile]);

  const isClaimedByCurrentNgo = useCallback((item) => {
    const identifiers = getNgoIdentifiers();
    return (
      identifiers.has(item.claimed_by) ||
      identifiers.has(item.ngo_id) ||
      identifiers.has(item.ngo_email) ||
      identifiers.has(item.ngo_name)
    );
  }, [getNgoIdentifiers]);

  const applyDonationLists = useCallback((rows) => {
    setAvailableDonations(rows.filter(item => normalizeStatus(item.status) === 'available'));
    setClaimedDonations(rows.filter(isClaimedByCurrentNgo));
  }, [isClaimedByCurrentNgo]);

  const fetchDonations = useCallback(async (showLoader = false) => {
    try {
      if (!user) return;
      setErrorMsg('');
      if (showLoader) setLoading(true);

      let { data, error } = await supabase
        .from('donations')
        .select(DONATION_SELECT)
        .order('created_at', { ascending: false })
        .limit(150);

      if (error && /column|schema cache|could not find/i.test(error.message || '')) {
        ({ data, error } = await supabase
          .from('donations')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(150));
      }

      if (error) throw error;

      applyDonationLists(data || []);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to fetch food listings.');
    } finally {
      setLoading(false);
    }
  }, [applyDonationLists, user]);

  useEffect(() => {
    fetchDonations(false);
  }, [fetchDonations]);

  useEffect(() => {
    const subscription = supabase
      .channel('ngo_donations_channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'donations' }, (payload) => {
        const changedDonation = payload.new;
        const oldDonation = payload.old;

        if (payload.eventType === 'DELETE') {
          setAvailableDonations((current) => current.filter(item => item.id !== oldDonation.id));
          setClaimedDonations((current) => current.filter(item => item.id !== oldDonation.id));
          return;
        }

        if (!changedDonation?.id) return;

        setAvailableDonations((current) => {
          const withoutChanged = current.filter(item => item.id !== changedDonation.id);
          if (normalizeStatus(changedDonation.status) !== 'available') return withoutChanged;
          return [changedDonation, ...withoutChanged].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        });

        setClaimedDonations((current) => {
          const withoutChanged = current.filter(item => item.id !== changedDonation.id);
          if (!isClaimedByCurrentNgo(changedDonation)) return withoutChanged;
          return [changedDonation, ...withoutChanged].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [isClaimedByCurrentNgo]);

  useEffect(() => {
    if (!ngoCoords) return undefined;

    const activeApproved = claimedDonations.find(item => {
      const status = normalizeStatus(item.status);
      return status === 'pickup_pending' || status === 'approved';
    });
    if (!activeApproved || !navigator.geolocation) return undefined;

    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        await supabase
          .from('donations')
          .update({ ngo_latitude: lat, ngo_longitude: lng, ngo_lat: lat, ngo_lng: lng })
          .eq('id', activeApproved.id);
      },
      (err) => console.error('NGO live watch error:', err),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [ngoCoords, claimedDonations]);

  const handleClaimDonation = async (donation) => {
    setActionLoadingId(donation.id);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const currentLat = ngoCoords?.latitude || ngoCoords?.lat || 13.4674;
      const currentLng = ngoCoords?.longitude || ngoCoords?.lng || 75.9218;
      const pickupOtp = donation.otp_code || donation.pickup_otp || generatePickupOtp();
      const claimPayload = {
        status: 'claim_requested',
        ngo_id: userProfile?.id || user.id,
        ngo_name: userProfile?.orgName || 'Partner NGO',
        ngo_phone: userProfile?.phone || '',
        claimed_by: user.id,
        claimed_at: new Date().toISOString(),
        ngo_latitude: currentLat,
        ngo_longitude: currentLng,
        ngo_lat: currentLat,
        ngo_lng: currentLng,
        otp_code: pickupOtp,
        pickup_otp: pickupOtp
      };

      let { error } = await supabase.from('donations').update(claimPayload).eq('id', donation.id);

      if (error && /otp_code|pickup_otp/i.test(error.message || '')) {
        const fallbackPayload = { ...claimPayload };
        delete fallbackPayload.otp_code;
        delete fallbackPayload.pickup_otp;
        ({ error } = await supabase.from('donations').update(fallbackPayload).eq('id', donation.id));
      }

      if (error) throw error;

      const claimedDonation = { ...donation, ...claimPayload };
      setOtpMap(prev => ({ ...prev, [donation.id]: pickupOtp }));
      setAvailableDonations((current) => current.filter(item => item.id !== donation.id));
      setClaimedDonations((current) => [claimedDonation, ...current.filter(item => item.id !== donation.id)]);
      setSuccessMsg(`Claim requested for ${donation.restaurant_name || 'restaurant'}. Share this Pickup OTP (${pickupOtp}) with the restaurant upon arrival to complete verification.`);
      fetchDonations(false);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to claim donation.');
    } finally {
      setActionLoadingId('');
    }
  };

  const renderDonationDetails = (item) => {
    const restaurantCoords = getRestaurantCoords(item);
    const distanceKm = restaurantCoords.lat && restaurantCoords.lng && ngoCoords
      ? calculateDistance(ngoCoords.latitude || ngoCoords.lat, ngoCoords.longitude || ngoCoords.lng, restaurantCoords.lat, restaurantCoords.lng)
      : null;

    return (
      <div className="space-y-3">
        <div className="flex justify-between items-center gap-2">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Qty: {item.quantity}</span>
          <ExpiryBadge item={item} />
        </div>

        <h3 className="text-lg font-black text-slate-900 capitalize">{item.food_type || item.title || 'Food batch'}</h3>
        <p className="text-xs font-bold text-emerald-700">{item.restaurant_name || 'Restaurant'}</p>
        {item.prepared_time && <p className="text-[11px] font-bold text-slate-400">Prepared: {item.prepared_time}</p>}

        <div className="space-y-1">
          <p className="text-xs text-slate-500 flex items-center gap-1">
            <MapPin size={12} className="text-slate-400 shrink-0" /> {item.pickup_address || item.location || 'Pickup location'}
          </p>
          {distanceKm && (
            <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md mt-1">
              <Navigation size={11} /> {distanceKm} km away from your location
            </div>
          )}
        </div>

        {restaurantCoords.lat && restaurantCoords.lng && (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setSelectedMapDonationId(selectedMapDonationId === item.id ? null : item.id)}
              className="text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all w-full justify-center cursor-pointer"
            >
              <MapPin size={14} className="text-emerald-600" />
              {selectedMapDonationId === item.id ? 'Hide Map Preview' : 'View Location on Map'}
            </button>

            {selectedMapDonationId === item.id && (
              <div className="mt-3 h-48 w-full rounded-2xl overflow-hidden border border-slate-200 relative z-0">
                <LiveMapTracker
                  restaurantLat={restaurantCoords.lat}
                  restaurantLng={restaurantCoords.lng}
                  restaurantName={item.restaurant_name || 'Restaurant'}
                  ngoLat={ngoCoords?.latitude || ngoCoords?.lat}
                  ngoLng={ngoCoords?.longitude || ngoCoords?.lng}
                  ngoName={userProfile?.orgName || 'NGO Unit'}
                />
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 pt-24">
      <div className="bg-gradient-to-r from-emerald-900 to-slate-900 rounded-3xl p-8 text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 border border-emerald-500/35 rounded-full text-emerald-300 text-xs font-bold uppercase tracking-wider">
            <Building2 size={14} /> NGO Portal & Relief Network
          </div>
          <h1 className="text-3xl font-black tracking-tight">Welcome, {userProfile?.orgName || 'NGO Partner'}</h1>
          <p className="text-slate-300 text-sm max-w-xl">
            Browse surplus food, claim pickups, view OTPs, and track restaurant locations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchDonations(true)}
          className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh Feed
        </button>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-sm font-semibold flex items-center gap-2 shadow-sm">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-sm font-semibold flex items-center gap-2 shadow-sm">
          <AlertTriangle size={18} className="text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Award className="text-emerald-600" size={22} />
          <span>My Claimed Pickups & Secure Statuses</span>
        </h2>

        {claimedDonations.length === 0 ? (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center text-slate-500 text-sm">
            You have not claimed any surplus food batches yet.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {claimedDonations.map((item) => {
              const status = normalizeStatus(item.status);
              const isApproved = status === 'approved' || status === 'pickup_pending';
              const isCompleted = status === 'completed';
              const isRejected = status === 'rejected';
              const isClaimRequested = status === 'claim_requested' || status === 'claimed';
              const restaurantCoords = getRestaurantCoords(item);
              const secureOtp = otpMap[item.id] || item.otp_code || item.pickup_otp;

              return (
                <div key={item.id} className="bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden flex flex-col justify-between">
                  <FoodImage item={item} />
                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center gap-2">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-black uppercase ${
                          isCompleted ? 'bg-slate-100 text-slate-700' :
                          isApproved ? 'bg-indigo-50 text-indigo-700' :
                          isRejected ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {String(item.status || 'claim_requested').replaceAll('_', ' ')}
                        </span>
                        <ExpiryBadge item={item} />
                      </div>

                      <h3 className="text-lg font-black text-slate-900 capitalize">{item.food_type || item.title}</h3>
                      <p className="text-xs font-bold text-slate-600">{item.restaurant_name || 'Restaurant'} - Qty: {item.quantity}</p>
                      {item.prepared_time && <p className="text-[11px] font-bold text-slate-400">Prepared: {item.prepared_time}</p>}
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin size={12} className="text-slate-400 shrink-0" /> {item.pickup_address || item.location}
                      </p>

                      {isRejected && (
                        <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl font-medium space-y-1">
                          <div className="font-bold flex items-center gap-1"><XCircle size={14} /> Claim Rejected by Restaurant</div>
                          <div><strong className="font-semibold">Reason:</strong> {item.rejection_reason || 'No specific reason provided.'}</div>
                        </div>
                      )}

                      {isClaimRequested && (
                        <div className="p-3 bg-amber-50 border border-amber-100 text-amber-700 text-xs rounded-xl font-medium space-y-1.5">
                          <div className="flex items-center gap-1.5 font-bold">
                            <ShieldCheck size={14} className="shrink-0" /> GPS claim sent. Waiting for restaurant approval.
                          </div>
                          <p className="text-[11px] text-amber-800/90 leading-relaxed">
                            Once approved, provide the Pickup OTP below to the restaurant upon arrival so they can verify and complete the handover.
                          </p>
                        </div>
                      )}

                      {secureOtp && (isClaimRequested || isApproved) && (
                        <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Key size={16} className="text-indigo-600" />
                              <span className="text-xs font-bold text-indigo-900">Pickup OTP:</span>
                            </div>
                            <span className="font-mono text-base font-black text-indigo-700 bg-white px-3 py-1 rounded-lg border border-indigo-200">
                              {secureOtp}
                            </span>
                          </div>
                          <p className="text-[11px] text-indigo-800/90">
                            Give this code to the restaurant representative during pickup verification.
                          </p>
                        </div>
                      )}

                      {isApproved && restaurantCoords.lat && restaurantCoords.lng && (
                        <button
                          type="button"
                          onClick={() => setActiveRouteDonation(activeRouteDonation?.id === item.id ? null : item)}
                          className="w-full py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Navigation size={14} className="text-emerald-600" />
                          {activeRouteDonation?.id === item.id ? 'Hide Live Map Route' : 'Open Live Map Route'}
                        </button>
                      )}

                      {isCompleted && (
                        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center text-xs font-bold text-emerald-800 flex items-center justify-center gap-1.5">
                          <CheckCircle2 size={16} className="text-emerald-600" /> Handover Successfully Completed
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {activeRouteDonation && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 space-y-4 shadow-2xl relative">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="space-y-0.5">
                <span className="text-[11px] font-black uppercase text-emerald-700 tracking-wider">Live Transit Tracking</span>
                <h3 className="text-lg font-black text-slate-900">Route to {activeRouteDonation.restaurant_name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveRouteDonation(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-all cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="h-[450px] w-full rounded-2xl overflow-hidden border border-slate-200 relative z-0">
              <LiveMapTracker
                restaurantLat={getRestaurantCoords(activeRouteDonation).lat}
                restaurantLng={getRestaurantCoords(activeRouteDonation).lng}
                restaurantName={activeRouteDonation.restaurant_name}
                ngoLat={ngoCoords?.latitude || ngoCoords?.lat || getNgoCoords(activeRouteDonation).lat}
                ngoLng={ngoCoords?.longitude || ngoCoords?.lng || getNgoCoords(activeRouteDonation).lng}
                ngoName={userProfile?.orgName || 'NGO Unit'}
              />
            </div>

            <div className="flex justify-between items-center pt-2 gap-4">
              <p className="text-xs text-slate-500">Your live GPS coordinates are shared while this pickup is active.</p>
              <button
                type="button"
                onClick={() => setActiveRouteDonation(null)}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow cursor-pointer"
              >
                Close Map
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4 pt-6 border-t border-slate-200">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <Building2 className="text-emerald-700" size={22} />
          <span>Available Surplus Food Feed</span>
        </h2>

        {loading ? (
          <div className="text-center py-12 text-slate-400 text-sm">Loading available food batches...</div>
        ) : availableDonations.length === 0 ? (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center text-slate-500 text-sm">
            No surplus food currently listed. Ask a restaurant account to post a food batch, then press Refresh Feed.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {availableDonations.map((item) => (
              <div key={item.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col justify-between">
                <FoodImage item={item} />
                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  {renderDonationDetails(item)}
                  <button
                    type="button"
                    onClick={() => handleClaimDonation(item)}
                    disabled={actionLoadingId === item.id}
                    className="w-full mt-4 py-3 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center justify-center gap-2 cursor-pointer bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <ShieldCheck size={16} /> {actionLoadingId === item.id ? 'Claiming...' : 'Claim Food Donation'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
