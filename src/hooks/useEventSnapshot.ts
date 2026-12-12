import { useQuery } from '@tanstack/react-query';
import { connectApi } from '@/lib/api';
import type { Snapshot } from '@/types/connect';
import { useAuth } from '@/stores/AuthContext';
export function useEventSnapshot(eventId: string, session?: string) {
 const { user } = useAuth();
 return useQuery<Snapshot>({ queryKey: ['connect', eventId, 'snapshot', user?.id || 'public', session || 'none'], queryFn: () => connectApi<Snapshot>('snapshot', {}, { eventId, session }), refetchInterval: 2000, retry: false, staleTime: 1000 });
}
