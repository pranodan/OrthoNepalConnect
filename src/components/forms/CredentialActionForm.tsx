import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useCloudAction } from '@/hooks/useCloudData';
import type { CloudParticipant, IssuedCredential } from '@/types/connect';
const schema = z.object({ action: z.enum(['credentials.issue','credentials.revoke','participants.status']), reason: z.string().trim().min(5, 'Enter at least five characters.') });
interface Props { eventId: string; participant: CloudParticipant; onIssued: (result: IssuedCredential) => void; onComplete: () => void; }
export default function CredentialActionForm({ eventId, participant, onIssued, onComplete }: Props) {
 const mutation = useCloudAction<IssuedCredential>(eventId); const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { action: 'credentials.issue', reason: '' } });
 return <form className="space-y-4" onSubmit={handleSubmit(values => mutation.mutate({ action: values.action, payload: { participant_id: participant.id, reason: values.reason, status: participant.status === 'active' ? 'suspended' : 'active' } }, { onSuccess: result => { toast.success('Credential action recorded in the audit log.'); if (values.action === 'credentials.issue') onIssued(result); else onComplete(); } }))}><label htmlFor="credential-action" className="block font-medium">Action</label><select id="credential-action" className="field" {...register('action')}><option value="credentials.issue">Reissue — invalidate every previous QR</option><option value="credentials.revoke">Revoke — deny all existing QR sessions</option><option value="participants.status">{participant.status === 'active' ? 'Suspend' : 'Restore'} participant access</option></select><label htmlFor="credential-reason" className="block font-medium">Required audit reason</label><textarea id="credential-reason" className="field" {...register('reason')}/>{errors.reason && <p role="alert" className="text-sm text-destructive">Error: {errors.reason.message}</p>}<p className="text-sm leading-relaxed text-muted-foreground">Confirm carefully: revocation and reissue cannot restore an old credential. BuffetQR's separate database is not changed.</p><button className="btn-primary w-full" disabled={mutation.isPending}>Confirm credential action</button></form>;
}
