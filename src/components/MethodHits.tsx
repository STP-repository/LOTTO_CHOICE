import './MethodHits.css';
import {useEffect,useState} from 'react';
import {METHOD_IDS,METHOD_NAMES} from '../core/method-five';
import {MIXED_DISPLAY_ORDER,MIXED_EXTRA_NAMES} from '../core/top-two-portfolio';
import type {MethodHits} from '../services/method-five';
import integratedBacktest from './integrated-backtest.json';
import seedBacktest from './seed-backtest-100.json';
import {comparisonResults,SAVED_EVENT} from '../services/saved-numbers';
import type {Draw} from '../core/data';

const tunedName='조정 빈도 가중 필터';
const integratedName='A~H 통합 공식';

export function MethodHitsTable({hits,mode,indices}:{hits:MethodHits;mode:string;indices?:number[]}) {
 const hitRows=hits.totals[mode];
 const shown=hitRows.map((ranks,i)=>({ranks,i})).filter(({i})=>!indices||indices.includes(i));
 const base=METHOD_IDS.map(id=>METHOD_NAMES[id]);
 const names=[...base,...MIXED_EXTRA_NAMES];
 const labels=mode==='frequency-filter'?Array(hitRows.length).fill(tunedName):mode==='five'?base:mode==='mixed'?MIXED_DISPLAY_ORDER.map(i=>names[i]):Array(10).fill('45개 번호 분산');
 const hitTotals=[0,1,2,3,4].map(i=>shown.reduce((sum,{ranks})=>sum+ranks[i],0));
 return <section className="panel method-hits"><h2>추천 방식별 과거 당첨 횟수</h2>
 <p>{mode==='frequency-filter'&&'회차별 기준 조합 · '}제{hits.first}~{hits.last}회 · {hits.rounds.toLocaleString()}회 · 매회 {hitRows.length}조합을 추첨 직전 데이터로 다시 생성해 대조했습니다.{indices&&' 선택한 방식의 실적만 표시합니다.'}</p>
 <table className="method-hits-table"><thead><tr><th>추천 방식</th>{[1,2,3,4,5].map(rank=><th key={rank}>{rank}등</th>)}<th scope="col">합계</th></tr></thead><tbody>
 {shown.map(({ranks,i})=><tr key={i}><th scope="row">{String.fromCharCode((mode==='frequency-filter'?70:65)+i)} · {labels[i]}</th>{ranks.map((n,j)=><td key={j}>{n}</td>)}<td>{ranks.reduce((a,b)=>a+b,0)}장</td></tr>)}
 <tr><th>합계</th>{hitTotals.map((n,i)=><td key={i}>{n}</td>)}<td>{hitTotals.reduce((a,b)=>a+b,0)}장</td></tr>
 </tbody></table></section>;
}

const markovName='마르코프·몬테카를로·이론분포';
const recommendationGroups=[
 {firstSlot:65},
 {firstSlot:70},
];

export function IntegratedBacktest() {
 const recent=seedBacktest;
 const {best}=recent;
 const {first,last,rows}=integratedBacktest;
 const percent=(value:number)=>(100*value).toFixed(2)+'%';
 return <section className="panel method-hits weekly-check"><h2>최근 100회 · 번호대 분산 조건 비교</h2>
  <p>제{recent.first}~{recent.last}회 · 매회 시드별 A~J 10조합 · 공식별 시뮬레이션 {recent.simulations.toLocaleString()}회 · 최대 {recent.generations}세대</p>
  <table className="method-hits-table seed-hits-table"><thead><tr><th scope="col">시드</th>{[1,2,3,4,5].map(rank=><th scope="col" key={rank}>{rank}등</th>)}<th scope="col">합계</th><th scope="col">당첨 회차</th></tr></thead>
   <tbody>{recent.rows.map(row=><tr key={row.label}><th scope="row">{row.label}</th>{row.ranks.map((count,i)=><td key={i}>{count}</td>)}
    <td>{row.ranks.reduce((sum,count)=>sum+count,0)}장</td><td>{row.winRounds}회</td></tr>)}</tbody></table>
  <div className="weekly-check-draw"><div><p>최고 3등 · 제{best.round}회 메인 {best.slot}조합 · 본번호 {best.matched.length}개 일치</p>
   <WeeklyNumbers numbers={best.numbers} matched={best.matched}/></div></div>
  <p>당시 확정된 이력으로 다시 생성한 결과입니다. 새 시드는 회차당 한 번을 비교했습니다.</p>
  <p>변경 후에는 직전 본번호에서 3개 이상 나온 번호대가 다시 3개 이상 들어가는 조합을 A~E 중 최대 한 장으로 제한했습니다.</p>
  <details><summary>이전 F~J 통합 공식 검증</summary>
  <p>제{first}~{last}회 · 매회 직전까지 확정된 기록 사용 · 검증용 추첨 10만 회·최대 100세대</p>
  <table className="method-hits-table"><thead><tr><th scope="col">비교 방식</th><th scope="col">평균 일치</th><th scope="col">조합 당첨률</th><th scope="col">세트 당첨률</th></tr></thead>
   <tbody>{rows.map(row=><tr key={row.label}><th scope="row">{row.label}</th><td>{row.mean.toFixed(3)}개</td>
    <td>{percent(row.ticketRate)}</td><td>{percent(row.setRate)}</td></tr>)}</tbody></table>
  <p>당첨 기준은 5등 이상입니다. 세트 당첨률은 5조합 중 한 장 이상 당첨된 비율입니다. 무작위는 회차당 1,000세트를 비교했습니다.</p>
  </details>
 </section>;
}

