import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import { LevelChart } from './LevelChart';
import { ErrorText, useData } from './RoundLayout';
import './overview.css';

const trackName = type => type === 'CODING' ? 'Coding' : 'Aptitude';

function RoundInsights({ id }) {
  const { data, error } = useData('/sessions/' + id + '/report');
  const [selected, setSelected] = useState(0);
  if (error) return <ErrorText>{error}</ErrorText>;
  if (!data) return <p role="status">Loading round analysis…</p>;
  const topics = data.topics.filter(t => t.attempts > 0).sort((a, b) =>
    a.solved / a.attempts - b.solved / b.attempts || b.attempts - a.attempts);
  const missed = data.answers.find(a => !a.is_correct && a.skill);
  return <>
    <div className="an-columns">
      {data.answers.length > 0 && <LevelChart answers={data.answers} selected={selected} select={setSelected}/>}
      <section className="an-panel"><header><h2>Topic accuracy</h2></header>
        <p className="an-sub">Correct answers by topic in this round.</p>
        {topics.map(t => <div className="an-topic" key={t.id}>
          <div><strong>{t.name}</strong><small>{t.solved} / {t.attempts}</small></div>
          <progress aria-label={t.name + ' accuracy'} value={t.solved} max={t.attempts}/>
        </div>)}
        {missed && <Link className="an-back overview-review" to={'/notebook/' + missed.submission_id}>
          <BookOpen size={16}/> Practise {missed.skill.toLowerCase()}
        </Link>}
      </section>
    </div>
    <Link className="an-back" to={'/session/' + id + '/report'}>Review all answers <ArrowUpRight size={16}/></Link>
  </>;
}

export function AssessmentOverview({ sessions }) {
  const closed = sessions.filter(s => s.status !== 'IN_PROGRESS' && s.status !== 'TERMINATED');
  const answered = closed.reduce((sum, s) => sum + s.answered, 0);
  const correct = closed.reduce((sum, s) => sum + s.correct, 0);
  const reviewed = closed.filter(s => s.answered > 0);
  const [selectedId, setSelectedId] = useState('');
  const round = reviewed.find(s => String(s.id) === selectedId) ?? reviewed[0];
  return <section className="overview">
    <dl className="overview-stats">
      <div><dt>Finished rounds</dt><dd>{closed.length}</dd></div>
      <div><dt>Answers submitted</dt><dd>{answered}</dd></div>
      <div><dt>Overall accuracy</dt><dd>{answered ? Math.round(100 * correct / answered) + '%' : '—'}</dd></div>
    </dl>
    {round ? <>
      <div className="overview-heading"><h2 className="dr-section-title">Round analysis</h2>
        <label>Round <select value={round.id} onChange={e => setSelectedId(e.target.value)}>
          {reviewed.map(s => <option key={s.id} value={s.id}>{trackName(s.type)} #{s.id} · {new Date(s.started_at).toLocaleDateString()}</option>)}
        </select></label>
      </div>
      <RoundInsights key={round.id} id={round.id}/>
    </> : <p className="overview-empty">Finish a round with at least one answer to see your difficulty path and topic accuracy.</p>}
  </section>;
}
