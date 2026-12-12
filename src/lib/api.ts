import { createClient, FunctionsHttpError } from '@supabase/supabase-js';
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
export interface ApiOptions { eventId?: string; session?: string; requestId?: string; }
export async function connectApi<T>(action: string, payload: Record<string, unknown> = {}, options: ApiOptions = {}): Promise<T> {
 const { data, error } = await supabase.functions.invoke('connect-api', { body: { action, payload, eventId: options.eventId, requestId: options.requestId }, headers: options.session ? { 'x-participant-session': options.session } : undefined });
 if (error) {
  let message = error.message;
  if (error instanceof FunctionsHttpError) { const text = await error.context.text(); try { const parsed: { error?: { message?: string } } = JSON.parse(text || '{}'); message = parsed.error?.message || text || message; } catch { message = text || message; } }
  throw new Error(message);
 }
 if (data?.error) throw new Error(data.error.message);
 return data.data as T;
}
