import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { ShieldCheck, ArrowLeft, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { authService } from '@/lib/auth';
import { useAuth } from '@/stores/AuthContext';
const schema = z.object({ email: z.string().trim().email('Enter a valid email address.'), password: z.string().min(6, 'Use at least six characters.'), otp: z.string().optional() });
type Values = z.infer<typeof schema>;
export default function CloudLogin() {
 const navigate = useNavigate(); const { user, loading } = useAuth(); const [mode, setMode] = useState<'login' | 'signup'>('login'); const [sent, setSent] = useState(false);
 const { register, handleSubmit, getValues, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) });
 const mutation = useMutation({ mutationFn: async (values: Values) => {
  if (mode === 'login') return authService.login(values.email, values.password);
  if (!sent) { await authService.sendOtp(values.email); return null; }
  if (!/^\d{4}$/.test(values.otp || '')) throw new Error('Enter the four-digit verification code from your email.');
  return authService.verify(values.email, values.otp!, values.password);
 }, onSuccess: result => { if (mode === 'signup' && !sent) { setSent(true); toast.success('Verification code sent. Check your email.'); } else if (result) navigate('/cloud', { replace: true }); }, onError: (error: Error) => toast.error(error.message) });
 useEffect(() => { if (!loading && user && mode === 'login') navigate('/cloud', { replace: true }); }, [user, loading, mode, navigate]);
 return <main className="min-h-screen bg-background px-5 py-12"><div className="mx-auto max-w-md"><Link to="/" className="inline-flex min-h-11 items-center gap-2 text-sm text-primary"><ArrowLeft size={16}/>Back to demo</Link><section className="panel mt-6 p-8"><ShieldCheck className="mb-6 text-primary" size={36}/><p className="eyebrow">ONSPACE CLOUD · SECURE WORKSPACE</p><h1 className="mt-3 text-2xl font-bold">{mode === 'login' ? 'Welcome to your event desk.' : 'Create your organizer account.'}</h1><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Verified email, event-scoped roles, and private participant records. No demo data is uploaded.</p><form className="mt-8 space-y-5" onSubmit={handleSubmit(values => mutation.mutate(values))}><div><label htmlFor="cloud-email" className="mb-2 block font-medium">Email</label><input id="cloud-email" type="email" autoComplete="email" readOnly={sent} className="field" {...register('email')}/>{errors.email && <p role="alert" className="mt-2 text-sm text-destructive">{errors.email.message}</p>}</div><div><label htmlFor="cloud-password" className="mb-2 block font-medium">Password</label><input id="cloud-password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="field" {...register('password')}/>{errors.password && <p role="alert" className="mt-2 text-sm text-destructive">{errors.password.message}</p>}</div>{sent && <div><label htmlFor="cloud-otp" className="mb-2 block font-medium">Four-digit email code</label><input id="cloud-otp" className="field" inputMode="numeric" autoComplete="one-time-code" maxLength={4} {...register('otp')}/><button type="button" className="btn mt-3" disabled={mutation.isPending} onClick={() => authService.sendOtp(getValues('email')).then(() => toast.success('New code sent.'), error => toast.error(error.message))}>Resend code</button></div>}{mutation.error && <p role="alert" className="flex gap-2 text-sm text-destructive"><AlertCircle size={18}/>{mutation.error.message}</p>}<button className="btn-primary w-full" disabled={mutation.isPending || loading}>{mutation.isPending ? 'Please wait…' : mode === 'login' ? 'Sign in securely' : sent ? 'Verify & set password' : 'Send verification code'}</button></form><button className="mt-5 min-h-11 w-full text-sm font-semibold text-primary" disabled={mutation.isPending} onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setSent(false); mutation.reset(); }}>{mode === 'login' ? 'Create an account' : 'Already registered? Sign in'}</button></section></div></main>;
}
