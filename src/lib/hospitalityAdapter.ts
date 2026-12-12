export interface HospitalityResolution {eventId:string;participantId:string;credentialStatus:'active'|'revoked'|'expired';eligible:boolean;}
export interface HospitalityRequest {eventId:string;mealId:string;credential:string;idempotencyKey:string;}
export interface HospitalityResult {status:'accepted'|'duplicate'|'ineligible'|'invalid';checkinId?:string;}
/** Contract only. No existing BuffetQR schema or token format has been inspected. */
export interface HospitalityAdapter {resolve(eventId:string,opaqueToken:string):Promise<HospitalityResolution>;checkin(request:HospitalityRequest):Promise<HospitalityResult>;summary(eventId:string,mealId:string):Promise<{accepted:number;pending:number;conflicts:number}>;}
