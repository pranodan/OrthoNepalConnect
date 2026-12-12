import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
const schema = z.object({ token: z.string().trim().regex(/^(?:[a-f0-9]{32}|[a-f0-9]{64})$/i,'Enter a valid event token (32 or 64 hexadecimal characters).') });
interface Props { onSubmit: (token: string) => void; busy: boolean; }
export default function EventAccessForm({ onSubmit, busy }: Props) {
 const { register, handleSubmit, reset, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
 return <form className="mt-5 space-y-4" onSubmit={handleSubmit(values => { onSubmit(values.token.toLowerCase()); reset(); })}><label htmlFor="event-token" className="block font-medium">Private credential token</label><input id="event-token" className="field" autoComplete="off" autoCapitalize="none" spellCheck={false} type="password" {...register('token')}/>{errors.token && <p role="alert" className="text-sm text-destructive">Error: {errors.token.message}</p>}<button className="btn-primary w-full" disabled={busy}>{busy ? 'Validating…' : 'Open my event profile'}</button></form>;
}
