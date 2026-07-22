/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../config/supabaseClient';
import { USER_ROLES, VERIFICATION_STATUS } from '../constants/auth';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);


  const fetchProfile = async (sessionUser) => {
    if (!sessionUser) {
      setUserProfile(null);
      return null;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', sessionUser.id)
      .single();

    if (error) {
      const metadata = sessionUser.user_metadata || {};
      const fallbackProfile = {
        id: sessionUser.id,
        email: sessionUser.email,
        role: metadata.role || USER_ROLES.RESTAURANT,
        orgName: metadata.organization_name || metadata.orgName || 'Organization Partner',
        organizationName: metadata.organization_name || metadata.orgName || 'Organization Partner',
        phone: metadata.phone || '',
        address: metadata.address || '',
        verificationStatus: VERIFICATION_STATUS.VERIFIED,
      };

      const { error: insertError } = await supabase.from('profiles').insert([{
        id: fallbackProfile.id,
        email: fallbackProfile.email,
        role: fallbackProfile.role,
        organization_name: fallbackProfile.organizationName,
        phone: fallbackProfile.phone,
        address: fallbackProfile.address,
        verification_status: fallbackProfile.verificationStatus,
      }]);

      if (insertError) {
        console.warn('Profile auto-create failed, using session metadata fallback:', insertError);
      }

      setUserProfile(fallbackProfile);
      return fallbackProfile;
    }

    const profile = {
      id: data.id,
      email: data.email || sessionUser.email,
      role: data.role || USER_ROLES.RESTAURANT,
      orgName: data.organization_name || 'Organization Partner',
      organizationName: data.organization_name || 'Organization Partner',
      phone: data.phone || '',
      address: data.address || '',
      verificationStatus: data.verification_status || VERIFICATION_STATUS.PENDING,
    };

    setUserProfile(profile);
    return profile;
  };

  useEffect(() => {
    let active = true;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const currentUser = session?.user ?? null;
      if (!active) return;
      
      setUser(currentUser);
      if (currentUser) {
        // Only set global loader on initial load to prevent flashing of components
        if (!userProfile) setLoading(true);
        await fetchProfile(currentUser);
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshProfile = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return fetchProfile(session?.user ?? null);
  };

  const signUp = (email, password, metadata = {}) => 
    supabase.auth.signUp({ 
      email, 
      password, 
      options: { data: metadata } 
    });

  const signIn = (email, password) => supabase.auth.signInWithPassword({ email, password });
  const signOut = () => supabase.auth.signOut();

  return (
    <AuthContext.Provider value={{ user, userProfile, loading, signUp, signIn, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
