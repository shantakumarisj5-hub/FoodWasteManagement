import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Leaf, Menu, X, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = async () => {
    setMobileOpen(false);
    await signOut();
    navigate('/');
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      isScrolled ? 'bg-white/80 backdrop-blur-md shadow-sm border-b border-rose-100/40 py-3' : 'bg-transparent py-5'
    }`}>
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
        
        {/* Branding Logo */}
        <Link to="/" className="flex items-center gap-2 text-xl font-black tracking-tight text-brand-dark">
          <div className="p-2 bg-brand-primary rounded-xl text-white shadow-sm shadow-pink-200">
            <Leaf size={20} />
          </div>
          <span>Food<span className="text-brand-primary">Bridge</span></span>
        </Link>

        {/* Desktop Links Container */}
        <div className="hidden md:flex items-center gap-8 font-medium text-sm text-slate-600">
          <Link to="/" className="hover:text-brand-primary transition-colors">Home</Link>
          <Link to="/about" className="hover:text-brand-primary transition-colors">About</Link>
          
          {/* Conditional Dashboard Link - Shows only when authorized */}
          {user && (
            <Link to="/dashboard" className="hover:text-brand-primary transition-colors font-bold text-brand-dark flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 rounded-lg">
              <LayoutDashboard size={14} className="text-brand-primary" />
              <span>Dashboard</span>
            </Link>
          )}
          
          <Link to="/contact" className="hover:text-brand-primary transition-colors">Contact</Link>
        </div>

        {/* Action Triggers */}
        <div className="hidden md:flex items-center gap-4">
          {user ? (
            <button 
              onClick={handleLogout} 
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl hover:bg-rose-100 cursor-pointer transition-all"
            >
              <LogOut size={13} />
              <span>Log Out</span>
            </button>
          ) : (
            <>
              <Link to="/login" className="text-sm font-semibold text-brand-dark hover:text-brand-primary transition-colors cursor-pointer">
                Sign In
              </Link>
              <Link to="/register" className="px-5 py-2.5 text-sm bg-brand-dark text-white font-semibold rounded-xl hover:bg-slate-800 transition-all cursor-pointer shadow-sm">
                Create Account
              </Link>
            </>
          )}
        </div>

        {/* Mobile Sidebar Toggle */}
        <button onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden text-brand-dark">
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="absolute top-full left-0 right-0 bg-white border-b border-slate-200 p-6 flex flex-col gap-4 shadow-xl md:hidden">
          <Link to="/" onClick={() => setMobileOpen(false)} className="font-semibold text-brand-dark">Home</Link>
          <Link to="/about" onClick={() => setMobileOpen(false)} className="font-semibold text-brand-dark">About</Link>
          
          {user && (
            <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="font-semibold text-brand-dark flex items-center gap-1.5">
              <LayoutDashboard size={14} className="text-brand-primary" />
              <span>Dashboard</span>
            </Link>
          )}
          
          <Link to="/contact" onClick={() => setMobileOpen(false)} className="font-semibold text-brand-dark">Contact</Link>
          
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            {user ? (
              <button 
                onClick={handleLogout} 
                className="w-full py-2.5 text-center text-sm font-bold bg-rose-50 border border-rose-100 text-rose-600 rounded-xl"
              >
                Log Out
              </button>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="w-full text-center py-2.5 font-bold text-brand-dark border border-slate-200 rounded-xl">
                  Sign In
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="w-full text-center py-2.5 font-bold bg-brand-dark text-white rounded-xl shadow-sm">
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}