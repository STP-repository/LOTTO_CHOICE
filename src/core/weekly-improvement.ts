import {dataSignature,shape} from './advanced-model';
import {evidenceModel,evaluateEvidence} from './evidence';
import {portfolioCoverage} from './portfolio-coverage';
import {rankedRecommendations,type Mode} from './recommend';
import {generateSelectedFive} from './selected-five';
import {methodSeed} from './method-five';
import {checkGame} from './ticket';
import {validCombination} from './combination-groups';
import {validateDraws,type Draw} from './data';

export const WEEKLY_VERSION='weekly-exact-coverage-v1';
export const REVIEW_MODES=[
 ['integrated','복합 통계'],['all','전체 빈도'],['recent','최근 100회 빈도'],
 ['overdue','미출현 기간'],['pairs','동반 출현'],['odd','홀짝 분포'],
 ['ranges','구간 분포'],['consecutive','연속번호 분포'],['overlap','직전 중복 분포'],
] as const;
export interface WeeklyPolicy {mode:typeof REVIEW_MODES[number][0]|'legacy';repair:boolean}
type LegacyPack=ReturnType<typeof generateSelectedFive>;
export type WeeklyPack=Omit<LegacyPack,'games'>&{games:(Omit<LegacyPack['games'][number],'method'|'label'|'explanation'>&{method:string;label:string;explanation:string})[]};
export interface SettledFive {draw:Draw;replayed:boolean;tickets:{slot:string;numbers:number[]}[]}
export interface CoverageAudit {covered:number;probability:number;firstPrizeProbability:number;coveredNumbers:number;maxNumberUses:number;maxPairOverlap:number}
export interface ReviewCandidate {policy:WeeklyPolicy;name:string;coverage:CoverageAudit;changes:number}
export interface WeeklyReview {
 round:number;targetRound:number;status:'applied'|'retained'|'won'|'unverified';triggered:boolean;
 reason:string;beforePolicy:WeeklyPolicy;activePolicy:WeeklyPolicy;before:CoverageAudit;after:CoverageAudit;
 actualMatches:number[];actualRanks:(number|null)[];candidates:ReviewCandidate[];
}
export interface WeeklyState {version:string;signature:string;activePolicy:WeeklyPolicy;reviews:WeeklyReview[]}
export function coverageAudit(tickets:number[][]):CoverageAudit {
 const exact=portfolioCoverage(tickets),counts=Array.from({length:45},(_,i)=>tickets.filter(t=>t.includes(i+1)).length);
 return {covered:exact.covered,probability:exact.probability,firstPrizeProbability:exact.firstPrizeProbability,
  coveredNumbers:counts.filter(Boolean).length,maxNumberUses:Math.max(...counts),
  maxPairOverlap:Math.max(0,...tickets.flatMap((t,i)=>tickets.slice(i+1).map(u=>t.filter(n=>u.includes(n)).length)))};
}
/** Deterministic, strictly increasing exact coverage. Never removes a user-fixed number. */
export function improveCoverage(history:Draw[],input:number[][],fixed:number[]=[],excluded:number[]=[]){
 let tickets=input.map(t=>[...t]),covered=portfolioCoverage(tickets).covered,changes=0;
 const evidence=evidenceModel(history);
 while(true){
  const used=new Set(tickets.flat()),unused=Array.from({length:45},(_,i)=>i+1).filter(n=>!used.has(n)&&!excluded.includes(n));
  if(!unused.length)break;
  const currentScores=tickets.map(t=>evaluateEvidence(t,evidence).rating),scoreTotal=currentScores.reduce((a,b)=>a+b,0);
  let best:{tickets:number[][];covered:number;score:number}|undefined;
  for(let i=0;i<tickets.length;i++)for(let j=0;j<6;j++){
   const old=tickets[i][j];if(fixed.includes(old)||tickets.flat().filter(n=>n===old).length<2)continue;
   // Every unused replacement has the same membership pattern and exact coverage.
   const representative=tickets.map((t,k)=>k===i?t.map((n,p)=>p===j?unused[0]:n).sort((a,b)=>a-b):t);
   const next=portfolioCoverage(representative).covered;if(next<=covered)continue;
   for(const number of unused){
    const candidate=tickets.map((t,k)=>k===i?t.map((n,p)=>p===j?number:n).sort((a,b)=>a-b):t);
    const score=scoreTotal-currentScores[i]+evaluateEvidence(candidate[i],evidence).rating;
    if(!best||next>best.covered||next===best.covered&&score>best.score)best={tickets:candidate,covered:next,score};
   }
  }
  if(!best)break;
  tickets=best.tickets;covered=best.covered;changes++;
 }
 return {tickets,changes};
}
export function generateWeeklyPolicy(history:Draw[],policy:WeeklyPolicy):WeeklyPack {
 const legacy=policy.mode==='legacy'?generateSelectedFive(history):undefined;
 const raw=legacy?legacy.games.map(g=>g.numbers):rankedRecommendations(history,policy.mode as Mode,5).map(g=>g.numbers);
 const selected=policy.repair?improveCoverage(history,raw).tickets:raw;
 const name=policy.mode==='legacy'?'기존 다섯 방식':REVIEW_MODES.find(([mode])=>mode===policy.mode)![1];
 return {version:WEEKLY_VERSION,lastRound:history.at(-1)!.round,targetRound:history.at(-1)!.round+1,
  seed:methodSeed(history.at(-1)!.round+1),games:selected.map((numbers,i)=>({
   slot:String.fromCharCode(65+i),method:policy.mode,label:legacy&&!policy.repair?legacy.games[i].label:name+' · 공동 선정 '+(i+1),
   explanation:policy.repair?'통계 점수 후보에서 5장 전체의 최소 한 장 5등 이상 정확 확률이 증가하는 번호 교체만 적용합니다.':legacy?legacy.games[i].explanation:'전체 조합을 기존 통계 점수로 평가한 상위 조합입니다.',
   numbers,...shape(numbers,history.at(-1)!.numbers),
  }))};
}
/** No target result is used to generate candidates; it only triggers review of the next round. */
export function reviewWeekly(historyInput:Draw[],settled:SettledFive,previous?:WeeklyState){
 const history=validateDraws(historyInput),last=history.at(-1)!;
 if(settled.draw.round!==last.round||JSON.stringify(settled.draw)!==JSON.stringify(last)||settled.tickets.length!==5)throw Error('주간 평가 회차·당첨 데이터·5조합 기록이 일치하지 않습니다.');
 if(settled.tickets.some(t=>!validCombination(t.numbers))||new Set(settled.tickets.map(t=>t.numbers.join(','))).size!==5)throw Error('주간 평가에는 서로 다른 유효한 5조합이 필요합니다.');
 if(previous?.reviews.some(r=>r.round>last.round))throw Error('미래 회차의 개선 기록을 과거 추천에 사용할 수 없습니다.');
 if(previous?.version===WEEKLY_VERSION&&previous.signature===dataSignature(history)&&previous.reviews.some(r=>r.round===last.round)){
  return {pack:generateWeeklyPolicy(history,previous.activePolicy),state:previous};
 }
 const beforePolicy=previous?.activePolicy??{mode:'legacy',repair:false};
 let pack=generateWeeklyPolicy(history,beforePolicy),before=coverageAudit(pack.games.map(g=>g.numbers));
 const actual=settled.tickets.map(t=>checkGame(t.numbers,last));
 const failed=!settled.replayed&&actual.every(t=>t.rank===null);
 let activePolicy=beforePolicy;
 const candidates:ReviewCandidate[]=[];
 let reason=settled.replayed?'추첨 전 저장한 5조합이 없어 실패 기반 자동 변경을 실행하지 않았습니다.':'5등 이상 당첨 조합이 있어 평가만 기록하고 현재 정책을 유지했습니다.';
 let status:WeeklyReview['status']=settled.replayed?'unverified':'won';
 if(failed){
  const choices:WeeklyPolicy[]=[...REVIEW_MODES.flatMap(([mode])=>[{mode,repair:false},{mode,repair:true}]),{mode:'legacy',repair:true}];
  let best=before.covered;
  for(const policy of choices){
   const candidate=generateWeeklyPolicy(history,policy),coverage=coverageAudit(candidate.games.map(g=>g.numbers));
   const raw=policy.repair?generateWeeklyPolicy(history,{...policy,repair:false}):candidate;
   const label=policy.mode==='legacy'?'기존 다섯 방식':REVIEW_MODES.find(([mode])=>mode===policy.mode)![1];
   candidates.push({policy,name:label+(policy.repair?' · 확률구조 조정':''),coverage,
    changes:policy.repair?candidate.games.filter((g,i)=>g.numbers.join(',')!==raw.games[i].numbers.join(',')).length:0});
   if(coverage.covered>best){best=coverage.covered;pack=candidate;activePolicy=policy;}
  }
  status=best>before.covered?'applied':'retained';
  reason=status==='applied'?'5장 모두 낙첨하여 19개 후보를 비교했습니다. 최소 한 장 5등 이상 정확 확률이 기존보다 높은 정책만 채택했습니다.':'5장 모두 낙첨하여 19개 후보를 비교했지만 기존보다 정확 확률이 높은 후보가 없어 유지했습니다.';
 }
 const review:WeeklyReview={round:last.round,targetRound:last.round+1,status,triggered:failed,reason,beforePolicy,activePolicy,
  before,after:coverageAudit(pack.games.map(g=>g.numbers)),actualMatches:actual.map(t=>t.matched.length),actualRanks:actual.map(t=>t.rank),candidates};
 const reviews=[...(previous?.reviews??[]).filter(r=>r.round!==last.round),review].sort((a,b)=>a.round-b.round);
 return {pack,state:{version:WEEKLY_VERSION,signature:dataSignature(history),activePolicy,reviews} satisfies WeeklyState};
}
