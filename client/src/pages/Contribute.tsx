import { useEffect, useMemo, useState } from 'react';
import { Link } from 'wouter';
import { Bug, CheckCircle2, Lightbulb, MessageSquare, Send, Sparkles } from 'lucide-react';
import { ProfileAvatarPicker } from '@/components/ProfileAvatarPicker';
import type { ProfileAvatarChoice } from '@/data/decktuneAvatars';
import { awardAchievement, getAchievementSnapshot } from '@/lib/achievementEngine';

type TabKey = 'submit' | 'pitch' | 'feedback';

const BREW_STATUS_OPTIONS = [
  { value: 'brew_idea', label: 'Brew idea' },
  { value: 'playtested', label: 'Playtested' },
  { value: 'built_in_paper', label: 'Built in paper' },
] as const;

const PUBLIC_QUEUE_KEY = 'mtgtracker-contributions';
const PRIVATE_CONTACT_KEY = 'mtgtracker-contribution-contacts';

type PublicSubmission = {
  id: string;
  type: 'brew' | 'collab' | 'feedback';
  status: 'pending_review';
  submittedAt: string;
  title: string;
  format?: string;
  commander?: string;
  decklist?: string;
  brewStatus?: string;
  gamesPlayed?: number | null;
  notes: string;
  publicHandle: string;
  avatar?: ProfileAvatarChoice;
  feedbackType?: string;
};

