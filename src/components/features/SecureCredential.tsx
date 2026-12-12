import { useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Link } from 'react-router-dom';
import { Printer, Download, LockKeyhole } from 'lucide-react';
import type { IssuedCredential } from '@/types/connect';
interface Props { eventId: string; issued: IssuedCredential; onClear: () => void; }
export default function SecureCredential({ eventId, issued, onClear }: Props) {
 const qr = useRef<HTMLDivElement>(null); const clear = useRef(onClear); clear.current = onClear;
 useEffect(() => { const timer = setTimeout(() => clear.current(), 120000); return () => clearTimeout(timer); }, [issued.credential_id]);
 const link = `${window.location.origin}/event/${eventId}#token=${issued.token}`;
 function download() { const svg = qr.current?.querySelector('svg'); if (!svg) return; const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' })); const a = document.createElement('a'); a.href = url; a.download = 'participant-credential.svg'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
 return <section data-print-credential className="text-center"><span className="tag"><LockKeyhole size={14}/>KEEP THIS CREDENTIAL PRIVATE</span><h2 className="mt-5 text-xl font-bold">{issued.participant.name}</h2>{issued.token ? <><div ref={qr} className="mx-auto my-6 w-fit rounded-xl bg-card p-5"><QRCodeSVG value={link} size={224} marginSize={4} title="Secure event credential"/></div><div className="flex flex-wrap justify-center gap-3"><button className="btn" onClick={() => window.print()}><Printer size={16}/>Print</button><button className="btn" onClick={download}><Download size={16}/>Download QR</button><Link to={`/event/${eventId}#token=${issued.token}`} className="btn" target="_blank" rel="noopener noreferrer">Open profile</Link></div></> : <p className="my-6">Credential created. Reissue to display a new QR.</p>}<p className="mt-5 text-sm leading-relaxed text-muted-foreground">The server stores a SHA-256 hash. The raw QR is shown only here and clears after two minutes. Reissuing invalidates all previous credentials and sessions.</p><button className="btn-primary mt-5 w-full no-print" onClick={onClear}>Clear & register next</button></section>;
}
