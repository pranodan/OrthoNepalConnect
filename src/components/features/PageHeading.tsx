import type { ReactNode } from 'react';
interface Props {title:string;description:string;action?:ReactNode;}
export default function PageHeading({title,description,action}:Props){return <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-[28px] font-bold tracking-tight">{title}</h1><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p></div>{action}</div>;}
