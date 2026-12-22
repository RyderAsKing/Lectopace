import { useState } from 'react';
import { STEP, isStretch, suggestGoal } from '../core/training';
import { goHome, useApp } from './app';
import { GoalStepper } from './parts';

export function Goal() {
  const { settings, set } = useApp();
  const { pace } = settings;
  const open = !!settings.goal && settings.goal > pace; // changing a goal that is still ahead
  const [goal, setGoal] = useState(() => (open ? settings.goal! : suggestGoal(pace)));
  const reads = Math.ceil((goal - pace) / STEP);
  return (
    <div className="center in"><div className="col mid goal">
      <h1>How fast do you want to read?</h1>
      <GoalStepper goal={goal} pace={pace} onGoal={setGoal} />
      <p>{reads > 0 ? isStretch(goal, pace) ? `That’s a big jump from ${pace}. This far up, most people start to miss things.` : `You’re at ${pace} now. Each read you understand adds ${STEP}, so this takes at least ${reads} good ${reads === 1 ? 'read' : 'reads'}.` : `You’re already at ${pace}, the fastest pace here.`}</p>
      <button type="button" className="go" onClick={() => { set({ goal, from: open ? Math.min(settings.from, pace) : pace }); goHome(); }}>{settings.goal ? 'Save my goal' : 'Start training'}</button>
      <button type="button" className="quiet" onClick={goHome}>Not now</button>
    </div></div>
  );
}
