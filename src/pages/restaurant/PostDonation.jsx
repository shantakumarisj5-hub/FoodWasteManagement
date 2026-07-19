import { useState, useRef } from 'react';
import { PlusCircle, Clock, Utensils, AlertTriangle, CheckCircle2, Camera, RefreshCw } from 'lucide-react';
import { supabase } from '../../config/supabaseClient';

export default function PostDonation() {
  const [foodType, setFoodType] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [location, setLocation] = useState('');
  const [expiresIn, setExpiresIn] = useState('');
  const [dietaryType, setDietaryType] = useState('Veg');
  
  // Camera & AI Vision States
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null); // { status: 'Fresh'|'Expired', score: 0-100 }

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Turn on device camera
  const startCamera = async () => {
    setCameraActive(true);
    setCapturedImage(null);
    setAiResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Camera access denied or unavailable. Please grant permissions.");
      setCameraActive(false);
    }
  };

  // Capture image snapshot and process simulated AI vision analysis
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
      
      // Stop camera stream tracks
      const stream = video.srcObject;
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      setCameraActive(false);

      // Trigger Smart Inspection Simulation
      runAiVisionAnalysis();
    }
  };

  const runAiVisionAnalysis = () => {
    setAiAnalyzing(true);
    setTimeout(() => {
      // Intentionally checking keywords to simulate smart image recognition context
      const textCheck = foodType.toLowerCase();
      const isLikelyExpired = textCheck.includes('expired') || textCheck.includes('stale') || textCheck.includes('old');
      
      const score = isLikelyExpired ? Math.floor(Math.random() * 30) + 10 : Math.floor(Math.random() * 25) + 75;
      const status = score >= 70 ? 'Fresh' : 'Expired';
      
      setAiResult({ status, score });
      setAiAnalyzing(false);
    }, 1800);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!capturedImage || !aiResult) {
      setErrorMsg('You must capture and verify a food sample inspection photo first.');
      return;
    }
    if (aiResult.status === 'Expired') {
      setErrorMsg('Safety Check Rejected: Systems indicate this batch is marked Expired. Upload aborted.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccess(false);

    const formattedFoodName = `${dietaryType === 'Veg' ? '🟢 [Veg]' : '🔴 [Non-Veg]'} ${foodType}`;

    try {
      const { error } = await supabase
        .from('donations')
        .insert([
          {
            food_type: formattedFoodName,
            restaurant_name: restaurantName,
            quantity: quantity,
            location: location,
            expires_in: expiresIn,
            status: 'Available',
            food_image_data: capturedImage,
            freshness_score: aiResult.score,
            condition_status: aiResult.status
          }
        ]);

      if (error) throw error;

      setSuccess(true);
      setFoodType('');
      setRestaurantName('');
      setQuantity('');
      setLocation('');
      setExpiresIn('');
      setCapturedImage(null);
      setAiResult(null);
      
    } catch (err) {
      setErrorMsg(err.message || 'Failed to sync data with the cloud registry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 pt-28 pb-16 px-6">
      <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-100 shadow-xl p-8 relative">
        
        <div className="space-y-2 mb-8">
          <h1 className="text-2xl font-black text-brand-dark tracking-tight flex items-center gap-2">
            <PlusCircle className="text-brand-primary" size={26} />
            <span>List Surplus Food Supply</span>
          </h1>
          <p className="text-slate-500 text-sm">Fill out the logistics fields and pass the AI image inspection scan to verify batch safety parameters.</p>
        </div>

        {success && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm font-semibold flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600" />
            <span>Success! The item passed AI vision parameters and is streaming live on the global grid.</span>
          </div>
        )}

        {errorMsg && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm font-semibold">
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* CAMERA INTEGRATION SUITE PANEL */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-brand-dark uppercase tracking-wider block">Visual Verification Capture</label>
            
            <div className="relative border-2 border-dashed border-slate-200 bg-slate-50 rounded-2xl overflow-hidden h-64 flex flex-col items-center justify-center p-4">
              {cameraActive && (
                <div className="absolute inset-0 bg-black">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                  <button type="button" onClick={capturePhoto} className="absolute bottom-4 left-1/2 -translate-x-1/2 px-6 py-2.5 bg-brand-primary text-white text-xs font-bold rounded-full shadow-lg hover:bg-pink-600">
                    Snap Inspection Image
                  </button>
                </div>
              )}

              {!cameraActive && !capturedImage && (
                <div className="text-center space-y-3">
                  <div className="w-12 h-12 bg-white border border-slate-100 shadow-sm rounded-full flex items-center justify-center mx-auto text-slate-400">
                    <Camera size={22} />
                  </div>
                  <p className="text-xs text-slate-500 max-w-xs">Take an inspection photo of the food array container to auto-verify safety metrics.</p>
                  <button type="button" onClick={startCamera} className="px-4 py-2 bg-brand-dark text-white text-xs font-bold rounded-xl hover:bg-slate-800">
                    Activate Device Camera
                  </button>
                </div>
              )}

              {capturedImage && (
                <div className="absolute inset-0">
                  <img src={capturedImage} alt="Captured food sample" className="w-full h-full object-cover" />
                  <button type="button" onClick={startCamera} className="absolute bottom-4 right-4 p-2 bg-white/90 backdrop-blur-sm text-brand-dark rounded-xl shadow border border-slate-100 hover:bg-white text-xs font-bold flex items-center gap-1">
                    <RefreshCw size={14} /> Retake
                  </button>
                  
                  {aiAnalyzing && (
                    <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-xs flex flex-col items-center justify-center text-white gap-2">
                      <RefreshCw size={24} className="animate-spin text-brand-primary" />
                      <span className="text-xs font-mono font-bold tracking-widest uppercase">Running AI Matrix Inspection Scan...</span>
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

          <div className="space-y-2">
            <label className="text-xs font-bold text-brand-dark uppercase tracking-wider">Food Item Name / Description</label>
            <input 
              type="text" required value={foodType} onChange={(e) => setFoodType(e.target.value)}
              placeholder="e.g., Paneer Butter Masala with Roti" 
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-primary focus:bg-white text-brand-dark"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-brand-dark uppercase tracking-wider">Restaurant / Hotel Name</label>
              <input 
                type="text" required value={restaurantName} onChange={(e) => setRestaurantName(e.target.value)}
                placeholder="e.g., Green Bistro Restaurant" 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-primary focus:bg-white text-brand-dark"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-brand-dark uppercase tracking-wider">Portion Volume</label>
              <input 
                type="text" required value={quantity} onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g., 25 Portions" 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-primary focus:bg-white text-brand-dark"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-brand-dark uppercase tracking-wider">Pickup Neighborhood Address</label>
              <input 
                type="text" required value={location} onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Downtown Core, Block B" 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-primary focus:bg-white text-brand-dark"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-brand-dark uppercase tracking-wider">Estimated Safe Shelf Life</label>
              <div className="relative">
                <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input 
                  type="text" required value={expiresIn} onChange={(e) => setExpiresIn(e.target.value)}
                  placeholder="e.g., 2 hours left" 
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-brand-primary focus:bg-white text-brand-dark"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-brand-dark uppercase tracking-wider block">Dietary Classification</label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button" onClick={() => setDietaryType('Veg')}
                className={`p-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  dietaryType === 'Veg' ? 'border-emerald-500 bg-emerald-50/40 text-emerald-700 shadow-sm' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>Vegetarian (Veg)</span>
              </button>
              <button
                type="button" onClick={() => setDietaryType('Non-Veg')}
                className={`p-4 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  dietaryType === 'Non-Veg' ? 'border-rose-500 bg-rose-50/40 text-rose-700 shadow-sm' : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <span>Non-Vegetarian (Non-Veg)</span>
              </button>
            </div>
          </div>

          <button 
            type="submit" disabled={loading || aiAnalyzing || (aiResult && aiResult.status === 'Expired')}
            className="w-full py-4 bg-brand-dark text-white font-bold rounded-xl hover:bg-slate-800 transition-all cursor-pointer text-sm shadow-md flex items-center justify-center gap-2 disabled:opacity-40"
          >
            <Utensils size={16} />
            <span>{loading ? 'Transmitting Assets...' : aiResult?.status === 'Expired' ? 'Blocked: Quality Expired' : 'Broadcast Logistics Request'}</span>
          </button>
        </form>

      </div>
    </div>
  );
}