function WeeklyNumbers({numbers,matched=[],bonus}:{numbers:readonly number[];matched?:readonly number[];bonus?:number}) {
 return <div className="weekly-check-numbers">{numbers.map(number=>{
  const label=matched.includes(number)?'본번호 일치':number===bonus?'보너스':'';
  const style=matched.includes(number)?' is-match':number===bonus?' is-bonus':'';
  return <span key={number} className={'weekly-check-ball'+style} aria-label={label?number+'번 '+label:undefined}>{String(number).padStart(2,'0')}</span>;
 })}</div>;
}

export function SelectedHistory({data}:{data?:import('../services/method-five').SelectedFiveData}) {
 if(!data)return null;
 const rows=data.history.rows;
 return <section className="panel method-hits"><h2>전환 전 다섯 방식 · 최근 10회 사후 재현</h2>
  <p>제{rows[0]?.draw.round}~{rows.at(-1)?.draw.round}회 · 매회 5조합 · 과거 결과로 선택한 설정의 사후 재현입니다.</p>
  <table className="method-hits-table"><thead><tr><th>추천 방식</th>{[1,2,3,4,5].map(rank=><th key={rank}>{rank}등</th>)}</tr></thead>
   <tbody>{data.history.totals.map((ranks,i)=><tr key={i}><th scope="row">{String.fromCharCode(65+i)} · {rows[0]?.tickets[i]?.label??'과거 방식'}</th>
    {ranks.map((count,j)=><td key={j}>{count}</td>)}</tr>)}</tbody></table>
  <p>추첨 전에 저장한 추천의 실제 결과는 최근 당첨 결과에서 별도로 표시합니다.</p>
 </section>;
}

