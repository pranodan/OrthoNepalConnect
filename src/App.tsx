import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { EventProvider } from '@/stores/EventContext';
import { AuthProvider } from '@/stores/AuthContext';
import ErrorBoundary from '@/components/layout/ErrorBoundary';
import Workspace from '@/components/layout/Workspace';
import CloudShell from '@/components/layout/CloudShell';
import Index from '@/pages/Index';
const Participants=lazy(()=>import('@/pages/Participants'));
const Schedule=lazy(()=>import('@/pages/Schedule'));
const Quiz=lazy(()=>import('@/pages/Quiz'));
const Hospitality=lazy(()=>import('@/pages/Hospitality'));
const Sponsors=lazy(()=>import('@/pages/Sponsors'));
const Games=lazy(()=>import('@/pages/Games'));
const Reports=lazy(()=>import('@/pages/Reports'));
const Settings=lazy(()=>import('@/pages/Settings'));
const Attendee=lazy(()=>import('@/pages/Attendee'));
const Display=lazy(()=>import('@/pages/Display'));
const CloudLogin=lazy(()=>import('@/pages/CloudLogin'));
const CloudHome=lazy(()=>import('@/pages/CloudHome'));
const CloudEvent=lazy(()=>import('@/pages/CloudEvent'));
const CloudOverview=lazy(()=>import('@/pages/CloudOverview'));
const CloudParticipants=lazy(()=>import('@/pages/CloudParticipants'));
const CloudQuiz=lazy(()=>import('@/pages/CloudQuiz'));
const CloudHospitality=lazy(()=>import('@/pages/CloudHospitality'));
const CloudSponsors=lazy(()=>import('@/pages/CloudSponsors'));
const CloudSettings=lazy(()=>import('@/pages/CloudSettings'));
const CloudActivity=lazy(()=>import('@/pages/CloudActivity'));
const EventLanding=lazy(()=>import('@/pages/EventLanding'));
const CloudDisplay=lazy(()=>import('@/pages/CloudDisplay'));
const NotFound=lazy(()=>import('@/pages/NotFound'));
const queryClient=new QueryClient({defaultOptions:{queries:{refetchOnWindowFocus:true,retry:false},mutations:{retry:false}}});
export default function App(){
 return <ErrorBoundary><QueryClientProvider client={queryClient}><AuthProvider><TooltipProvider><EventProvider><BrowserRouter><Suspense fallback={<div role="status" className="flex min-h-screen items-center justify-center text-primary">Loading your event workspace…</div>}><Routes>
  <Route element={<Workspace/>}>
   <Route path="/" element={<Index/>}/><Route path="/participants" element={<Participants/>}/><Route path="/schedule" element={<Schedule/>}/><Route path="/quiz" element={<Quiz/>}/><Route path="/hospitality" element={<Hospitality/>}/><Route path="/sponsors" element={<Sponsors/>}/><Route path="/games" element={<Games/>}/><Route path="/reports" element={<Reports/>}/><Route path="/settings" element={<Settings/>}/>
  </Route>
  <Route path="/cloud/login" element={<CloudLogin/>}/>
  <Route path="/cloud" element={<CloudShell/>}>
   <Route index element={<CloudHome/>}/>
   <Route path="events/:eventId" element={<CloudEvent/>}>
    <Route index element={<CloudOverview/>}/><Route path="participants" element={<CloudParticipants/>}/><Route path="quiz" element={<CloudQuiz/>}/><Route path="hospitality" element={<CloudHospitality/>}/><Route path="sponsors" element={<CloudSponsors/>}/><Route path="settings" element={<CloudSettings/>}/><Route path="activity" element={<CloudActivity/>}/>
   </Route>
  </Route>
  <Route path="/event/:eventId" element={<EventLanding/>}/><Route path="/event/:eventId/display" element={<CloudDisplay/>}/>
  <Route path="/attendee" element={<Attendee/>}/><Route path="/display" element={<Display/>}/>
  <Route path="*" element={<NotFound/>}/>
 </Routes></Suspense><Toaster richColors position="top-right"/></BrowserRouter></EventProvider></TooltipProvider></AuthProvider></QueryClientProvider></ErrorBoundary>;
}
