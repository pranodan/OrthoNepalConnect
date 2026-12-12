import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ArrowUpRight } from 'lucide-react';
import { connectApi } from '@/lib/api';
import type { CloudEvent } from '@/types/connect';
import CloudStatus from '@/components/features/CloudStatus';
import CreateEventForm from '@/components/forms/CreateEventForm';
export default function CloudHome() {
 const query = useQuery({ queryKey: ['connect', 'events'], queryFn: () => connectApi<CloudEvent[]>('events.list'), retry: false });
 return <><h1 className="font-heading text-3xl font-bold">Your events. One connected desk.</h1><p className="mt-3 text-muted-foreground">Only events you own or are authorized to operate appear here.</p><div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.6fr_1fr]"><section><CloudStatus loading={query.isLoading} error={query.error} retry={() => void query.refetch()}/>{query.data?.length === 0 && <section className="panel py-12"><CalendarDays className="mb-4 text-primary"/><h2 className="text-xl font-semibold">Start with a new event</h2><p className="mt-3 leading-relaxed text-muted-foreground">Create an event, configure access dates, and publish when your registration desk is ready.</p></section>}<div className="grid gap-4 sm:grid-cols-2">{query.data?.map(event => <Link to={`/cloud/events/${event.id}`} className="panel transition-transform hover:-translate-y-1" key={event.id}><span className="tag capitalize">{event.status}</span><h2 className="mt-5 text-xl font-bold">{event.name}</h2><p className="mt-3 text-sm capitalize text-muted-foreground">{event.role.replaceAll('_', ' ')} · {event.timezone}</p><div className="mt-6 flex items-center gap-2 font-semibold text-primary">Open event<ArrowUpRight size={18}/></div></Link>)}</div></section><section className="panel"><h2 className="text-xl font-bold">Create an event</h2><CreateEventForm/></section></div></>;
}
