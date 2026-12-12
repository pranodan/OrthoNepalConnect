import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useEvent } from '@/stores/EventContext';
const schema=z.object({name:z.string().trim().min(2,'Enter a sponsor name.'),tier:z.enum(['Platinum','Gold'])});
interface Props {onComplete:()=>void;}
export default function SponsorForm({onComplete}:Props){const {update}=useEvent();const {register,handleSubmit,formState:{errors}}=useForm<z.infer<typeof schema>>({resolver:zodResolver(schema),defaultValues:{name:'',tier:'Gold'}});return <form className="space-y-4" onSubmit={handleSubmit(values=>{update(s=>({...s,campaigns:[...s.campaigns,{...values,id:crypto.randomUUID(),active:true}]}),'Demo sponsor campaign created');toast.success('Sponsor added to the local demo.');onComplete();})}><label htmlFor="sponsor-name" className="block text-sm font-medium">Sponsor name</label><input id="sponsor-name" className="field" {...register('name')}/>{errors.name&&<p role="alert" className="text-sm text-destructive">Error: {errors.name.message}</p>}<label htmlFor="sponsor-tier" className="block text-sm font-medium">Campaign tier</label><select id="sponsor-tier" className="field" {...register('tier')}><option>Gold</option><option>Platinum</option></select><p className="text-sm leading-relaxed text-muted-foreground">Gold is limited to informational screens. This demo uses text creatives only; no ad upload or paid delivery is connected.</p><button className="btn-primary w-full">Create demo campaign</button></form>;}
