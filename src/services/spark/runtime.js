import {
  createSparkEngineV2
} from './engineV2.js';

import {
  createDailyProgression
} from './dailyProgression.js';

const instances=new WeakMap();

export function sparkRuntime(db){
  let runtime=instances.get(db);

  if(!runtime){
    const engine=createSparkEngineV2(db);

    runtime={
      engine,
      daily:createDailyProgression(db,engine)
    };

    instances.set(db,runtime);
  }

  return runtime;
}
