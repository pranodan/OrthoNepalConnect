import { Link, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { Activity, LogOut, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/stores/AuthContext';
import InstallApp from '@/components/features/InstallApp';
export default function CloudShell() {
 const { user, loading, logout } = useAuth(); const navigate = useNavigate(); const client = useQueryClient();
 if (loading) return <main role="status" className="p-12 text-center">Restoring your secure session…</main>;
 if (!user) return <Navigate to="/cloud/login" replace/>;
 return <div className="min-h-screen"><header className="border-b bg-card"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4"><Link to="/cloud" className="flex items-center gap-2 font-heading text-lg font-bold"><Activity className="text-primary"/>OrthoNepal Connect</Link><div className="flex items-center gap-3"><InstallApp/><span className="hidden text-sm text-muted-foreground sm:block">{user.email}</span><button className="btn" onClick={() => logout().then(() => { client.clear(); navigate('/cloud/login'); }, error => toast.error(error.message))}><LogOut size={16}/>Sign out</button></div></div></header><main className="mx-auto max-w-7xl px-5 py-8"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><span className="tag"><ShieldCheck size={15}/>CLOUD WORKSPACE · PERSISTED & ACCESS-CONTROLLED</span><Link to="/" className="text-sm text-muted-foreground underline">Open local demo</Link></div><Outlet/></main><footer className="border-t px-5 py-6 text-center text-sm text-muted-foreground">OrthoNepal — by Dr PP · Keep participant credentials private.</footer></div>;
}
