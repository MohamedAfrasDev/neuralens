'use client';

/** The optional account: sign-in, what is stored, and saved comparisons. */
import { useEffect, useState } from 'react';
import {
  accountsAvailable, connect, deleteSavedData, hasAccountHint, removeComparison, requestReset, resetPassword, saveComparison, signIn, signOut, signUp,
  useAccount, type StoredComparison,
} from '@/lib/account';
import { GUIDES } from '@/lib/experiment-guides';
import { fromSaved } from '@/lib/saved';
import { SCENARIOS } from '@/lib/scenarios';
import { useLab } from '@/lib/store';

const field = 'w-full rounded-md border border-anatomy/15 px-2 py-1';
const scenarioName = (id: string) => SCENARIOS.find((s) => s.id === id)?.name ?? id;

/** Restores a session, and handles the links that arrive by email. Renders nothing. */
export function AccountSync() {
  useEffect(() => {
    if (!accountsAvailable) return;
    const query = new URLSearchParams(location.search);
    const fromEmail = query.get('account');
    if (fromEmail) useLab.getState().set({ module: 'journal' });
    if (fromEmail || hasAccountHint()) {
      void connect().then(() => {
        if (!fromEmail) return;
        if (query.has('error')) useAccount.setState({ notice: 'That link has expired or was already used. Ask for a new one.' });
        else if (fromEmail === 'verified' && useAccount.getState().status === 'out') useAccount.setState({ notice: 'Email confirmed. You can sign in now.' });
      });
    }
    if (fromEmail) window.scrollTo(0, document.documentElement.scrollHeight);
  }, []);
  return null;
}

function open(comparison: StoredComparison) {
  const { values, ownPatterns, timeline, set } = useLab.getState();
  const id = comparison.scenario_id;
  const restored = fromSaved(comparison, values[id]);
  if (!restored) return;
  set({
    module: 'scenarios',
    mode: 'compare',
    scenarioId: id,
    inspectId: null,
    values: { ...values, [id]: restored.inputs },
    ownPatterns: { ...ownPatterns, [id]: restored.paths },
    timeline: { ...timeline, position: 0, playing: false },
  });
}

/** Shown beside a comparison, only to someone signed in. */
export function SaveComparison() {
  const status = useAccount((s) => s.status);
  const notice = useAccount((s) => s.notice);
  const scenarioId = useLab((s) => s.scenarioId);
  const [busy, setBusy] = useState(false);
  if (status !== 'in') return null;
  return (
    <>
      <button
        className="chip"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await saveComparison(`${scenarioName(scenarioId)}, ${new Date().toLocaleDateString()}`);
          setBusy(false);
        }}
      >
        Save comparison
      </button>
      <span role="status" className="text-[12px] text-mute">{notice}</span>
    </>
  );
}

function SignedOut() {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState(() => (typeof window === 'undefined' ? null : new URLSearchParams(location.search).get('token')));
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    await work();
    setBusy(false);
  };

  return (
    <form
      className="mt-2 space-y-2 text-[12.5px]"
      onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          if (token) {
            if (await resetPassword(token, password)) {
              setToken(null);
              window.history.replaceState(null, '', location.pathname);
            }
          } else await (mode === 'in' ? signIn(email, password) : signUp(email, password));
        });
      }}
    >
      {!token && (
        <label className="block">
          Email
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </label>
      )}
      <label className="block">
        {token ? 'New password' : 'Password'} {(mode === 'up' || token) && '(12 characters or more)'}
        <input
          type="password"
          required
          minLength={mode === 'up' || token ? 12 : undefined}
          autoComplete={mode === 'in' && !token ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={field}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="chip" disabled={busy}>
          {token ? 'Set new password' : mode === 'in' ? 'Sign in' : 'Create account'}
        </button>
        {!token && (
          <button type="button" className="chip" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
            {mode === 'in' ? 'New here? Create an account' : 'I have an account'}
          </button>
        )}
        {!token && mode === 'in' && (
          <button type="button" className="chip" disabled={busy || !email} onClick={() => void run(() => requestReset(email))}>
            Forgot password
          </button>
        )}
      </div>
    </form>
  );
}

function SignedIn() {
  const { email, scenarios, experiments, saved } = useAccount();
  const [confirming, setConfirming] = useState(false);
  const explored = [...scenarios.map(scenarioName), ...experiments.map((id) => GUIDES.find((g) => g.id === id)?.name ?? id)];

  return (
    <div className="mt-2 space-y-2 text-[12.5px]">
      <p>Signed in as {email}</p>
      <p className="text-mute">{explored.length ? `Explored: ${explored.join(', ')}.` : 'Nothing explored yet.'}</p>
      {saved.length ? (
        <ul className="space-y-1">
          {saved.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-2 border-b border-anatomy/10 pb-1">
              <span className="min-w-0 truncate">{c.name}</span>
              <span className="flex shrink-0 gap-1">
                <button className="chip" onClick={() => open(c)}>Open</button>
                <button className="chip" aria-label={`Remove ${c.name}`} onClick={() => void removeComparison(c.id)}>Remove</button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-mute">No saved comparisons. Use “Save comparison” on a comparison screen.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <button className="chip" onClick={() => void signOut()}>Sign out</button>
        <button
          className="chip"
          onClick={() => {
            if (confirming) void deleteSavedData();
            setConfirming(!confirming);
          }}
          onBlur={() => setConfirming(false)}
        >
          {confirming ? 'Click again to delete saved data' : 'Delete saved data'}
        </button>
      </div>
    </div>
  );
}

export function AccountPanel() {
  const status = useAccount((s) => s.status);
  const notice = useAccount((s) => s.notice);
  const [opened, setOpened] = useState(false);
  if (!accountsAvailable) return null;
  const shown = opened || status !== 'idle';

  return (
    <section data-enter aria-label="Optional account" className="mt-4 border-y border-anatomy/10 py-3">
      <h3 className="eyebrow">Optional account</h3>
      <p className="mt-1 text-[12px] leading-relaxed text-mute">
        Keeps which lessons you have visited, and comparisons you choose to save, across devices. It stores your email address,
        lesson names, and the routine numbers and choices in a saved comparison. Journal entries, notes and experiment results
        are never uploaded.
      </p>
      {!shown ? (
        <button
          className="chip mt-2"
          onClick={() => {
            setOpened(true);
            void connect();
          }}
        >
          Sign in or create an account
        </button>
      ) : status === 'in' ? (
        <SignedIn />
      ) : status === 'checking' || status === 'idle' ? (
        <p className="mt-2 text-[12.5px] text-mute">Checking sign-in…</p>
      ) : (
        <SignedOut />
      )}
      <p role="status" className="mt-2 text-[12px]">{notice}</p>
    </section>
  );
}
