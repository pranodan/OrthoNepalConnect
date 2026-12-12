import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
const schema = z.object({ token: z.string().trim().min(16,'Enter a QR token or full credential link.').max(1000) });
interface Props { disabled: boolean; onScan: (token: string) => void; }
export default function ScannerEntryForm({ disabled, onScan }: Props) { const { register,handleSubmit,reset,formState:{errors} } = useForm<z.infer<typeof schema>>({ resolver:zodResolver(schema) }); return <form className="mt-6 space-y-4" onSubmit={handleSubmit(values => { onScan(values.token); reset(); })}><label htmlFor="scan-token" className="block font-medium">QR token or credential link</label><input id="scan-token" className="field" type="password" autoComplete="off" {...register('token')}/>{errors.token && <p role="alert" className="text-sm text-destructive">Error: {errors.token.message}</p>}<button className="btn-primary w-full" disabled={disabled}>Validate & check in</button></form>; }
