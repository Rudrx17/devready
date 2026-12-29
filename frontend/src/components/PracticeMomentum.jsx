import { useState } from 'react';
import { Flame, Target } from 'lucide-react';

const GOAL_KEY = 'devready_weekly_goal';

function dayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getMomentum(sessions) {
  const valid = sessions.filter((s) => s.status !== 'IN_PROGRESS' && s.status !== 'TERMINATED');
  const activeDays = new Set(valid.map((s) => dayKey(new Date(s.started_at))));

  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (!activeDays.has(dayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let streak = 0;
  while (activeDays.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - 6);
  const weekRounds = valid.filter((s) => new Date(s.started_at) >= weekStart).length;

  return { streak, weekRounds };
}

export function PracticeMomentum({ sessions }) {
  const [goal, setGoal] = useState(() => {
    const saved = Number(localStorage.getItem(GOAL_KEY));
    return saved >= 1 && saved <= 10 ? saved : 3;
  });
  const { streak, weekRounds } = getMomentum(sessions);
  const pct = Math.min(100, Math.round((weekRounds / goal) * 100));

  function updateGoal(next) {
    setGoal(next);
    localStorage.setItem(GOAL_KEY, String(next));
  }

  return (
    <section className="dash-momentum" aria-label="Practice streak and weekly goal">
      <div className="dash-momentum-card">
        <span className="dash-momentum-icon streak"><Flame size={20} /></span>
        <div>
          <small>Current streak</small>
          <strong>{streak} {streak === 1 ? 'day' : 'days'}</strong>
          <p>{streak > 0 ? 'Keep practising daily to grow your streak.' : 'Finish a round today to start a streak.'}</p>
        </div>
      </div>
      <div className="dash-momentum-card">
        <span className="dash-momentum-icon goal"><Target size={20} /></span>
        <div className="dash-goal-body">
          <div className="dash-goal-head">
            <small>Weekly goal</small>
            <label>Target
              <select aria-label="Weekly round goal" value={goal} onChange={(e) => updateGoal(Number(e.target.value))}>
                {[1, 2, 3, 5, 7, 10].map((n) => <option key={n} value={n}>{n} / wk</option>)}
              </select>
            </label>
          </div>
          <strong>{weekRounds} / {goal} rounds</strong>
          <progress className="dr-progress" aria-label="Weekly goal progress" value={pct} max={100} />
        </div>
      </div>
    </section>
  );
}
