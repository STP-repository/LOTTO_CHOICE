import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reviewWeekly,improveCoverage,coverageAudit,generateWeeklyPolicy,WEEKLY_VERSION} from '../src/core/weekly-improvement';
import {generateSelectedFive} from '../src/core/selected-five';
import type {Draw} from '../src/core/data';

const all:Draw[]=JSON.parse(readFileSync('public/data/full-history.json','utf8')).draws;
const draws=all.filter(d=>d.round<=1252),last=draws.at(-1)!;
const saved=generateSelectedFive(draws.slice(0,-1));
const settled={draw:last,replayed:false,tickets:saved.games};
test('전부 낙첨하면 19후보 비교·정확 확률 상승 정책만 채택하고 재실행은 동일하다',()=>{
 const original=structuredClone(settled);
 const first=reviewWeekly(draws,settled),review=first.state.reviews.at(-1)!;
 assert.deepEqual(settled,original);
 assert.equal(review.triggered,true);assert.equal(review.candidates.length,19);
 assert.equal(review.status,'applied');assert.ok(review.after.covered>review.before.covered);
 assert.equal(first.pack.version,WEEKLY_VERSION);assert.equal(first.pack.games.length,5);
 assert.notEqual(first.state.activePolicy.mode,'legacy');
 const rerun=reviewWeekly(draws,settled,first.state);
 assert.deepEqual(rerun,first);assert.equal(rerun.state.reviews.length,1);
 assert.equal(review.after.firstPrizeProbability,review.before.firstPrizeProbability);
 const priorHistory=draws.slice(0,-1),priorSaved=generateSelectedFive(priorHistory.slice(0,-1));
 const prior=reviewWeekly(priorHistory,{draw:priorHistory.at(-1)!,replayed:false,tickets:priorSaved.games});
 const used=new Set(prior.pack.games.flatMap(g=>g.numbers));
 const absent=Array.from({length:45},(_,i)=>i+1).filter(n=>!used.has(n));
 const losingDraw={...last,numbers:absent.slice(0,6),bonus:absent[6]};
 const second=reviewWeekly([...draws.slice(0,-1),losingDraw],{draw:losingDraw,replayed:false,tickets:prior.pack.games},prior.state);
 assert.equal(second.state.reviews.length,2);
 assert.ok(second.state.reviews[1].after.covered>=second.state.reviews[1].before.covered);
 assert.equal(second.state.reviews[1].triggered,true);assert.equal(second.state.reviews[1].status,'retained');
});
test('당첨 또는 사후재현이면 자동 교체하지 않고 기록하며 미래 상태·잘못된 기록을 거부한다',()=>{
 const tickets=settled.tickets.map((g,i)=>i===0?{...g,numbers:last.numbers}:g);
 const won=reviewWeekly(draws,{...settled,tickets});
 assert.equal(won.state.reviews[0].status,'won');assert.equal(won.state.reviews[0].candidates.length,0);
 const unverified=reviewWeekly(draws,{...settled,replayed:true});
 assert.equal(unverified.state.reviews[0].status,'unverified');
 assert.throws(()=>reviewWeekly(draws,{...settled,tickets:[]}),/5조합/);
 assert.throws(()=>reviewWeekly(draws,settled,{...won.state,reviews:[{...won.state.reviews[0],round:1253}]}),/미래/);
});
test('정확 확률 조정은 고정·제외수를 보존하며 통계 점수와 별개로 확률을 낮추지 않는다',()=>{
 const pack=generateSelectedFive(draws,1234,[3,11],[44]);
 const before=coverageAudit(pack.games.map(g=>g.numbers));
 const improved=improveCoverage(draws,pack.games.map(g=>g.numbers),[3,11],[44]);
 for(const ticket of improved.tickets){assert.ok(ticket.includes(3)&&ticket.includes(11));assert.ok(!ticket.includes(44));}
 assert.ok(coverageAudit(improved.tickets).covered>=before.covered);
 const policy={mode:'integrated' as const,repair:true};
 assert.deepEqual(generateWeeklyPolicy(draws,policy),generateWeeklyPolicy(draws,policy));
});
