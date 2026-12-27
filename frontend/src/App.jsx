import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Award, BarChart3, Clock3, Crown, Gauge, Keyboard, LogIn, LogOut, Menu, Moon, RotateCcw, Target, Trophy, UserPlus, X, Zap } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from './api';

const fallbackPassages = {
  easy: { id: null, title: 'A Calm Morning', content: 'A calm morning gives us time to plan the day. A little practice every day can build a useful skill. Stay focused, take a breath, and keep moving forward.' },
  medium: { id: null, title: 'The Power of Practice', content: 'Consistent practice is more valuable than a single burst of effort. Set a clear goal, measure your progress, and learn from each mistake.' },
  hard: { id: null, title: 'Technology and Learning', content: 'Technology continues to reshape how communities communicate, collaborate, and solve complex problems. Thoughtful experimentation, reliable feedback, and disciplined practice encourage meaningful improvement.' }
};
const durations = [15, 30, 60, 120];
const calc = (typed, target, elapsed) => {
  let correct = 0, incorrect = 0;
  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === target[i]) correct++; else incorrect++;
  }
  const minutes = Math.max(elapsed, 1) / 60;
  const gross = (typed.length / 5) / minutes;
  const net = Math.max(0, gross - (incorrect / minutes / 5));
  return { correct, incorrect, total: typed.length, gross: Math.round(gross * 10) / 10, net: Math.round(net * 10) / 10, accuracy: typed.length ? Math.round(correct / typed.length * 1000) / 10 : 100 };
};

