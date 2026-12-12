import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useCloudAction,useCloudData } from '@/hooks/useCloudData';
const schema=z.object({email:z.string().trim().email(),role:z.enum(['admin','registration','quiz_author','quiz_operator','hospitality','display','score_auditor'])});
interface Member{user_id:string;email:string;role:string;}
export default function EventTeamForm({eventId}:{eventId:string}) {
 const members=useCloudData<Member[]>(eventId,'members.list');const action=useCloudAction(eventId);const {register,handleSubmit,reset,formState:{errors}}=useForm<z.infer<typeof schema>>({resolver:zodResolver(schema),defaultValues:{role:'registration'}});
 return <><form className="mt-5 space-y-4" onSubmit={handleSubmit(values=>action.mutate({action:'members.grant',payload:values},{onSuccess:()=>{reset();toast.success('Event role granted and audited.');}}))}><label htmlFor="staff-email" className="block font-medium">Verified staff email</label><input id="staff-email" className="field" type="email" {...register('email')}/>{errors.email&&<p role="alert" className="text-sm text-destructive">Error: {errors.email.message}</p>}<label htmlFor="staff-role" className="block font-medium">Event role</label><select id="staff-role" className="field" {...register('role')}>{['admin','registration','quiz_author','quiz_operator','hospitality','display','score_auditor'].map(role=><option value={role} key={role}>{role.replaceAll('_',' ')}</option>)}</select><button className="btn-primary w-full" disabled={action.isPending}>Grant / replace event role</button></form>{members.error&&<p role="alert" className="mt-4 text-destructive">{members.error.message}</p>}{members.data?.map(member=><div key={member.user_id} className="mt-5 border-t pt-4"><p className="font-medium">{member.email}</p><p className="mt-1 text-sm capitalize text-muted-foreground">{member.role.replaceAll('_',' ')}</p></div>)}</>;
}
