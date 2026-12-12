import { AlertCircle, RefreshCw } from 'lucide-react';
interface Props { loading?: boolean; error?: Error | null; retry?: () => void; }
export default function CloudStatus({ loading, error, retry }: Props) {
 if (error) return <section role="alert" className="panel mb-6 border-destructive"><div className="flex items-start gap-3"><AlertCircle className="shrink-0 text-destructive"/><div><h2 className="font-semibold">Connection or access needs attention</h2><p className="mt-2 text-sm leading-relaxed">{error.message}</p>{retry && <button className="btn mt-4" onClick={retry}><RefreshCw size={16}/>Try again</button>}</div></div></section>;
 if (loading) return <div role="status" className="panel mb-6 text-muted-foreground">Loading secure event data…</div>;
 return null;
}
