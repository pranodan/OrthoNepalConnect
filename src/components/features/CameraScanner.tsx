import { useEffect, useRef, useState } from 'react';
import { BrowserQRCodeReader } from '@zxing/browser';
import { toast } from 'sonner';
interface Props { onCode: (code: string) => void; disabled: boolean; }
export default function CameraScanner({ onCode, disabled }: Props) {
 const video = useRef<HTMLVideoElement>(null); const callback = useRef(onCode); callback.current = onCode; const busy = useRef(disabled); busy.current = disabled; const [active,setActive] = useState(false);
 useEffect(() => { if (!active || !video.current) return; let cancelled = false; let stop: (() => void) | undefined; let last = ''; let time = 0;
  const reader = new BrowserQRCodeReader();
  reader.decodeFromVideoDevice(undefined,video.current,(result) => { if (cancelled || busy.current || !result) return; const code = result.getText(); if (code === last && Date.now() - time < 5000) return; last = code; time = Date.now(); callback.current(code); }).then(controls => { if (cancelled) controls.stop(); else stop = () => controls.stop(); }, () => { setActive(false); toast.error('Camera unavailable. Allow camera access or enter the QR token manually.'); });
  return () => { cancelled = true; stop?.(); };
 }, [active]);
 return <section className="mt-5"><button className="btn w-full" disabled={disabled} onClick={() => setActive(!active)}>{active ? 'Stop camera' : 'Start camera scanner'}</button>{active && <video ref={video} className="mt-4 w-full rounded-xl bg-secondary" playsInline muted aria-label="QR camera preview"/>}</section>;
}
