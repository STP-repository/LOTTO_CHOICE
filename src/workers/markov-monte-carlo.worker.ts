import type {Draw} from '../core/data';
import {generateSelectedFive,selectedIdentity} from '../core/selected-five';
import {improveCoverage,WEEKLY_VERSION,type WeeklyPack} from '../core/weekly-improvement';
import {shape} from '../core/advanced-model';

interface Request {
  history: Draw[];
  seed: number;
  fixed: number[];
  excluded: number[];
  avoid: string[];
  coverage?:boolean;
}

self.onmessage = ({data}: MessageEvent<Request>) => {
  try {
    const {history, seed, fixed, excluded, avoid} = data;
    let nextSeed=seed;
    for(let attempt=0;attempt<3;attempt++){
      const pack:WeeklyPack=generateSelectedFive(history,nextSeed,fixed,excluded);
      if(data.coverage){
       const improved=improveCoverage(history,pack.games.map(g=>g.numbers),fixed,excluded);
       pack.version=WEEKLY_VERSION;
       pack.games=pack.games.map((g,i)=>({...g,numbers:improved.tickets[i],label:g.label+' · 새 시드 조정',
        explanation:'별도 시드에서 추출한 번호에 최소 한 장 5등 이상 정확 확률을 높이는 중복 조정을 적용했습니다. 주간 메인과 별도입니다.',...shape(improved.tickets[i],history.at(-1)!.numbers)}));
      }
      if(!avoid.includes(selectedIdentity(pack))){self.postMessage(pack);return;}
      nextSeed=crypto.getRandomValues(new Uint32Array(1))[0];
    }
    throw Error('다른 조합을 찾지 못했습니다. 고정수나 제외수를 조정하거나 다시 시도해 주세요.');
  } catch (error) {
    self.postMessage({error: error instanceof Error ? error.message : String(error)});
  }
};