export default function DashboardMethodHits({signature,draws=[]}:{signature:string;draws?:Draw[]}) {
 const [hits,setHits]=useState<MethodHits|null>(null);
 const [error,setError]=useState('');
 const [tab,setTab]=useState<'mine'|'latest'|'upcoming'|'history'|'weekly'>('mine');
 const [selectionVersion,setSelectionVersion]=useState(0),[comparisonRound,setComparisonRound]=useState(0);
 useEffect(()=>{const refresh=()=>setSelectionVersion(v=>v+1);window.addEventListener(SAVED_EVENT,refresh);window.addEventListener('storage',refresh);
  return()=>{window.removeEventListener(SAVED_EVENT,refresh);window.removeEventListener('storage',refresh);};},[]);
 void selectionVersion;
 const personal=comparisonResults(draws),personalRounds=[...new Set(personal.map(row=>row.round))].sort((a,b)=>b-a);
 const shownRound=personalRounds.includes(comparisonRound)?comparisonRound:personalRounds[0];
 const personalRows=personal.filter(row=>row.round===shownRound),personalDraw=personalRows[0]?.draw;
 useEffect(()=>{
  const controller=new AbortController();
  const refresh=()=>fetch(import.meta.env.BASE_URL+'data/method-hits.json',{cache:'no-store',signal:controller.signal})
   .then(response=>{if(!response.ok)throw Error('당첨 자료 응답 오류');return response.json() as Promise<MethodHits>;})
   .then(value=>{setHits(value);setError('');}).catch(()=>{if(!controller.signal.aborted)setError('당첨 자료를 갱신하지 못했습니다.');});
  void refresh();
  const timer=setInterval(()=>{if(document.visibilityState==='visible')void refresh();},60_000);
  return ()=>{controller.abort();clearInterval(timer);};
 },[signature]);
 const data=hits?.signature===signature?hits.selected:undefined;
 const latest=data?.latest;
 const upcoming=data?.upcoming;
 const actualBest=data?.archive.flatMap(row=>row.tickets.filter(ticket=>ticket.rank).map(ticket=>ticket.rank!)).sort((a,b)=>a-b)[0];
 return <div className="weekly-check">
  <div className="segmented" role="group" aria-label="추천 당첨 내역">
   <button type="button" className={tab==='mine'?'selected':''} aria-pressed={tab==='mine'} onClick={()=>setTab('mine')}>내 선택 번호</button>
   <button type="button" className={tab==='latest'?'selected':''} aria-pressed={tab==='latest'} onClick={()=>setTab('latest')}>메인 당첨 결과</button>
   <button type="button" className={tab==='upcoming'?'selected':''} aria-pressed={tab==='upcoming'} onClick={()=>setTab('upcoming')}>이번 주 추천번호</button>
   <button type="button" className={tab==='history'?'selected':''} aria-pressed={tab==='history'} onClick={()=>setTab('history')}>과거 당첨 횟수</button>
   <button type="button" className={tab==='weekly'?'selected':''} aria-pressed={tab==='weekly'} onClick={()=>setTab('weekly')}>매주 개선 기록</button>
  </div>
  {tab==='mine'?<section className="panel method-hits"><h2>내가 선택한 번호 · 당첨 대조</h2>
   {!personalRows.length?<p>아직 선택한 대조 번호가 없습니다. 추천번호 생성에서 메인 또는 새 시드를 받은 뒤 ‘당첨 대조에 사용’을 눌러 주세요.</p>:<>
    <label>대조 회차 <select aria-label="내 선택 번호 대조 회차" value={shownRound} onChange={e=>setComparisonRound(Number(e.target.value))}>{personalRounds.map(round=><option key={round} value={round}>제{round}회</option>)}</select></label>
    <p>{personalDraw?'추첨 결과 확정 · 선택했던 번호 그대로 대조':'추첨 대기 · 당첨번호가 반영되면 자동 대조'} · {personalRows.length}조합 선택</p>
    {personalDraw&&<div className="weekly-check-draw"><div><p>실제 당첨번호</p><WeeklyNumbers numbers={personalDraw.numbers} matched={personalDraw.numbers}/></div><div><p>보너스</p><WeeklyNumbers numbers={[personalDraw.bonus]} bonus={personalDraw.bonus}/></div></div>}
    <div className="weekly-check-groups"><section><ul>{personalRows.map((row,i)=><li key={row.id}>
     <div className="selected-ticket-label"><strong>{i+1}</strong> {row.method}</div>
     <WeeklyNumbers numbers={row.numbers} matched={row.result?.matched} bonus={row.draw?.bonus}/>
     <span className="weekly-check-result">{row.result?row.result.matched.length+'개 일치 · '+(row.result.rank?row.result.rank+'등':'낙첨'):'추첨 대기'}</span>
     <small>선택 {new Date(row.comparisonSelectedAt!).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})}</small>
    </li>)}</ul></section></div>
   </>}
   <p>선택 번호는 현재 사용자·브라우저에 저장됩니다. 새 시드를 생성해도 직접 다시 선택하기 전에는 바뀌지 않습니다.</p>
   <p className="muted">개인 선택 결과와 공통 메인 추천의 결과는 구분합니다. ‘매주 개선 기록’은 공통 메인 5조합을 평가한 기록입니다.</p>
  </section>:!data?<section className="panel method-hits"><p role="status">{error||'다섯 방식의 최신 추천·당첨 자료를 불러오는 중…'}</p></section>
   :tab==='weekly'?<section className="panel method-hits"><h2>매주 개선 기록</h2>
    <p>추첨 전 저장한 메인 5조합을 평가합니다. 모두 낙첨하면 후보를 비교하고, 같은 5장의 최소 한 장 5등 이상 정확 확률이 증가할 때만 변경합니다.</p>
    {!data.weekly?<p>주간 평가 기록이 아직 없습니다.</p>:data.weekly.reviews.slice().reverse().map(review=><article key={review.round}>
     <h3>제{review.round}회 평가 → 제{review.targetRound}회 추천</h3>
     <p><strong>{review.status==='applied'?'개선 적용':review.status==='retained'?'비교 후 유지':review.status==='won'?'당첨 · 정책 유지':'저장 기록 미확인'}</strong> · {review.reason}</p>
     <p>실제 일치 개수: {review.actualMatches.join(' · ')}개 · 후보 {review.candidates.length}개</p>
     <p>최소 한 장 5등 이상: {(review.before.probability*100).toFixed(4)}% → {(review.after.probability*100).toFixed(4)}%</p>
     <p>5장 커버 번호: {review.before.coveredNumbers}개 → {review.after.coveredNumbers}개 · 1등 확률 {(review.after.firstPrizeProbability*100).toFixed(7)}%</p>
     {review.candidates.length>0&&<details><summary>후보별 검증 내역</summary><table className="method-hits-table"><thead><tr><th>후보 정책</th><th>5등 이상 최소 한 장</th><th>커버 번호</th></tr></thead><tbody>{review.candidates.map((c,i)=><tr key={i}><td>{c.name}</td><td>{(c.coverage.probability*100).toFixed(4)}%</td><td>{c.coverage.coveredNumbers}</td></tr>)}</tbody></table></details>}
    </article>)}
    <p>예측력이 개선됐다는 뜻이 아닙니다. 정확한 조합 구조 확률만 비교하며, 검증된 개선이 없으면 변경하지 않습니다.</p>
   </section>:tab==='history'?<SelectedHistory data={data}/>
   :tab==='upcoming'&&upcoming?<section className="panel method-hits"><h2>제{upcoming.targetRound}회 메인 추천 5조합</h2>
    <p>제{upcoming.lastRound}회까지 반영 · 시드 {upcoming.seed}</p>
    {data.weekly&&<p>주간 채택 정책: {upcoming.games[0]?.label.replace(/ · 공동 선정 \d+$/,'')}{data.weekly.activePolicy.repair?' · 정확 확률에 따른 중복 조정':''} · 평가 근거는 ‘매주 개선 기록’에서 확인하세요.</p>}
    <div className="weekly-check-groups"><section><ul>{upcoming.games.map(game=><li key={game.slot}>
     <div className="selected-ticket-label"><strong>{game.slot}</strong> {game.label}</div><WeeklyNumbers numbers={game.numbers}/>
    </li>)}</ul></section></div>
   </section>:latest?<div className="weekly-result-grid"><section className="panel method-hits">
    <h2>제{latest.draw.round}회 당첨 결과</h2>
    <p>{latest.draw.date} · {latest.replayed?'현재 다섯 방식으로 사후 재현':'추첨 전에 저장한 메인 추천'}</p>
    <div className="weekly-check-draw"><div><p>실제 당첨번호</p><WeeklyNumbers numbers={latest.draw.numbers} matched={latest.draw.numbers}/></div>
     <div><p>보너스</p><WeeklyNumbers numbers={[latest.draw.bonus]} bonus={latest.draw.bonus}/></div></div>
    <p><span className="weekly-check-key is-match">본번호 일치</span> <span className="weekly-check-key is-bonus">보너스 일치</span> · 5조합 중 {latest.tickets.filter(ticket=>ticket.rank).length}장 당첨</p>
    <div className="weekly-check-groups"><section><ul>{latest.tickets.map(ticket=><li key={ticket.slot}>
     <div className="selected-ticket-label"><strong>{ticket.slot}</strong> {ticket.label}</div>
     <WeeklyNumbers numbers={ticket.numbers} matched={ticket.matched} bonus={latest.draw.bonus}/>
     <span className="weekly-check-result">{ticket.matched.length}개 일치 · {ticket.rank?ticket.rank+'등':'낙첨'}</span>
    </li>)}</ul></section></div>
    <p>갱신 {new Date(data.updatedAt).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})}</p>
   </section><aside className="panel method-hits selected-best">
    <h2>최근 10회 최고 등수</h2>
    <p>과거 재현 · 제{data.history.rows[0]?.draw.round}~{data.history.rows.at(-1)?.draw.round}회</p>
    <strong className="selected-best-rank">{data.history.best?data.history.best.rank+'등':'당첨 없음'}</strong>
    {data.history.best&&<p>제{data.history.best.round}회 · {data.history.best.slot}조합</p>}
    <p>과거 결과를 보고 설정을 선택한 재현 기록입니다.</p>
    <hr/><p>추첨 전 저장 추천 최고</p><strong>{actualBest?actualBest+'등':'아직 당첨 없음'}</strong>
   </aside></div>:null}
  {error&&data&&<p role="status">{error} 마지막으로 받은 자료를 표시합니다.</p>}
 </div>;
}
