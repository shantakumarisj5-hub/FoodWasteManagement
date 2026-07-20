import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../config/supabaseClient';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (sessionUser) => {
    if (!sessionUser) {
      setUserProfile(null);
      return;
    }
    // Pull extra metadata stored during registration or fallback to user_metadata
    const metadata = sessionUser.user_metadata || {};
    setUserProfile({
      id: sessionUser.id,
      email: sessionUser.email,
      role: metadata.role || 'restaurant', // 'restaurant' or 'ngo'
      orgName: metadata.orgName || metadata.restaurantName || 'Organization Partner',
      phone: metadata.phone || 'N/A',
      address: metadata.address || 'Local Region',
    });
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchProfile(session.user);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) await fetchProfile(session.user);
      else setUserProfile(null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = (email, password, metadata = {}) => 
    supabase.auth.signUp({ 
      email, 
      password, 
      options: { data: metadata } 
    });

  const signIn = (email, password) => supabase.auth.signInWithPassword({ email, password });
  const signOut = () => supabase.auth.signOut();

  return (
    <AuthContext.Provider value={{ user, userProfile, loading, signUp, signIn, signOut }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);