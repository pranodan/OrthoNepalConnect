import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useCloudAction } from '@/hooks/useCloudData';
const schema = z.object({ title: z.string().trim().min(3).max(200), starts_at: z.string().min(1, 'Choose a date and time.'), room: z.string().max(160), speaker: z.string().max(160) });
export default function CloudScheduleForm({ eventId }: { eventId: string }) {
 const action = useCloudAction(eventId); const { register, handleSubmit, reset, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { title: '', room: '', speaker: '', starts_at: '' } });
 return <form className="mt-5 space-y-4" onSubmit={handleSubmit(values => action.mutate({ action: 'schedule.add', payload: { ...values, starts_at: new Date(values.starts_at).toISOString() } }, { onSuccess: () => { reset(); toast.success('Session saved.'); } }))}>{(['title','starts_at','room','speaker'] as const).map(field => <div key={field}><label htmlFor={`cloud-session-${field}`} className="mb-2 block font-medium">{field === 'starts_at' ? 'Start (your device timezone)' : field === 'title' ? 'Session title' : field === 'room' ? 'Room' : 'Speaker'}</label><input id={`cloud-session-${field}`} className="field" type={field === 'starts_at' ? 'datetime-local' : 'text'} {...register(field)}/>{errors[field] && <p role="alert" className="mt-2 text-sm text-destructive">Error: {errors[field]?.message}</p>}</div>)}<button className="btn-primary w-full" disabled={action.isPending}>Save session</button></form>;
}
