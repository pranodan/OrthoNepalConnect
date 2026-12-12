import { useEvent } from '@/stores/EventContext';
import { sponsorEligible } from '@/lib/eventLogic';
interface Props {screen:string;}
export default function SponsorPlacement({screen}:Props){const {state}=useEvent();if(!state.modules.Sponsors||screen==='quiz')return null;const campaigns=state.campaigns.filter(c=>sponsorEligible(c.tier,screen,c.active));if(!campaigns.length)return null;return <section className="mt-6 rounded-xl border bg-card p-4"><p className="eyebrow">SPONSORED · DEMO EVENT PARTNERS</p><div className="mt-3 flex flex-wrap items-center gap-6">{campaigns.map(c=><div key={c.id}><p className="font-heading text-lg font-bold">{c.name}</p><p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">{c.tier} partner</p></div>)}</div></section>;}
