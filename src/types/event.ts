export interface Participant {id:string;name:string;institution:string;category:string;credential:string;status:'active'|'revoked';}
export interface Session {id:string;time:string;title:string;speaker:string;room:string;type:string;}
export interface Campaign {id:string;name:string;tier:'Platinum'|'Gold';active:boolean;}
export type QuizPhase='waiting'|'regular_open'|'lifeline_requested'|'audience_poll_open'|'closed'|'distribution'|'revealed'|'complete';
export interface QuizState {phase:QuizPhase;deadline:number;selection:number|null;team:string;}
export interface AuditEntry {id:string;action:string;time:string;}
export interface Checkin {id:string;participantId:string;meal:string;time:string;}
export interface EventState {eventName:string;published:boolean;participants:Participant[];sessions:Session[];campaigns:Campaign[];modules:Record<string,boolean>;quiz:QuizState;checkins:Checkin[];audit:AuditEntry[];announcement:string;}
