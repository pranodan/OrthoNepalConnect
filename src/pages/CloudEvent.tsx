import { useEffect, useState } from 'react';
import { useAuth } from '@/stores/AuthContext';
import { useOnline } from '@/hooks/useOnline';
import { NavLink, Outlet, useOutletContext, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { connectApi } from '@/lib/api';
import type { CloudEvent } from '@/types/connect';
import CloudStatus from '@/components/features/CloudStatus';
export function useCloudEvent() { return useOutletContext<CloudEvent>(); }
export default function CloudEventPage() {
 const { eventId = '' } = useParams(); const { user } = useAuth(); const online = useOnline(); const cacheKey = `connect-staff-events:${user?.id}`; const [cached,setCached] = useState<CloudEvent[]>(() => JSON.parse(localStorage.getItem(cacheKey) || '[]'));
 const query = useQuery({ queryKey: ['connect', 'events'], queryFn: () => connectApi<CloudEvent[]>('events.list'), retry: false, enabled: online });
 useEffect(() => { if (query.data) { const metadata = query.data.filter(event => ['admin','hospitality'].includes(event.role)); localStorage.setItem(cacheKey,JSON.stringify(metadata)); setCached(metadata); } }, [query.data,cacheKey]);
 const event = (online ? query.data : cached)?.find(item => item.id === eventId);
 if (!event) return <CloudStatus loading={query.isLoading} error={query.error || (query.isSuccess ? new Error('Event not found or access was removed.') : null)} retry={() => void query.refetch()}/>;
 const admin = event.role === 'admin';
 const tabs = [['', 'Overview', true], ['participants', 'Registration', admin || event.role === 'registration'], ['quiz', 'Quiz & lifeline', event.modules.quiz && (admin || ['quiz_author','quiz_operator'].includes(event.role))], ['hospitality', 'Hospitality', event.modules.hospitality && (admin || event.role === 'hospitality')], ['sponsors', 'Sponsors', event.modules.sponsors && admin], ['settings', 'Setup & team', admin], ['activity', 'Audit activity', admin]] as const;
 return <><div className="mb-6 flex flex-wrap items-center justify-between gap-4"><div><span className="eyebrow">{event.status} · {event.role.replaceAll('_', ' ')}</span><h1 className="mt-2 text-2xl font-bold">{event.name}</h1></div><NavLink to={`/event/${event.id}`} className="btn">Attendee landing</NavLink></div><nav className="mb-8 flex gap-2 overflow-auto border-b pb-3" aria-label="Event modules">{tabs.filter(([path, , show]) => show && (online || path === '' || path === 'hospitality')).map(([path, label]) => <NavLink key={path} end={path === ''} to={`/cloud/events/${event.id}/${path}`} className={({ isActive }) => `btn shrink-0 ${isActive ? 'border-primary bg-secondary text-primary' : 'border-transparent'}`}>{label}</NavLink>)}</nav>{!online && <p role="status" className="mb-5 text-sm font-semibold text-muted-foreground">Offline staff metadata is from your last authorized session. Only queued hospitality scanning is supported; server permissions are rechecked on sync.</p>}<Outlet context={event}/></>;
}