function App() {
  const [page, setPage] = useState('home');
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ username: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [duration, setDuration] = useState(60);
  const [difficulty, setDifficulty] = useState('easy');
  const [passage, setPassage] = useState(fallbackPassages.easy);
  const [typed, setTyped] = useState('');
  const [remaining, setRemaining] = useState(60);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState({ tests: 0, average_wpm: 0, best_wpm: 0, average_accuracy: 0 });
  const [leaders, setLeaders] = useState([]);
  const [notice, setNotice] = useState('');
  const inputRef = useRef(null);
  const startedAt = useRef(null);
  const elapsedRef = useRef(0);

  const stats = useMemo(() => calc(typed, passage.content, Math.max(1, duration - remaining)), [typed, passage, duration, remaining]);
  const loadPassage = useCallback(async (level = difficulty) => {
    try {
      const { data } = await api.get(`/passages?difficulty=${level}`);
      setPassage(data.passage || fallbackPassages[level]);
    } catch { setPassage(fallbackPassages[level]); }
  }, [difficulty]);

  const loadAccountData = useCallback(async () => {
    if (!localStorage.getItem('typemaster_token')) return;
    try {
      const [h, s] = await Promise.all([api.get('/results/history'), api.get('/results/summary')]);
      setHistory(h.data.results || []);
      setSummary(s.data.summary || summary);
    } catch { /* session may have expired */ }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('typemaster_token');
    if (token) api.get('/auth/me').then(({ data }) => setUser(data.user)).catch(() => localStorage.removeItem('typemaster_token'));
    api.get('/leaderboard').then(({ data }) => setLeaders(data.leaders || [])).catch(() => {});
    loadPassage('easy');
  }, [loadPassage]);

  useEffect(() => { if (user) loadAccountData(); }, [user, loadAccountData]);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const elapsed = (Date.now() - startedAt.current) / 1000;
      const left = Math.max(0, duration - elapsed);
      elapsedRef.current = Math.min(duration, elapsed);
      setRemaining(Math.ceil(left));
      if (left <= 0) completeTest();
    }, 100);
    return () => window.clearInterval(id);
  }, [running, duration, typed, passage, finished, user, loadAccountData]);

  const resetTest = async (newDuration = duration, newDifficulty = difficulty) => {
    setRunning(false); setFinished(false); setTyped(''); setResult(null);
    setDuration(newDuration); setRemaining(newDuration); elapsedRef.current = 0;
    await loadPassage(newDifficulty);
  };
  const completeTest = async () => {
    if (finished) return;
    setRunning(false); setFinished(true);
    const elapsed = Math.max(1, Math.min(duration, (Date.now() - startedAt.current) / 1000));
    const finalStats = calc(typed, passage.content, elapsed);
    const finalResult = { ...finalStats, elapsedSeconds: elapsed, durationSeconds: duration };
    setResult(finalResult);
    if (localStorage.getItem('typemaster_token')) {
      try {
        await api.post('/results', { passageId: passage.id, durationSeconds: duration, elapsedSeconds: elapsed, grossWpm: finalStats.gross, netWpm: finalStats.net, accuracy: finalStats.accuracy, correctChars: finalStats.correct, incorrectChars: finalStats.incorrect, totalChars: finalStats.total });
        await loadAccountData();
        const { data } = await api.get('/leaderboard'); setLeaders(data.leaders || []);
        setNotice('Your result has been saved to your account.');
      } catch (e) { setNotice(e.response?.data?.message || 'Could not save your result.'); }
    } else setNotice('Sign in to save this result and track your progress.');
    setPage('result');
  };
  const start = () => {
    if (running || finished) return;
    startedAt.current = Date.now(); setRunning(true); inputRef.current?.focus();
  };
  const onType = (e) => {
    const value = e.target.value.slice(0, passage.content.length);
    if (!running && value.length) start();
    setTyped(value);
    if (value.length >= passage.content.length) {
      const elapsed = Math.max(1, (Date.now() - (startedAt.current || Date.now())) / 1000);
      setRunning(false);
      const finalStats = calc(value, passage.content, elapsed);
      setFinished(true);
      setResult({ ...finalStats, elapsedSeconds: elapsed, durationSeconds: duration });
      setPage('result');
      if (localStorage.getItem('typemaster_token')) {
        api.post('/results', { passageId: passage.id, durationSeconds: duration, elapsedSeconds: Math.min(duration, elapsed), grossWpm: finalStats.gross, netWpm: finalStats.net, accuracy: finalStats.accuracy, correctChars: finalStats.correct, incorrectChars: finalStats.incorrect, totalChars: finalStats.total }).then(loadAccountData).catch(() => {});
      }
    }
  };
  const openAuth = (mode = 'login') => { setAuthMode(mode); setAuthError(''); setAuthOpen(true); };
  const submitAuth = async (e) => {
    e.preventDefault(); setAuthError('');
    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
      const { data } = await api.post(endpoint, authForm);
      localStorage.setItem('typemaster_token', data.token); setUser(data.user); setAuthOpen(false); setAuthForm({ username: '', email: '', password: '' }); setNotice('Welcome to TypeMaster!');
    } catch (err) { setAuthError(err.response?.data?.message || 'Unable to connect to the server.'); }
  };
  const logout = () => { localStorage.removeItem('typemaster_token'); setUser(null); setHistory([]); setSummary({ tests: 0, average_wpm: 0, best_wpm: 0, average_accuracy: 0 }); setPage('home'); };
  const nav = (p) => { setPage(p); setNotice(''); if (p === 'leaderboard') api.get('/leaderboard').then(({ data }) => setLeaders(data.leaders || [])).catch(() => {}); };
  const progress = (typed.length / passage.content.length) * 100;

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => nav('home')}><span className="brand-icon"><Keyboard size={21}/></span><span>type<span className="brand-accent">master</span><small>TYPE BETTER. THINK FASTER.</small></span></button>
      <nav className="desktop-nav">
        {['home','practice','analytics','leaderboard'].map(p => <button key={p} className={page === p ? 'nav-link active' : 'nav-link'} onClick={() => nav(p)}>{p[0].toUpperCase()+p.slice(1)}</button>)}
      </nav>
      <div className="top-actions">{user ? <><span className="user-chip"><span className="avatar">{user.username?.[0]?.toUpperCase()}</span>{user.username}</span><button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={18}/></button></> : <><button className="btn btn-ghost" onClick={() => openAuth('login')}>Log in</button><button className="btn btn-primary" onClick={() => openAuth('register')}>Get started <span>↗</span></button></>}</div>
    </header>

    {notice && <div className="notice"><span>{notice}</span><button onClick={() => setNotice('')}><X size={15}/></button></div>}

    {page === 'home' && <main>
      <section className="hero">
        <div className="hero-copy"><div className="eyebrow"><span className="pulse-dot"/> YOUR DAILY TYPING WORKOUT</div><h1>Find your <span>flow.</span><br/>Master every keystroke.</h1><p className="hero-lead">Build speed, sharpen accuracy, and turn practice into progress. Your next personal best starts with one test.</p><div className="hero-buttons"><button className="btn btn-primary btn-large" onClick={() => nav('practice')}>Start typing test <Zap size={17}/></button><button className="btn btn-ghost btn-large" onClick={() => nav('leaderboard')}>View leaderboard <Trophy size={17}/></button></div><div className="hero-proof"><div className="proof-avatars"><span>A</span><span>M</span><span>J</span></div><span>Every expert was once a beginner.</span></div></div>
        <div className="hero-visual"><div className="orb orb-one"/><div className="orb orb-two"/><div className="keyboard-card"><div className="keyboard-top"><span>LIVE PERFORMANCE</span><span className="live-tag">● READY</span></div><div className="speed-number">72<span>WPM</span></div><div className="speed-caption">A little faster every day.</div><div className="mini-chart"><svg viewBox="0 0 360 110" preserveAspectRatio="none"><path d="M0 92 C35 88 42 65 75 73 S120 88 150 54 S190 70 220 38 S260 57 290 24 S330 33 360 8" fill="none" stroke="#9d8cff" strokeWidth="3" strokeLinecap="round"/><path d="M0 92 C35 88 42 65 75 73 S120 88 150 54 S190 70 220 38 S260 57 290 24 S330 33 360 8 L360 110 L0 110Z" fill="url(#chartfill)" opacity=".3"/><defs><linearGradient id="chartfill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#9d8cff"/><stop offset="1" stopColor="#9d8cff" stopOpacity="0"/></linearGradient></defs></svg></div><div className="keyboard-keys">{['Q','W','E','R','T','Y','U','I','O','P','A','S','D','F','G','H','J','K','L','↵'].map((k,i)=><span key={i} className={i===3||i===8||i===13?'key-lit':''}>{k}</span>)}</div></div><div className="floating-stat stat-top"><Gauge size={17}/><div><b>Accuracy</b><strong>98.4%</strong></div></div><div className="floating-stat stat-bottom"><Trophy size={17}/><div><b>Keep improving</b><strong>One test at a time</strong></div></div></div>
      </section>
      <section className="feature-strip"><div><Target/><b>Real-time feedback</b><span>See every keystroke</span></div><div><Activity/><b>Track your growth</b><span>Understand your progress</span></div><div><Award/><b>Beat your best</b><span>Make every test count</span></div><div><Clock3/><b>Your pace, your way</b><span>15 to 120 second tests</span></div></section>
      <section className="section-block"><div className="section-heading"><div><div className="eyebrow">HOW IT WORKS</div><h2>Three steps. Endless progress.</h2></div><button className="text-link" onClick={() => nav('practice')}>Try it now ↗</button></div><div className="steps-grid"><article><span className="step-num">01</span><h3>Choose your challenge</h3><p>Pick a duration and difficulty that matches your mood and skill level.</p></article><article><span className="step-num">02</span><h3>Find your rhythm</h3><p>Type the passage naturally while your speed and accuracy update live.</p></article><article><span className="step-num">03</span><h3>See the progress</h3><p>Review your result, save your score, and keep improving over time.</p></article></div></section>
    </main>}

    {page === 'practice' && <main className="page-main">
      <div className="page-heading"><div><div className="eyebrow">THE PRACTICE STUDIO</div><h1>Ready, set, <span>type.</span></h1><p>Relax your hands. Focus on accuracy. Speed will follow.</p></div><div className="practice-badge"><Keyboard size={17}/> FOCUS MODE</div></div>
      <div className="test-controls panel"><div><label>TEST DURATION</label><div className="segmented">{durations.map(d=><button key={d} className={duration===d?'selected':''} onClick={()=>resetTest(d,difficulty)} disabled={running}>{d}s</button>)}</div></div><div><label>DIFFICULTY</label><div className="segmented">{['easy','medium','hard'].map(d=><button key={d} className={difficulty===d?'selected':''} onClick={()=>{setDifficulty(d);resetTest(duration,d);}} disabled={running}>{d}</button>)}</div></div><button className="btn btn-ghost reset-btn" onClick={() => resetTest()} disabled={running}><RotateCcw size={16}/> Reset</button></div>
      <div className="live-stats"><div><span>TIME LEFT</span><strong className={remaining<=10?'urgent':''}>{remaining}<small>s</small></strong></div><div><span>LIVE WPM</span><strong>{stats.net}</strong></div><div><span>ACCURACY</span><strong>{stats.accuracy}<small>%</small></strong></div><div><span>CHARACTERS</span><strong>{stats.correct}<small> / {typed.length}</small></strong></div></div>
      <section className="typing-panel panel"><div className="typing-panel-head"><div><span className="passage-label">{difficulty.toUpperCase()} PASSAGE</span><h3>{passage.title}</h3></div><span className={running?'status-live':'status-ready'}>{running?'● TEST IN PROGRESS':'○ READY TO BEGIN'}</span></div><div className="passage-text" onClick={() => inputRef.current?.focus()}>{passage.content.split('').map((char,i)=><span key={i} className={i<typed.length?(typed[i]===char?'char-correct':'char-wrong'):(i===typed.length?'char-current':'')}>{char}</span>)}</div><textarea ref={inputRef} className="typing-input" value={typed} onChange={onType} onPaste={e=>e.preventDefault()} disabled={finished || remaining===0} placeholder="Click here and start typing the passage above..." spellCheck="false"/><div className="typing-footer"><span>{Math.round(progress)}% completed</span><div className="progress-track"><div style={{width:`${progress}%`}}/></div><span>{typed.length}/{passage.content.length} chars</span></div>{!running&&!finished&&<div className="start-hint">⌨ Start typing in the box to begin the timer</div>}{finished&&<button className="btn btn-primary" onClick={() => nav('result')}>View result <span>↗</span></button>}</section>
      <p className="practice-tip"><Zap size={15}/> <b>Pro tip:</b> Accuracy first. A steady rhythm beats rushed typing.</p>
    </main>}

    {page === 'result' && <main className="page-main narrow"><div className="result-header"><div className="result-icon"><Trophy size={26}/></div><div className="eyebrow">TEST COMPLETE</div><h1>Look at you <span>go.</span></h1><p>Every practice session is progress. Here's how you did.</p></div>{result ? <><div className="result-hero panel"><div><span>YOUR NET SPEED</span><strong>{result.net}<small>WPM</small></strong><p>{result.accuracy>=95?'Fantastic accuracy! Keep that rhythm.':result.accuracy>=85?'Nice work. A little more practice goes a long way.':'Keep practicing. Focus on clean, accurate typing.'}</p></div><div className="result-ring"><div><b>{result.accuracy}%</b><span>ACCURACY</span></div></div></div><div className="result-grid"><div className="metric-card"><span>GROSS WPM</span><b>{result.gross}</b></div><div className="metric-card"><span>CORRECT CHARS</span><b>{result.correct}</b></div><div className="metric-card"><span>INCORRECT CHARS</span><b>{result.incorrect}</b></div><div className="metric-card"><span>TIME USED</span><b>{result.elapsedSeconds.toFixed(1)}s</b></div></div></>:<div className="empty-state panel">Complete a typing test to see your results.</div>}<div className="result-actions"><button className="btn btn-primary btn-large" onClick={() => {resetTest();nav('practice');}}>Try another test <RotateCcw size={17}/></button><button className="btn btn-ghost btn-large" onClick={() => nav('analytics')}>View analytics <BarChart3 size={17}/></button></div>{!user&&<div className="save-prompt panel"><div><b>Want to keep this progress?</b><p>Create a free account to save scores and track your typing journey.</p></div><button className="btn btn-primary" onClick={() => openAuth('register')}>Create account</button></div>}</main>}

    {page === 'analytics' && <main className="page-main"><div className="page-heading"><div><div className="eyebrow">YOUR PERFORMANCE</div><h1>Progress looks <span>good.</span></h1><p>A clear view of your practice, one session at a time.</p></div></div>{user?<><div className="analytics-cards"><div className="metric-card"><span>TOTAL TESTS</span><b>{summary.tests}</b><small>Completed sessions</small></div><div className="metric-card"><span>PERSONAL BEST</span><b>{summary.best_wpm} <small>WPM</small></b><small>Your fastest net speed</small></div><div className="metric-card"><span>AVERAGE SPEED</span><b>{summary.average_wpm} <small>WPM</small></b><small>Across all tests</small></div><div className="metric-card"><span>AVERAGE ACCURACY</span><b>{summary.average_accuracy}<small>%</small></b><small>Across all tests</small></div></div><div className="panel chart-panel"><div className="panel-title"><div><h3>Typing speed history</h3><p>Your latest 30 test results</p></div><Activity/></div>{history.length?<ResponsiveContainer width="100%" height={280}><AreaChart data={[...history].reverse().map((r,i)=>({name:`#${i+1}`,wpm:Number(r.net_wpm)}))}><defs><linearGradient id="wpmFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#9d8cff" stopOpacity={.35}/><stop offset="100%" stopColor="#9d8cff" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#252c40" vertical={false}/><XAxis dataKey="name" stroke="#7f879d"/><YAxis stroke="#7f879d"/><Tooltip contentStyle={{background:'#171d2d',border:'1px solid #343c55',borderRadius:12}}/><Area type="monotone" dataKey="wpm" stroke="#a393ff" fill="url(#wpmFill)" strokeWidth={3}/></AreaChart></ResponsiveContainer>:<div className="empty-state">No saved tests yet. Complete a test while signed in to see your chart.</div>}</div><div className="panel history-panel"><div className="panel-title"><div><h3>Recent sessions</h3><p>Your latest practice attempts</p></div></div>{history.length?<div className="table-wrap"><table><thead><tr><th>DATE</th><th>DURATION</th><th>NET WPM</th><th>ACCURACY</th></tr></thead><tbody>{history.map(r=><tr key={r.id}><td>{new Date(r.created_at).toLocaleString()}</td><td>{r.duration_seconds}s</td><td><b>{r.net_wpm}</b></td><td>{r.accuracy}%</td></tr>)}</tbody></table></div>:<div className="empty-state">Your saved results will appear here.</div>}</div></>:<div className="auth-wall panel"><BarChart3 size={30}/><h2>Your progress, in focus.</h2><p>Sign in to see your personal best, speed trends, and test history.</p><button className="btn btn-primary" onClick={() => openAuth('login')}>Log in to view analytics</button></div>}</main>}

    {page === 'leaderboard' && <main className="page-main narrow"><div className="result-header"><div className="result-icon"><Crown size={26}/></div><div className="eyebrow">THE COMMUNITY</div><h1>Chase your <span>personal best.</span></h1><p>Top net typing speeds from the TypeMaster community.</p></div><div className="panel leaderboard-panel">{leaders.length?<>{leaders.map((l,i)=><div className="leader-row" key={l.username}><div className={`rank rank-${i+1}`}>{i===0?<Crown size={17}/>:String(i+1).padStart(2,'0')}</div><div className="leader-avatar">{l.username[0].toUpperCase()}</div><div className="leader-name"><b>{l.username}</b><span>{l.tests} tests · {l.average_accuracy}% avg accuracy</span></div><strong>{l.best_wpm}<small> WPM</small></strong></div>)}</>:<div className="empty-state"><Trophy size={30}/><h3>The leaderboard is warming up.</h3><p>Be among the first to create an account and post a score!</p><button className="btn btn-primary" onClick={() => openAuth('register')}>Join the leaderboard</button></div>}</div></main>}

    <footer><div className="footer-brand"><Keyboard size={18}/> type<span>master</span></div><span>Practice with purpose. Progress with every keystroke.</span><span>© {new Date().getFullYear()} TypeMaster</span></footer>

    {authOpen&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setAuthOpen(false);}}><form className="auth-modal panel" onSubmit={submitAuth}><button type="button" className="modal-close" onClick={() => setAuthOpen(false)}><X/></button><div className="brand-icon modal-brand"><Keyboard/></div><div className="eyebrow">{authMode==='login'?'WELCOME BACK':'GET STARTED'}</div><h2>{authMode==='login'?'Sign in to TypeMaster':'Create your account'}</h2><p>{authMode==='login'?'Your next personal best is waiting.':'Save your scores and track your progress.'}</p>{authMode==='register'&&<label className="form-field">Username<input value={authForm.username} onChange={e=>setAuthForm({...authForm,username:e.target.value})} placeholder="e.g. speedy_typist" required minLength="3" maxLength="30"/></label>}<label className="form-field">Email<input type="email" value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})} placeholder="you@example.com" required/></label><label className="form-field">Password<input type="password" value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})} placeholder="At least 8 characters" required minLength="8"/></label>{authError&&<div className="form-error">{authError}</div>}<button className="btn btn-primary auth-submit">{authMode==='login'?'Log in':'Create account'} <span>↗</span></button><div className="auth-switch">{authMode==='login'?"Don't have an account?":"Already registered?"} <button type="button" onClick={() => setAuthMode(authMode==='login'?'register':'login')}>{authMode==='login'?'Sign up':'Log in'}</button></div></form></div>}
  </div>;
}
export default App;
