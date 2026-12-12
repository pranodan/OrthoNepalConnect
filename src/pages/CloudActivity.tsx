import { useCloudEvent } from '@/pages/CloudEvent';
import { useCloudData } from '@/hooks/useCloudData';
import type { AuditRecord } from '@/types/connect';
import { downloadCsv } from '@/lib/eventLogic';
import CloudStatus from '@/components/features/CloudStatus';
export default function CloudActivity() { const event=useCloudEvent();const query=useCloudData<AuditRecord[]>(event.id,'audit.list');return <section className="panel"><div className="flex flex-wrap justify-between gap-3"><h2 className="text-xl font-bold">Durable event audit</h2><button className="btn" disabled={!query.data?.length} onClick={()=>downloadCsv('event-audit.csv',[['Action','Time','Reason'],...(query.data||[]).map(row=>[row.action,row.created_at,row.reason])])}>Export latest 100 records</button></div><CloudStatus loading={query.isLoading} error={query.error}/>{query.data?.map(row=><div key={row.id} className="mt-5 border-t pt-5"><p className="font-semibold">{row.action.replaceAll('.',' · ')}</p><p className="mt-2 text-sm text-muted-foreground">{new Date(row.created_at).toLocaleString()}{row.reason&&` · ${row.reason}`}</p></div>)}</section>; }
