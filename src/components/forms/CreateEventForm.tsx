import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { connectApi } from '@/lib/api';
import type { CloudEvent } from '@/types/connect';
const schema = z.object({ name: z.string().trim().min(3).max(160) });
export default function CreateEventForm() {
 const navigate = useNavigate(); const client = useQueryClient(); const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
 const mutation = useMutation({ mutationFn: (values: z.infer<typeof schema>) => connectApi<CloudEvent>('events.create', values, { requestId: crypto.randomUUID() }), onSuccess: event => { void client.invalidateQueries({ queryKey: ['connect'] }); navigate(`/cloud/events/${event.id}`); toast.success('Draft event created.'); }, onError: (error: Error) => toast.error(error.message) });
 return <form className="mt-6 space-y-4" onSubmit={handleSubmit(values => mutation.mutate(values))}><label htmlFor="event-name" className="block font-medium">Event name</label><input id="event-name" className="field" placeholder="Your conference or workshop" {...register('name')}/>{errors.name && <p role="alert" className="text-sm text-destructive">Error: {errors.name.message}</p>}<p className="text-sm leading-relaxed text-muted-foreground">Starts as a private draft. You become the event administrator. D1, D2 and dinner meal sessions are created automatically.</p><button className="btn-primary w-full" disabled={mutation.isPending}>{mutation.isPending ? 'Creating…' : 'Create draft event'}</button></form>;
}
