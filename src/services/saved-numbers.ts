import {personalStorage} from './profiles';
import {ticketDrawDate,checkGame} from '../core/ticket';
import type {Draw} from '../core/data';
export interface SavedNumbers {id:string;createdAt:string;round:number;method:string;numbers:number[];comparisonSelectedAt?:string;comparisonOrder?:number;analysis?:{signature:string;settingsVersion:string;seed:number;budget:number;count:number;path:string;lastRound:number;targetRound:number;generatedAt:string;lastDrawDate:string}}
const KEY='lotto-best-choice:saved-numbers:v1';
export const SAVED_EVENT='lotto-saved-numbers-changed';
export function readSavedNumbers():SavedNumbers[]{try{const rows:unknown=JSON.parse(personalStorage.getItem(KEY)||'[]');if(!Array.isArray(rows))return [];return rows.filter((r):r is SavedNumbers=>!!r&&typeof r.id==='string'&&typeof r.createdAt==='string'&&Number.isFinite(Date.parse(r.createdAt))&&Number.isInteger(r.round)&&r.round>0&&typeof r.method==='string'&&Array.isArray(r.numbers)&&r.numbers.length===6&&new Set(r.numbers).size===6&&r.numbers.every((n:number)=>Number.isInteger(n)&&n>=1&&n<=45)).slice(0,200);}catch{return [];}}
function persist(rows:SavedNumbers[]){try{personalStorage.setItem(KEY,JSON.stringify(rows));window.dispatchEvent(new Event(SAVED_EVENT));}catch{throw new Error('브라우저 저장 공간을 사용할 수 없습니다. 번호를 복사해 보관해 주세요.');}}
export function saveSelectedNumbers(games:number[][],round:number,method:string,analysis?:SavedNumbers['analysis']){
  if(!games.length)throw new Error('저장할 조합을 먼저 선택해 주세요.');
  if(!Number.isInteger(round)||round<1||games.some(ns=>ns.length!==6||new Set(ns).size!==6||ns.some(n=>!Number.isInteger(n)||n<1||n>45)))throw new Error('올바른 번호 조합이 아닙니다.');
  const old=readSavedNumbers(),next=[...old];let added=0;
  for(const ns of games){const numbers=[...ns].sort((a,b)=>a-b);if(next.some(r=>r.round===round&&r.method===method&&r.numbers.join()===numbers.join()))continue;next.unshift({id:crypto.randomUUID(),createdAt:new Date().toISOString(),round,method,numbers,...(analysis?{analysis}:{} )});added++;}
  if(next.length>200)throw new Error('최대 200조합까지 저장할 수 있습니다. 저장 목록에서 일부 번호를 삭제해 주세요.');
  persist(next);return added;
}
export function removeSavedNumbers(id:string){persist(readSavedNumbers().filter(r=>r.id!==id));}

export function readComparisonNumbers(){return readSavedNumbers().filter(row=>typeof row.comparisonSelectedAt==='string'&&
 Number.isFinite(Date.parse(row.comparisonSelectedAt))&&Date.parse(row.comparisonSelectedAt)<Date.parse(ticketDrawDate(row.round)+'T20:35:00+09:00'))
 .sort((a,b)=>b.round-a.round||(a.comparisonOrder??0)-(b.comparisonOrder??0));}
/** Only explicit selection changes the active comparison set; generating another seed never does. */
export function selectComparisonNumbers(games:number[][],round:number,method:string,analysis:SavedNumbers['analysis'],now=new Date()){
 if(!games.length||games.length>5||new Set(games.map(t=>[...t].sort((a,b)=>a-b).join(','))).size!==games.length)throw Error('대조할 서로 다른 1~5조합을 선택해 주세요.');
 if(!analysis||analysis.targetRound!==round||analysis.lastRound>=round||!Number.isInteger(analysis.seed))throw Error('추천 회차와 시드 정보가 일치하지 않습니다.');
 if(!Number.isFinite(now.getTime())||now.getTime()>=Date.parse(ticketDrawDate(round)+'T20:35:00+09:00'))throw Error('추첨 시작 시각 이후에는 해당 회차 대조 번호를 바꿀 수 없습니다.');
 saveSelectedNumbers(games,round,method,analysis);
 const keys=new Map(games.map((t,i)=>[[...t].sort((a,b)=>a-b).join(','),i])),selectedAt=now.toISOString();
 const next=readSavedNumbers().map(row=>{
  if(row.round!==round)return row;
  const {comparisonSelectedAt:oldSelection,comparisonOrder:oldOrder,...rest}=row;
  void oldSelection;void oldOrder;
  return row.method===method&&keys.has(row.numbers.join(','))?{...rest,comparisonSelectedAt:selectedAt,comparisonOrder:keys.get(row.numbers.join(','))}:rest;
 });
 persist(next);return games.length;
}
export function comparisonResults(draws:Draw[]){
 return readComparisonNumbers().map(row=>{
  const draw=draws.find(d=>d.round===row.round);
  return {...row,draw:draw??null,result:draw?checkGame(row.numbers,draw):null};
 });
}
