import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useCloudAction } from '@/hooks/useCloudData';
const schema=z.object({name:z.string().trim().min(2).max(160),tier:z.enum(['Platinum','Gold'])});
export default function CloudSponsorForm({eventId}:{eventId:string}){const action=useCloudAction(eventId);const {register,handleSubmit,reset,formState:{errors}}=useForm<z.infer<typeof schema>>({resolver:zodResolver(schema),defaultValues:{name:'',tier:'Gold'}});return <form className="mt-5 space-y-4" onSubmit={handleSubmit(values=>action.mutate({action:'sponsor.create',payload:values},{onSuccess:()=>{reset();toast.success('Sponsor added and audited.');}}))}><label htmlFor="cloud-sponsor" className="block font-medium">Sponsor name</label><input id="cloud-sponsor" className="field" {...register('name')}/>{errors.name&&<p role="alert" className="text-sm text-destructive">Error: {errors.name.message}</p>}<label htmlFor="cloud-tier" className="block font-medium">Sponsor tier</label><select id="cloud-tier" className="field" {...register('tier')}><option>Gold</option><option>Platinum</option></select><button className="btn-primary w-full" disabled={action.isPending}>Add event sponsor</button></form>;}