function readQueue(): PublicSubmission[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(PUBLIC_QUEUE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readInitialTab(): TabKey {
  if (typeof window === 'undefined') return 'submit';
  const tab = new URLSearchParams(window.location.search).get('tab');
  return tab === 'feedback' || tab === 'pitch' ? tab : 'submit';
}

export default function Contribute() {
  const [tab, setTab] = useState<TabKey>(readInitialTab);
  const [queue, setQueue] = useState<PublicSubmission[]>([]);
  const [achievementTick, setAchievementTick] = useState(0);
  const [avatar, setAvatar] = useState<ProfileAvatarChoice>(null);

  // Submit a build / brew fields
  const [title, setTitle] = useState('');
  const [format, setFormat] = useState('');
  const [commander, setCommander] = useState('');
  const [decklist, setDecklist] = useState('');
  const [brewStatus, setBrewStatus] = useState<(typeof BREW_STATUS_OPTIONS)[number]['value']>('brew_idea');
  const [gamesPlayed, setGamesPlayed] = useState('');
  const [notes, setNotes] = useState('');
  const [publicHandle, setPublicHandle] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  // Pitch a collab fields
  const [pitchTitle, setPitchTitle] = useState('');
  const [pitchHandle, setPitchHandle] = useState('');
  const [pitchNotes, setPitchNotes] = useState('');
  const [pitchEmail, setPitchEmail] = useState('');

  // Quick feedback
  const [feedbackType, setFeedbackType] = useState<'bug' | 'idea' | 'edit'>('bug');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackEmail, setFeedbackEmail] = useState('');

  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setQueue(readQueue()), []);
  useEffect(() => {
    const onChange = () => setAchievementTick((value) => value + 1);
    window.addEventListener('decktune-achievements-changed', onChange);
    return () => window.removeEventListener('decktune-achievements-changed', onChange);
  }, []);
  const snapshot = useMemo(() => getAchievementSnapshot(), [achievementTick]);

  const switchTab = (next: TabKey) => {
    setTab(next);
    setStatus(null);
    setError(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (next === 'submit') url.searchParams.delete('tab');
      else url.searchParams.set('tab', next);
      window.history.replaceState(null, '', url.toString());
    }
  };

  const storeSubmission = (record: PublicSubmission, privateEmail?: string) => {
    const nextQueue = [record, ...readQueue()];
    localStorage.setItem(PUBLIC_QUEUE_KEY, JSON.stringify(nextQueue));
    if (privateEmail && privateEmail.trim()) {
      let contacts: Record<string, string> = {};
      try {
        contacts = JSON.parse(localStorage.getItem(PRIVATE_CONTACT_KEY) || '{}');
      } catch {
        contacts = {};
      }
      contacts[record.id] = privateEmail.trim();
      localStorage.setItem(PRIVATE_CONTACT_KEY, JSON.stringify(contacts));
    }
    setQueue(nextQueue);
  };

  const submitBrew = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    setError(null);
    // Honeypot trap: silently discard automated fills.
    if (honeypot.trim()) {
      setStatus('Pending review. Your submission was saved for review.');
      return;
    }
    if (!consent) {
      setError('Please check the consent box before sending.');
      return;
    }
    if (!title.trim() || !publicHandle.trim() || !notes.trim()) {
      setError('Add a title, public handle, and notes before sending.');
      return;
    }
    const parsedGames = gamesPlayed.trim() === '' ? null : Number(gamesPlayed);
    if (parsedGames !== null && (!Number.isFinite(parsedGames) || parsedGames < 0 || !Number.isInteger(parsedGames))) {
      setError('Games played must be a whole number of zero or more.');
      return;
    }
    const record: PublicSubmission = {
      id: `brew-${Date.now().toString(36)}`,
      type: 'brew',
      status: 'pending_review',
      submittedAt: new Date().toISOString(),
      title: title.trim(),
      format: format.trim(),
      commander: commander.trim(),
      decklist: decklist.trim(),
      brewStatus,
      gamesPlayed: parsedGames,
      notes: notes.trim(),
      publicHandle: publicHandle.trim(),
      avatar,
    };
    storeSubmission(record, email);
    awardAchievement('submit-brew');
    if (brewStatus !== 'brew_idea') awardAchievement('playtested-built-bonus');
    setAchievementTick((value) => value + 1);
    setStatus('Pending review. Your brew is saved in this browser. It is not public until approved. Your email stays private.');
    setTitle('');
    setFormat('');
    setCommander('');
    setDecklist('');
    setBrewStatus('brew_idea');
    setGamesPlayed('');
    setNotes('');
    setPublicHandle('');
    setEmail('');
    setConsent(false);
  };

  const submitPitch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    setError(null);
    if (!pitchTitle.trim() || !pitchHandle.trim() || !pitchNotes.trim()) {
      setError('Add a pitch title, public handle, and notes before sending.');
      return;
    }
    const record: PublicSubmission = {
      id: `collab-${Date.now().toString(36)}`,
      type: 'collab',
      status: 'pending_review',
      submittedAt: new Date().toISOString(),
      title: pitchTitle.trim(),
      notes: pitchNotes.trim(),
      publicHandle: pitchHandle.trim(),
    };
    storeSubmission(record, pitchEmail);
    awardAchievement('road-crew', { uniqueKey: pitchTitle.trim().toLowerCase() });
    setAchievementTick((value) => value + 1);
    setStatus('Pending review. Your collab pitch is saved in this browser. It is not public until approved.');
    setPitchTitle('');
    setPitchHandle('');
    setPitchNotes('');
    setPitchEmail('');
  };

  const submitFeedback = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    setError(null);
    if (!feedbackMessage.trim()) {
      setError('Write a short note before sending feedback.');
      return;
    }
    const record: PublicSubmission = {
      id: `feedback-${Date.now().toString(36)}`,
      type: 'feedback',
      status: 'pending_review',
      submittedAt: new Date().toISOString(),
      title: `${feedbackType} feedback`,
      notes: feedbackMessage.trim(),
      publicHandle: 'Private feedback',
      feedbackType,
    };
    storeSubmission(record, feedbackEmail);
    if (feedbackType === 'bug') awardAchievement('bug-squasher');
    awardAchievement('soundcheck');
    setAchievementTick((value) => value + 1);
    setStatus('Pending review. Feedback saved in this browser. Confirmed bugs earn the extra bonus later.');
    setFeedbackMessage('');
    setFeedbackEmail('');
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
      <header className="border-b-2 border-border pb-5">
        <p className="font-mono text-xs font-black uppercase tracking-[0.22em] text-primary">Contribute · pending review only</p>
        <h1 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">Send a brew or pitch a collab</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          Submissions are stored locally as <strong>pending_review</strong>. Nothing appears on public pages until it is approved. Public records never include your email.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/contribute?tab=feedback" className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-4 py-2 font-mono text-xs font-black uppercase tracking-wider text-primary-foreground hover:opacity-90">
            <MessageSquare className="h-4 w-4" /> Send quick feedback
          </Link>
          <Link href="/brews" className="inline-flex min-h-11 items-center gap-2 border-2 border-border px-4 py-2 font-mono text-xs font-black uppercase tracking-wider hover:border-primary">
            Public Brews board
          </Link>
        </div>
      </header>

      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Contribute tabs">
        {([
          ['submit', 'Submit a Build / Brew'],
          ['pitch', 'Pitch a Collab'],
          ['feedback', 'Send quick feedback'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => switchTab(key)}
            className={`min-h-11 border-2 px-4 py-2 font-mono text-xs font-black uppercase tracking-wider ${tab === key ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {status ? <p role="status" className="mt-4 flex items-start gap-2 border-2 border-emerald-600/50 bg-emerald-500/10 p-3 text-sm"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {status}</p> : null}
      {error ? <p role="alert" className="mt-4 border-2 border-destructive/60 bg-destructive/10 p-3 text-sm">{error}</p> : null}

      {tab === 'submit' ? (
        <form onSubmit={submitBrew} className="mt-5 grid gap-4 border-2 border-border bg-card p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold">Title *<input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} className="mt-1 block min-h-11 w-full border border-border bg-background px-3 text-sm" /></label>
            <label className="text-xs font-semibold">Format<input value={format} onChange={(e) => setFormat(e.target.value)} maxLength={60} placeholder="Commander, 60-Card Casual, Cube" className="mt-1 block min-h-11 w-full border border-border bg-background px-3 text-sm" /></label>
            <label className="text-xs font-semibold">Commander / archetype<input value={commander} onChange={(e) => setCommander(e.target.value)} maxLength={120} className="mt-1 block min-h-11 w-full border border-border bg-background px-3 text-sm" /></label>
            <label className="text-xs font-semibold">Status
              <select value={brewStatus} onChange={(e) => setBrewStatus(e.target.value as typeof brewStatus)} className="mt-1 block min-h-11 w-full border border-border bg-background px-3 text-sm">
                {BREW_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold">Optional games played<input type="number" min={0} step={1} value={gamesPlayed} onChange={(e) => setGamesPlayed(e.target.value)} className="mt-1 block min-h-11 w-full border border-border bg-background px-3 text-sm" /></label>
            <label className="text-xs font-semibold">Public handle *<input value={publicHandle} onChange={(e) => setPublicHandle(e.target.value)} required maxLength={60} className="mt-1 block min-h-11 w-full border border-border bg-background px-3 text-sm" /></label>
          </div>
          <label className="text-xs font-semibold">Decklist URL or plaintext
            <textarea value={decklist} onChange={(e) => setDecklist(e.target.value)} rows={5} placeholder="Paste an Arena list, Moxfield URL, or plain text" className="mt-1 block w-full border border-border bg-background p-3 font-mono text-xs" />
          </label>
          <label className="text-xs font-semibold">Notes *<textarea value={notes} onChange={(e) => setNotes(e.target.value)} required rows={4} maxLength={2000} className="mt-1 block w-full border border-border bg-background p-3 text-sm" /></label>
          <ProfileAvatarPicker value={avatar} onChange={setAvatar} />
          <label className="text-xs font-semibold">Optional private contact email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="mt-1 block min-h-11 w-full border border-border bg-background px-3 text-sm" />
            <span className="mt-1 block text-[11px] font-normal text-muted-foreground">Kept out of public records and public JSON.</span>
          </label>
          {/* Honeypot field for automated form fills. */}
          <label className="hidden" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} /></label>
          <label className="flex items-start gap-2 border border-border bg-background p-3 text-xs">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required className="mt-0.5" />
            <span>OK to publish my public handle and notes (email stays private).</span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-5 py-2 font-mono text-xs font-black uppercase tracking-wider text-primary-foreground hover:opacity-90"><Send className="h-4 w-4" /> Send for review</button>
            <button type="button" onClick={() => switchTab('feedback')} className="inline-flex min-h-11 items-center gap-2 border-2 border-border px-4 py-2 font-mono text-xs font-black uppercase tracking-wider hover:border-primary"><MessageSquare className="h-4 w-4" /> Send quick feedback</button>
          </div>
        </form>
      ) : null}

      {tab === 'pitch' ? (
        <form onSubmit={submitPitch} className="mt-5 grid gap-4 border-2 border-border bg-card p-5">
          <label className="text-xs font-semibold">Collab or tool idea title *<input value={pitchTitle} onChange={(e) => setPitchTitle(e.target.value)} required maxLength={120} className="mt-1 block min-h-11 w-full border border-border bg-background px-3 text-sm" /></label>
          <label className="text-xs font-semibold">Public handle *<input value={pitchHandle} onChange={(e) => setPitchHandle(e.target.value)} required maxLength={60} className="mt-1 block min-h-11 w-full border border-border bg-background px-3 text-sm" /></label>
          <label className="text-xs font-semibold">Pitch notes *<textarea value={pitchNotes} onChange={(e) => setPitchNotes(e.target.value)} required rows={5} maxLength={2000} className="mt-1 block w-full border border-border bg-background p-3 text-sm" /></label>
          <label className="text-xs font-semibold">Optional private contact email<input type="email" value={pitchEmail} onChange={(e) => setPitchEmail(e.target.value)} className="mt-1 block min-h-11 w-full border border-border bg-background px-3 text-sm" /></label>
          <div><button type="submit" className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-5 py-2 font-mono text-xs font-black uppercase tracking-wider text-primary-foreground"><Lightbulb className="h-4 w-4" /> Send pitch for review</button></div>
        </form>
      ) : null}

      {tab === 'feedback' ? (
        <form onSubmit={submitFeedback} className="mt-5 grid gap-4 border-2 border-border bg-card p-5">
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-2 text-xs font-semibold">Feedback type</legend>
            {(['bug', 'idea', 'edit'] as const).map((type) => (
              <button key={type} type="button" onClick={() => setFeedbackType(type)} aria-pressed={feedbackType === type} className={`min-h-11 border-2 px-3 py-2 font-mono text-xs font-black uppercase tracking-wider ${feedbackType === type ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:border-primary'}`}>
                {type === 'bug' ? <><Bug className="mr-1 inline h-4 w-4" />Bug</> : type === 'idea' ? <><Lightbulb className="mr-1 inline h-4 w-4" />Tool idea</> : 'Edit'}
              </button>
            ))}
          </fieldset>
          <label className="text-xs font-semibold">Quick feedback *<textarea value={feedbackMessage} onChange={(e) => setFeedbackMessage(e.target.value)} required rows={4} maxLength={2000} className="mt-1 block w-full border border-border bg-background p-3 text-sm" /></label>
          <label className="text-xs font-semibold">Optional private contact email<input type="email" value={feedbackEmail} onChange={(e) => setFeedbackEmail(e.target.value)} className="mt-1 block min-h-11 w-full border border-border bg-background px-3 text-sm" /></label>
          <div><button type="submit" className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-5 py-2 font-mono text-xs font-black uppercase tracking-wider text-primary-foreground"><Send className="h-4 w-4" /> Send quick feedback</button></div>
        </form>
      ) : null}

      <section className="mt-8 border-2 border-border bg-card p-5" aria-label="Local achievement progress">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Local achievements · Lane A non-monetary</p>
            <h2 className="mt-1 text-2xl font-black">{snapshot.rank.name}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{snapshot.points} points · {snapshot.earnedCount} badges · local ref code {snapshot.refCode}</p>
          </div>
          <span className="inline-flex items-center gap-2 border border-primary/40 bg-primary/10 px-3 py-2 font-mono text-[10px] font-black uppercase text-primary"><Sparkles className="h-4 w-4" /> {snapshot.earnedCount}/{snapshot.badges.length} badges</span>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {snapshot.badges.map((badge) => (
            <div key={badge.id} className={`flex items-center gap-3 border p-2 ${badge.earned ? 'border-primary bg-primary/5' : 'border-border opacity-70'}`}>
              {badge.iconObsidian || badge.iconZine ? <img src={badge.iconObsidian ?? badge.iconZine} alt="" className="h-10 w-10 rounded object-cover" loading="lazy" /> : null}
              <div className="min-w-0">
                <p className="truncate text-xs font-bold">{badge.title} <span className="font-mono text-primary">+{badge.points}</span></p>
                <p className="text-[11px] leading-4 text-muted-foreground">{badge.earned ? 'Earned' : badge.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8 border-t-2 border-border pt-5" aria-label="Local pending submissions">
        <h2 className="text-xl font-black">Pending review queue · this browser only</h2>
        <p className="mt-1 text-xs text-muted-foreground">Public queue metadata excludes email. {queue.length} local item{queue.length === 1 ? '' : 's'} stored.</p>
        {queue.length ? (
          <ul className="mt-3 space-y-2">
            {queue.slice(0, 5).map((item) => (
              <li key={item.id} className="border border-border bg-card p-3 text-xs">
                <span className="font-mono font-bold uppercase text-primary">{item.status}</span> · {item.type} · {item.title} · by {item.publicHandle}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </main>
  );
}
