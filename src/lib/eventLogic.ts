import type { QuizPhase, QuizState } from '@/types/event';
export function isOpen(phase:QuizPhase){return phase==='regular_open'||phase==='audience_poll_open';}
export function canTransition(from:QuizPhase,to:QuizPhase){const map:Record<QuizPhase,QuizPhase[]>={waiting:['regular_open'],regular_open:['lifeline_requested','closed'],lifeline_requested:['audience_poll_open','regular_open','closed'],audience_poll_open:['closed'],closed:['distribution'],distribution:['revealed'],revealed:['complete'],complete:['waiting']};return map[from].includes(to);}
export function canAnswer(quiz:QuizState,now=Date.now()){return isOpen(quiz.phase)&&now<quiz.deadline;}
export function quizPoints(quiz:QuizState){return ['revealed','complete'].includes(quiz.phase)&&quiz.selection===1?1:0;}
export function sponsorEligible(tier:string,screen:string,active:boolean){return active&&(screen!=='quiz'||tier==='Platinum');}
export function csvCell(value:string){const safe=/^[=+\-@\t\r]/.test(value)?`'${value}`:value;return `"${safe.replace(/"/g,'""')}"`;}
export function downloadCsv(filename:string,rows:string[][]){const blob=new Blob([rows.map(r=>r.map(csvCell).join(',')).join('\n')],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);}
