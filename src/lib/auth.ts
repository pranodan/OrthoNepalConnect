import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/api';
export interface AuthUser { id: string; email: string; username: string; }
export function mapUser(user: User): AuthUser { return { id: user.id, email: user.email || '', username: user.user_metadata?.username || user.email?.split('@')[0] || 'Organizer' }; }
export const authService = {
 async sendOtp(email: string) { const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } }); if (error) throw error; },
 async verify(email: string, token: string, password: string) {
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' }); if (error) throw error;
  const { data, error: updateError } = await supabase.auth.updateUser({ password, data: { username: email.split('@')[0] } }); if (updateError) { await supabase.auth.signOut(); throw updateError; } return data.user;
 },
 async login(email: string, password: string) { const { data, error } = await supabase.auth.signInWithPassword({ email, password }); if (error) throw error; return data.user; },
 async logout() { const { error } = await supabase.auth.signOut(); if (error) throw error; },
};
