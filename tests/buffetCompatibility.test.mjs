import { describe,it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const source=readFileSync(new URL('../src/lib/buffetCompatibility.ts',import.meta.url),'utf8');
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}});
const {buffetRow,importErrors,legacyBoolean,scanToken}=await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
describe('inspected BuffetQR compatibility',()=>{
 const token='0123456789abcdef0123456789abcdef';
 it('preserves 128-bit QR token and participant mapping',()=>{const row=buffetRow({participant_id:'SP-A1B2C3',full_name:'Dr Example',qr_token:token,day1_eligible:'true',day2_eligible:'false',dinner_redeemed:'true'});assert.equal(row.token,token);assert.equal(row.legacy_id,'SP-A1B2C3');assert.equal(row.day2_eligible,false);assert.equal(row.dinner_redeemed,true);assert.deepEqual(importErrors([row],true),[]);});
 it('detects repeated legacy ID/token without silent merging',()=>{const row=buffetRow({participant_id:'A',full_name:'Test Name',qr_token:token});assert.ok(importErrors([row,row],true).some(message=>message.includes('repeated BuffetQR')));});
 it('normalizes only hexadecimal token case, not identity IDs',()=>{assert.equal(buffetRow({participant_id:'SP-X',qr_token:token.toUpperCase()}).legacy_id,'SP-X');assert.equal(scanToken(token.toUpperCase()),token);});
 it('recognizes Connect fragment URLs without logging tokens',()=>{assert.equal(scanToken(`https://example.test/event/id#token=${'a'.repeat(64)}`),'a'.repeat(64));assert.equal(scanToken('not a qr'),'');});
 it('retains conservative day/dinner defaults',()=>{assert.equal(legacyBoolean('',true),true);assert.equal(legacyBoolean('false',true),false);});
});
