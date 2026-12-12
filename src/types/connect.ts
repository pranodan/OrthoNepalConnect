export type EventRole = 'admin' | 'registration' | 'quiz_author' | 'quiz_operator' | 'hospitality' | 'display' | 'score_auditor';
export interface CloudEvent { id: string; name: string; status: 'draft' | 'published' | 'archived'; role: EventRole; timezone: string; announcement: string; modules: Record<string, boolean>; access_open: string; access_close: string; buffet_url: string; }
export interface CloudParticipant { id: string; name: string; display_name: string; institution: string; category: string; status: 'active' | 'suspended'; credential_active: boolean; legacy_id?: string; }
export interface IssuedCredential { participant: CloudParticipant; token?: string; credential_id: string; }
export interface CloudQuestion { id: string; title: string; options: string[]; duration: number; }
export interface LiveQuestion extends CloudQuestion { question_id: string; phase: string; deadline: string; version: number; team: string; lifeline_used: boolean; selection?: number | null; accepted_count?: number; distribution?: { option: number; count: number }[]; correct?: number; explanation?: string; }
export interface CloudSession { id: string; title: string; starts_at: string; speaker: string; room: string; }
export interface LeaderboardEntry { rank: number; display_name: string; points: number; elapsed_ms: number; }
export interface CloudSponsor { id: string; name: string; tier: 'Platinum' | 'Gold'; active?: boolean; }
export interface Snapshot { event: CloudEvent; live: LiveQuestion | null; server_time: string; schedule: CloudSession[]; leaderboard: LeaderboardEntry[]; sponsors?: CloudSponsor[]; }
export interface CloudMeal { id: string; name: string; legacy_session: string; offline_device: string | null; eligible: number; accepted: number; }
export interface GameRoom { id: string; code: string; player_x: string; player_o: string | null; board: number[]; turn: number; version: number; status: string; winner: number | null; last_seen_x: string; last_seen_o: string | null; }
export interface AuditRecord { id: string; action: string; reason: string; created_at: string; }
