export function LevelChart({ answers, selected, select }) {
  const values = [answers[0].level_before, ...answers.map(a => a.level_after)];
  const live = answers.find(a => a.phase === 'LIVE');
  const x = i => 58 + i * 608 / (values.length - 1);
  const y = value => 148 - (value - 1) * 62;
  const points = values.map((v, i) => x(i) + ',' + y(v)).join(' ');
  const current = answers[selected];
  return <section className="an-panel"><header><h2>Difficulty path</h2><span>Level 1–3</span></header>
    <p className="an-sub">The line follows the recorded level after each answer. Calibration sets the starting estimate.</p>
    <svg viewBox="0 0 700 184" role="group" aria-label="Difficulty level by answer. Click a point or use the selector below to inspect an answer.">
      {[1,2,3].map(v => <g key={v}><line x1="58" x2="666" y1={y(v)} y2={y(v)} stroke="#dfdce8" strokeDasharray="4 5"/>
        <text x="44" y={y(v)+4} textAnchor="end">{v}</text></g>)}
      <polygon points={'58,148 '+points+' 666,148'} fill="#7960d4" opacity=".11"/>
      {live && <line x1={x(live.seq-1)} x2={x(live.seq-1)} y1="22" y2="148" stroke="#82789e" strokeDasharray="4 5"/>}
      <polyline points={points} fill="none" stroke="#7454cc" strokeWidth="3.5" strokeLinejoin="round"/>
      {answers.map((a, i) => <g key={a.seq} className="an-point" role="button" tabIndex={0}
        aria-label={'Inspect question '+a.seq+': '+a.topic+', '+(a.is_correct?'correct':'incorrect')}
        aria-pressed={a.seq===current.seq}
        onClick={()=>select(i)}
        onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(i);}}}>
        <circle cx={x(a.seq)} cy={y(a.level_after)} r="14" fill="transparent"/>
        <circle className="an-dot" cx={x(a.seq)} cy={y(a.level_after)} r={a.seq===current.seq?6:3.5} fill="#6346bb" stroke="white" strokeWidth="1.5"/>
      </g>)}
      <text x="58" y="176">Start</text><text x="666" y="176" textAnchor="end">Question {answers.length}</text>
    </svg>
    <label className="an-inspect">Inspect answer <select value={selected} onChange={e=>select(Number(e.target.value))}>{answers.map((a,i)=><option key={a.seq} value={i}>Question {a.seq}</option>)}</select></label>
    <div className="an-chart-detail"><strong>{current.topic}</strong><span>{current.phase==='LIVE'?'Adaptive':'Calibration'} · {current.is_correct?'Correct':'Incorrect'} · Level {current.level_before.toFixed(2)} → {current.level_after.toFixed(2)}</span></div>
  </section>;
}
