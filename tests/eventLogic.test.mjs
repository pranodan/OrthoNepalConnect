import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

// Load the actual TypeScript rules using the existing compiler dependency.
// Type-only imports are removed; no application code or test runner is duplicated.
const source = readFileSync(new URL('../src/lib/eventLogic.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  fileName: 'eventLogic.ts',
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { canAnswer, canTransition, csvCell, quizPoints, sponsorEligible } =
  await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);

describe('demo quiz behavior', () => {
  const quiz = { phase: 'regular_open', deadline: 1000, selection: 1, team: '' };
  it('rejects at the exact deadline', () => {
    assert.equal(canAnswer(quiz, 999), true);
    assert.equal(canAnswer(quiz, 1000), false);
  });
  it('requires separate distribution and answer release', () => {
    assert.equal(canTransition('closed', 'revealed'), false);
    assert.equal(canTransition('closed', 'distribution'), true);
    assert.equal(canTransition('distribution', 'revealed'), true);
  });
  it('scores a correct choice only after reveal', () => {
    assert.equal(quizPoints(quiz), 0);
    assert.equal(quizPoints({ ...quiz, phase: 'revealed' }), 1);
    assert.equal(quizPoints({ ...quiz, phase: 'complete' }), 1);
  });
  it('never scores an unselected or wrong choice', () => {
    assert.equal(quizPoints({ ...quiz, phase: 'complete', selection: null }), 0);
    assert.equal(quizPoints({ ...quiz, phase: 'complete', selection: 2 }), 0);
  });
});

describe('sponsor eligibility', () => {
  it('denies Gold quiz inventory', () => {
    assert.equal(sponsorEligible('Gold', 'quiz', true), false);
  });
  it('denies paused campaigns', () => {
    assert.equal(sponsorEligible('Platinum', 'home', false), false);
  });
});

describe('CSV safety', () => {
  it('neutralizes leading formulas and escapes quotes', () => {
    assert.equal(csvCell('=SUM(A1)'), '"\'=SUM(A1)"');
    assert.equal(csvCell('a"b'), '"a""b"');
  });
});
