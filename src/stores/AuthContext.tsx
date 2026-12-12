import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/lib/api';
import { authService, mapUser, type AuthUser } from '@/lib/auth';
interface AuthStore { user: AuthUser | null; loading: boolean; logout: () => Promise<void>; }
const Context = createContext<AuthStore | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
 const [user, setUser] = useState<AuthUser | null>(null); const [loading, setLoading] = useState(true);
 useEffect(() => {
  let mounted = true;
  supabase.auth.getSession().then(({ data, error }) => { if (!mounted) return; if (error) toast.error('Unable to restore your session. Please sign in again.'); setUser(data.session?.user ? mapUser(data.session.user) : null); setLoading(false); }, () => { if (mounted) { setLoading(false); toast.error('Session unavailable. Check your connection.'); } });
  const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => { if (!mounted) return; if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') setUser(session?.user ? mapUser(session.user) : null); if (event === 'SIGNED_OUT') setUser(null); setLoading(false); });
  return () => { mounted = false; subscription.unsubscribe(); };
 }, []);
 return <Context.Provider value={{ user, loading, logout: authService.logout }}>{children}</Context.Provider>;
}
export function useAuth() { const store = useContext(Context); if (!store) throw new Error('AuthProvider missing'); return store; }
