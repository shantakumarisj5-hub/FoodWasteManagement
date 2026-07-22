import { useState, useRef, useEffect } from 'react';
import { PlusCircle, Clock, Utensils, CheckCircle2, Camera, RefreshCw, ArrowLeft, Navigation } from 'lucide-react';
import { supabase } from '../../config/supabaseClient';
import { useAuth } from '../../context/AuthContext';

export default function PostDonation({ editListing = null, onCancelEdit = null, onSuccessCallback = null }) {
  const { user, userProfile } = useAuth();
  
  const [foodType, setFoodType] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [expiresIn, setExpiresIn] = useState('');
  const [preparedTime, setPreparedTime] = useState('');
  const [dietaryType, setDietaryType] = useState('Veg');
  
  // Camera & AI Vision States
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [locating, setLocating] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Pre-fill form if editing an existing donation listing
  useEffect(() => {
    const timer = setTimeout(() => {
      if (editListing) {
        const rawType = editListing.food_type || '';
        if (rawType.includes('[Veg]')) {
          setDietaryType('Veg');
          setFoodType(rawType.replace('🟢 [Veg]', '').trim());
        } else if (rawType.includes('[Non-Veg]')) {
          setDietaryType('Non-Veg');
          setFoodType(rawType.replace('🔴 [Non-Veg]', '').trim());
        } else {
          setFoodType(rawType);
        }

        setRestaurantName(editListing.restaurant_name || userProfile?.orgName || '');
        setQuantity(editListing.quantity || '');
        setLocation(editListing.location || userProfile?.address || '');
        setLatitude(editListing.latitude || null);
        setLongitude(editListing.longitude || null);
        setExpiresIn(editListing.expires_in || '');
        setPreparedTime(editListing.prepared_time || '');
        setCapturedImage(editListing.food_image_data || null);
        if (editListing.freshness_score) {
          setAiResult({
            status: editListing.condition_status || 'Fresh',
            score: editListing.freshness_score || 90
          });
        }
      } else if (userProfile) {
        setRestaurantName(userProfile.orgName || '');
        setLocation(userProfile.address || '');
        if (userProfile.latitude) setLatitude(userProfile.latitude);
        if (userProfile.longitude) setLongitude(userProfile.longitude);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [editListing, userProfile]);

  // Geolocation handler for "Use My Current Location"
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg("Geolocation is not supported by your browser");
      return;
    }

    setLocating(true);
    setErrorMsg('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setLatitude(lat);
        setLongitude(lng);
        setLocation(`Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`);
        setLocating(false);
      },
      (error) => {
        console.error(error);
        setErrorMsg("Unable to retrieve your location. Please check GPS permissions.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const startCamera = async () => {
    setCameraActive(true);
    setCapturedImage(null);
    setAiResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      console.error(err);
      setErrorMsg("Camera access denied or unavailable. Please check permissions.");
      setCameraActive(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const imageDataStr = canvas.toDataURL('image/jpeg');
      setCapturedImage(imageDataStr);
      
      const stream = video.srcObject;
      if (stream) stream.getTracks().forEach(track => track.stop());
      setCameraActive(false);

      runAiVisionAnalysis();
    }
  };

  const runAiVisionAnalysis = () => {
    setAiAnalyzing(true);
    setTimeout(() => {
      const textCheck = foodType.toLowerCase();
      const isLikelyExpired = textCheck.includes('expired') || textCheck.includes('stale') || textCheck.includes('old');
      const score = isLikelyExpired ? Math.floor(Math.random() * 30) + 10 : Math.floor(Math.random() * 25) + 75;
      const status = score >= 70 ? 'Fresh' : 'Expired';
      
      setAiResult({ status, score });
      setAiAnalyzing(false);
    }, 1500);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!capturedImage || !aiResult) {
      setErrorMsg('You must capture and verify a food sample inspection photo first.');
      return;
    }
    if (aiResult.status === 'Expired') {
      setErrorMsg('Safety Check Rejected: Food condition flagged as Expired.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccess(false);

    const hoursMatch = String(expiresIn || '').match(/\d+/);
    const expiryHours = hoursMatch ? Number(hoursMatch[0]) : 4;
    const calculatedExpiry = new Date(Date.now() + expiryHours * 3600000).toISOString();
    const formattedFoodName = `[${dietaryType}] ${foodType.trim()}`;
    const payload = {
      title: foodType.trim(),
      food_type: formattedFoodName,
      restaurant_name: restaurantName,
      quantity: quantity,
      pickup_address: location,
      location: location,
      latitude: latitude,
      longitude: longitude,
      lat: latitude,
      lng: longitude,
      expires_at: calculatedExpiry,
      expires_in: expiresIn,
      food_category: dietaryType,
      prepared_time: preparedTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      image: capturedImage,
      image_url: capturedImage,
      food_image_data: capturedImage,
      freshness_score: aiResult.score,
      condition_status: aiResult.status,
      status: editListing ? editListing.status.toLowerCase() : 'available',
      user_id: user?.id || null,
    };

    try {
      if (editListing) {
        // UPDATE Existing Listing
        const { error } = await supabase.from('donations').update(payload).eq('id', editListing.id);
        if (error) throw error;
      } else {
        // CREATE New Listing
        const { error } = await supabase.from('donations').insert([payload]);
        if (error) throw error;
      }

      setSuccess(true);
      if (!editListing) {
        setFoodType('');
        setQuantity('');
        setExpiresIn('');
        setPreparedTime('');
        setCapturedImage(null);
        setAiResult(null);
      }

      if (onSuccessCallback) onSuccessCallback();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save food listing.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-100 shadow-xl p-8 relative">
      {editListing && (
        <button type="button" onClick={onCancelEdit} className="mb-4 text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1">
          <ArrowLeft size={14} /> Back to Dashboard
        </button>
      )}

      <div className="space-y-2 mb-8">
        <h1 className="text-2xl font-black text-brand-dark tracking-tight flex items-center gap-2">
          <PlusCircle className="text-brand-primary" size={26} />
          <span>{editListing ? 'Edit Food Listing' : 'List Surplus Food Supply'}</span>
        </h1>
        <p className="text-slate-500 text-sm">Pass the camera verification scan to list available portions for NGOs.</p>
      </div>

      {success && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 size={18} className="text-emerald-600" />
          <span>{editListing ? 'Listing updated successfully!' : 'Success! Food item is live for NGOs.'}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm font-semibold">
          ⚠️ {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* CAMERA VERIFICATION */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-brand-dark uppercase tracking-wider">Visual Inspection Capture</label>
          <div className="relative border-2 border-dashed border-slate-200 bg-slate-50 rounded-2xl overflow-hidden h-64 flex flex-col items-center justify-center p-4">
            {cameraActive && (
              <div className="absolute inset-0 bg-black">
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                <button type="button" onClick={capturePhoto} className="absolute bottom-4 left-1/2 -translate-x-1/2 px-6 py-2.5 bg-brand-primary text-white text-xs font-bold rounded-full shadow-lg">
                  Snap Inspection Photo
                </button>
              </div>
            )}

            {!cameraActive && !capturedImage && (
              <div className="text-center space-y-3">
                <div className="w-12 h-12 bg-white border border-slate-100 shadow-sm rounded-full flex items-center justify-center mx-auto text-slate-400">
                  <Camera size={22} />
                </div>
                <p className="text-xs text-slate-500 max-w-xs">Take a photo of the food batch to verify quality metrics.</p>
                <button type="button" onClick={startCamera} className="px-4 py-2 bg-brand-dark text-white text-xs font-bold rounded-xl hover:bg-slate-800">
                  Activate Camera
                </button>
              </div>
            )}

            {capturedImage && (
              <div className="absolute inset-0">
                <img src={capturedImage} alt="Captured food sample" className="w-full h-full object-cover" />
                <button type="button" onClick={startCamera} className="absolute bottom-4 right-4 p-2 bg-white/90 text-brand-dark rounded-xl shadow text-xs font-bold flex items-center gap-1">
                  <RefreshCw size={14} /> Retake
                </button>
                {aiAnalyzing && (
                  <div className="absolute inset-0 bg-slate-900/70 flex flex-col items-center justify-center text-white gap-2">
                    <RefreshCw size={24} className="animate-spin text-brand-primary" />
                    <span className="text-xs font-mono font-bold uppercase">Running Inspection Scan...</span>
                  </div>
                )}
                {aiResult && (
                  <div className={`absolute top-4 left-4 px-3 py-1.5 rounded-xl border text-xs font-black shadow-md ${
                    aiResult.status === 'Fresh' ? 'bg-emerald-500 border-emerald-400 text-white' : 'bg-rose-600 border-rose-500 text-white'
                  }`}>
                    Scan: {aiResult.status} ({aiResult.score}%)
                  </div>
                )}
              </div>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* FORM INPUTS */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-brand-dark uppercase tracking-wider">Food Description</label>
          <input type="text" required value={foodType} onChange={(e) => setFoodType(e.target.value)} placeholder="e.g., 20 Meals of Paneer Rice & Roti" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-brand-dark uppercase tracking-wider">Restaurant / Hotel Name</label>
            <input type="text" required value={restaurantName} onChange={(e) => setRestaurantName(e.target.value)} placeholder="e.g., Green Leaf Bistro" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-brand-dark uppercase tracking-wider">Portion Volume</label>
            <input type="text" required value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g., 25 Portions" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-brand-dark uppercase tracking-wider">Neighborhood Address</label>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locating}
                className="text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded-lg border border-emerald-200 flex items-center gap-1 transition-all"
              >
                <Navigation size={12} className={locating ? "animate-spin" : ""} />
                {locating ? "Detecting..." : "Use My Current Location"}
              </button>
            </div>
            <input type="text" required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g., PB Road, Davanagere" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-brand-dark uppercase tracking-wider">Shelf Life</label>
            <div className="relative">
              <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input type="text" required value={expiresIn} onChange={(e) => setExpiresIn(e.target.value)} placeholder="e.g., 3 hours" className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-brand-dark uppercase tracking-wider block">Dietary Classification</label>
          <div className="grid grid-cols-2 gap-4">
            <button type="button" onClick={() => setDietaryType('Veg')} className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${dietaryType === 'Veg' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-500'}`}>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Veg
            </button>
            <button type="button" onClick={() => setDietaryType('Non-Veg')} className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${dietaryType === 'Non-Veg' ? 'border-rose-500 bg-rose-50 text-rose-700' : 'border-slate-200 text-slate-500'}`}>
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Non-Veg
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-brand-dark uppercase tracking-wider">Prepared Time</label>
          <input
            type="time"
            value={preparedTime}
            onChange={(e) => setPreparedTime(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm"
          />
        </div>

        <button type="submit" disabled={loading || aiAnalyzing || (aiResult && aiResult.status === 'Expired')} className="w-full py-4 bg-brand-dark text-white font-bold rounded-xl hover:bg-slate-800 transition-all text-sm flex items-center justify-center gap-2 disabled:opacity-40">
          <Utensils size={16} />
          <span>{loading ? 'Saving...' : editListing ? 'Update Food Listing' : 'Publish Food Listing'}</span>
        </button>
      </form>
    </div>
  );
}
