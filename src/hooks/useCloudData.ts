import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { connectApi } from '@/lib/api';
import { useAuth } from '@/stores/AuthContext';
export function useCloudData<T>(eventId: string, action: string, enabled = true, payload: Record<string, unknown> = {}, session?: string) {
 const { user } = useAuth();
 return useQuery<T>({ queryKey: ['connect', eventId, action, payload, user?.id || 'public', session || 'staff'], queryFn: () => connectApi<T>(action, payload, { eventId, session }), enabled: enabled && !!eventId, refetchInterval: 5000, retry: false });
}
export function useCloudAction<T = unknown>(eventId: string, session?: string) {
 const client = useQueryClient();
 return useMutation<T, Error, { action: string; payload?: Record<string, unknown>; requestId?: string }>({
  mutationFn: ({ action, payload = {}, requestId }) => connectApi<T>(action, payload, { eventId, session, requestId: requestId || crypto.randomUUID() }),
  onSuccess: () => { void client.invalidateQueries({ queryKey: ['connect', eventId] }); },
  onError: error => toast.error(error.message),
 });
}
