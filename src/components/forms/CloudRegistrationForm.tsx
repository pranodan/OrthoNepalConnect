import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCloudAction } from '@/hooks/useCloudData';
import type { IssuedCredential } from '@/types/connect';
const schema = z.object({ name: z.string().trim().min(2).max(160), display_name: z.string().trim().max(160), institution: z.string().trim().max(200), category: z.string().min(1).max(80), duplicate_reason: z.string().trim().max(300) });
interface Props { eventId: string; onIssued: (result: IssuedCredential) => void; }
export default function CloudRegistrationForm({ eventId, onIssued }: Props) {
 const action = useCloudAction<IssuedCredential>(eventId); const { register, handleSubmit, reset, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { name: '', display_name: '', institution: '', category: 'Delegate', duplicate_reason: '' } });
 return <form className="space-y-4" onSubmit={handleSubmit(values => action.mutate({ action: 'participants.create', payload: values }, { onSuccess: result => { reset(); onIssued(result); } }))}><p className="text-sm leading-relaxed text-muted-foreground">Search before creating a record. Only full name is required; the QR is generated securely on the server.</p>{(['name','display_name','institution','category','duplicate_reason'] as const).map(field => <div key={field}><label className="mb-2 block font-medium" htmlFor={`reg-${field}`}>{({ name: 'Full name (required)', display_name: 'Public leaderboard name (optional)', institution: 'Institution (optional)', category: 'Category', duplicate_reason: 'Distinct-person reason (only for a duplicate name)' })[field]}</label><input className="field" id={`reg-${field}`} {...register(field)}/>{errors[field] && <p role="alert" className="mt-2 text-sm text-destructive">Error: {errors[field]?.message}</p>}</div>)}<button className="btn-primary w-full" disabled={action.isPending}>{action.isPending ? 'Registering…' : 'Register & issue credential'}</button></form>;
}
