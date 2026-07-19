import { useState } from 'react';
import { X, Plus, AlertCircle, Loader2 } from 'lucide-react';
import { supabase } from '../../config/supabaseClient';

export default function AddDonation({ isOpen, onClose, onRefreshData }) {
  // Initial state structure matching your database parameters
  const initialFormState = {
    foodType: '',
    restaurantName: '',
    quantity: '',
    location: '',
    description: '',
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60' // Default fallback food placeholder image
  };

  const [formData, setFormData] = useState(initialFormState);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');

    // Field validations
    if (!formData.foodType.trim() || !formData.restaurantName.trim() || !formData.quantity.trim() || !formData.location.trim()) {
      setErrorMessage('Please fill out all mandatory operational registry items.');
      setLoading(false);
      return;
    }

    try {
      // Mapping camelCase state variables to your snake_case Supabase columns
      const { error } = await supabase
        .from('donations')
        .insert([
          {
            food_type: formData.foodType,
            restaurant_name: formData.restaurantName,
            quantity: formData.quantity,
            location: formData.location,
            description: formData.description,
            image: formData.image,
            status: 'Available', // Sets the initial transaction lifecycle stage
            condition_status: 'Freshly Prepared'
          }
        ]);

      if (error) throw error;

      // Reset form variables cleanly so it doesn't get corrupted on next open
      setFormData(initialFormState);
      
      // Sync parent boards live
      if (onRefreshData) onRefreshData();
      
      // Close out workflow layout window
      onClose();
    } catch (err) {
      console.error(err);
      setErrorMessage(err.message || 'Database transaction failure: Could not store donation asset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-lg rounded-3xl border border-slate-100 shadow-2xl p-6 relative my-auto animate-in zoom-in-95 duration-200">
        
        {/* Modal Top Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <span className="text-[10px] font-black tracking-widest uppercase px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full">
              Asset Registry Workspace
            </span>
            <h3 className="text-xl font-black text-brand-dark mt-2 tracking-tight">List New Food Donation</h3>
            <p className="text-xs text-slate-500 mt-0.5">Publish a meal batch allocation to the live public ledger.</p>
          </div>
          <button 
            onClick={onClose} 
            type="button"
            className="p-1.5 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-brand-dark transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Dynamic Warning Dialog */}
        {errorMessage && (
          <div className="mb-4 text-[11px] bg-rose-50 border border-rose-100 p-2.5 rounded-xl text-rose-600 font-bold flex items-center gap-2">
            <AlertCircle size={14} className="shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Input Interactive Form Block */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-brand-dark uppercase tracking-wider block">Food Item Type *</label>
              <input
                type="text"
                name="foodType"
                value={formData.foodType}
                onChange={handleChange}
                placeholder="e.g. Rice & Curry, Burgers"
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-primary text-brand-dark"
                required
              />
            </div>
            
            <div className="space-y-1">
              <label className="text-[10px] font-black text-brand-dark uppercase tracking-wider block">Restaurant / Source Name *</label>
              <input
                type="text"
                name="restaurantName"
                value={formData.restaurantName}
                onChange={handleChange}
                placeholder="e.g. Spice Kitchen"
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-primary text-brand-dark"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-brand-dark uppercase tracking-wider block">Quantity / Servings *</label>
              <input
                type="text"
                name="quantity"
                value={formData.quantity}
                onChange={handleChange}
                placeholder="e.g. 15 servings, 5 kg"
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-primary text-brand-dark"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-brand-dark uppercase tracking-wider block">Pickup Geo-Location *</label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="e.g. Main Street Hub, Block 4"
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-primary text-brand-dark"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-brand-dark uppercase tracking-wider block">Cover Image URL</label>
            <input
              type="url"
              name="image"
              value={formData.image}
              onChange={handleChange}
              placeholder="Paste Unsplash image link here..."
              className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-primary text-brand-dark font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-brand-dark uppercase tracking-wider block">Dietary Description & Logistical Notes</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              placeholder="Provide context regarding allergen parameters, shelf packaging state, or structural vehicle collection instructions..."
              className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-primary text-brand-dark resize-none"
            />
          </div>

          {/* Form Action Buttons Wrapper */}
          <div className="flex gap-2 justify-end pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-200 transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-brand-dark text-white text-xs font-bold rounded-xl hover:bg-slate-800 shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : (
                <>
                  <Plus size={14} />
                  <span>Publish Donation</span>
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}