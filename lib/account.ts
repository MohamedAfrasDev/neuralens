/**
 * The optional account. Nothing here runs, and the SDK is not downloaded, until someone opens the
 * account form or already has a session, so anonymous visits never call the backend.
 */
import type { createClient } from '@aws-amplifygen3/backend-client-js';
import { create } from 'zustand';
import { toSaved, union, type SavedComparison } from './saved';
import { useLab } from './store';

const URL_ = process.env.AMPLIFY_BACKEND_URL;
const KEY = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
/** False where the site is built without a backend; the account UI is then absent. */
export const accountsAvailable = Boolean(URL_ && KEY);

/** Remembers only that an account was used here, so a reload restores it. */
const FLAG = 'neuro.account.v1';
export const hasAccountHint = () => localStorage.getItem(FLAG) !== null;

export type StoredComparison = SavedComparison & { id: number; name: string };

interface Account {
  status: 'idle' | 'checking' | 'out' | 'in';
  email: string;
  scenarios: string[];
  experiments: string[];
  saved: StoredComparison[];
  /** A plain sentence about the last thing that happened. */
  notice: string;
}

const EMPTY: Omit<Account, 'status' | 'notice'> = { email: '', scenarios: [], experiments: [], saved: [] };
export const useAccount = create<Account>()(() => ({ status: 'idle', notice: '', ...EMPTY }));

let client: Promise<ReturnType<typeof createClient>> | undefined;
const backend = () => (client ??= import('@aws-amplifygen3/backend-client-js').then((m) => m.createClient(URL_!, KEY!)));

type Failure = { code?: string; status?: number } | null | undefined;

export function explain(error: Failure): string {
  if (!error) return '';
  if (error.status === 0 || (error.status ?? 0) >= 500) return 'Saving is unavailable just now. The lessons all still work.';
  if (error.status === 429) return 'Too many attempts. Wait a minute and try again.';
  switch (error.code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
      return 'That email and password do not match.';
    case 'EMAIL_NOT_VERIFIED':
      return 'Confirm your email first. A new link has been sent.';
    case 'PASSWORD_TOO_SHORT':
      return 'Use at least 12 characters.';
    case 'INVALID_EMAIL':
      return 'That does not look like an email address.';
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'That email already has an account.';
    default:
      return 'That did not work. Please try again.';
  }
}

const say = (error: Failure, success = '') => useAccount.setState({ notice: error ? explain(error) : success });

/** Ids removed by "Delete saved data" are not sent again from this page. */
let forgotten = new Set<string>();
let lastSent = '';

async function syncProgress() {
  const account = useAccount.getState();
  if (account.status !== 'in') return;
  const lab = useLab.getState();
  const fresh = (ids: string[]) => ids.filter((id) => !forgotten.has(id));
  const scenarios = union(account.scenarios, fresh(Object.keys(lab.paths)));
  const experiments = union(account.experiments, fresh(Object.keys(lab.outcomes)));
  const next = JSON.stringify([scenarios, experiments]);
  if (next === lastSent || (!scenarios.length && !experiments.length)) return;
  lastSent = next;
  useAccount.setState({ scenarios, experiments });
  const { error } = await (await backend())
    .from('learning_progress')
    .upsert({ scenarios, experiments, updated_at: new Date().toISOString() }, { onConflict: 'owner_id' });
  if (error) {
    lastSent = '';
    say(error);
  }
}

async function load() {
  const api = await backend();
  const [progress, saved] = await Promise.all([
    api.from('learning_progress').select('scenarios, experiments').maybeSingle(),
    api.from('saved_comparisons').select('id, scenario_id, name, inputs, paths').order('created_at', { ascending: false }),
  ]);
  say(progress.error ?? saved.error);
  const row = progress.data as { scenarios: string[]; experiments: string[] } | null;
  useAccount.setState({
    scenarios: row?.scenarios ?? [],
    experiments: row?.experiments ?? [],
    saved: (saved.data ?? []) as StoredComparison[],
  });
  lastSent = JSON.stringify([row?.scenarios ?? [], row?.experiments ?? []]);
  await syncProgress();
}

let watching = false;

/** Reads the session and, when there is one, the saved rows. */
export async function connect() {
  if (!accountsAvailable || useAccount.getState().status === 'checking') return;
  useAccount.setState({ status: 'checking' });
  const { data, error } = await (await backend()).auth.getSession();
  const user = data?.session?.user;
  if (!user) {
    useAccount.setState({ status: 'out', ...EMPTY });
    return say(error);
  }
  localStorage.setItem(FLAG, '1');
  useAccount.setState({ status: 'in', email: user.email ?? '' });
  if (!watching) {
    watching = true;
    useLab.subscribe((s, before) => {
      if (s.paths !== before.paths || s.outcomes !== before.outcomes) void syncProgress();
    });
  }
  await load();
}

export async function signIn(email: string, password: string) {
  const { error } = await (await backend()).auth.signIn.email({ email, password });
  if (error) return say(error);
  await connect();
}

export async function signUp(email: string, password: string) {
  const { error } = await (await backend()).auth.signUp.email({
    email,
    password,
    name: 'Learner',
    callbackURL: `${location.origin}/?account=verified`,
  });
  if (error) return say(error);
  localStorage.setItem(FLAG, '1');
  say(null, 'Check your email and open the link to confirm your account.');
}

export async function requestReset(email: string) {
  const { error } = await (await backend()).auth.requestPasswordReset({ email, redirectTo: `${location.origin}/?account=reset` });
  say(error, 'If that address has an account, a reset link is on its way.');
}

export async function resetPassword(token: string, newPassword: string) {
  const { error } = await (await backend()).auth.resetPassword({ token, newPassword });
  say(error, 'Password changed. You can sign in now.');
  return !error;
}

export async function signOut() {
  const { error } = await (await backend()).auth.signOut();
  if (error) return say(error);
  localStorage.removeItem(FLAG);
  lastSent = '';
  useAccount.setState({ status: 'out', notice: '', ...EMPTY });
}

export async function saveComparison(name: string) {
  const { scenarioId, values, ownPatterns } = useLab.getState();
  const row = { name: name.slice(0, 60), ...toSaved(scenarioId, values[scenarioId], ownPatterns[scenarioId]) };
  const { data, error, status } = await (await backend()).from('saved_comparisons').insert(row).select('id, scenario_id, name, inputs, paths').single();
  if (error) return useAccount.setState({ notice: error.code === '23514' || status === 409 ? 'Not saved. You can keep up to 20 comparisons.' : explain({ code: error.code, status }) });
  useAccount.setState((s) => ({ saved: [data as StoredComparison, ...s.saved], notice: 'Comparison saved.' }));
}

export async function removeComparison(id: number) {
  const { error } = await (await backend()).from('saved_comparisons').delete().eq('id', id);
  if (error) return say(error);
  useAccount.setState((s) => ({ saved: s.saved.filter((c) => c.id !== id), notice: 'Removed.' }));
}

export async function deleteSavedData() {
  const api = await backend();
  const { email } = useAccount.getState();
  if (!email) return;
  // Row level security limits both to the signed-in person's rows; the filters are required syntax.
  const results = await Promise.all([api.from('saved_comparisons').delete().gt('id', 0), api.from('learning_progress').delete().neq('owner_id', '')]);
  const error = results.find((r) => r.error)?.error;
  if (error) return say(error);
  forgotten = new Set([...Object.keys(useLab.getState().paths), ...Object.keys(useLab.getState().outcomes)]);
  lastSent = '';
  useAccount.setState({ scenarios: [], experiments: [], saved: [], notice: 'Your saved data has been deleted.' });
}
