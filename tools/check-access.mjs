/**
 * Checks that one account cannot read or change another's rows. Run against the local stack or
 * preview only, with two verified test users that already exist and are deleted afterwards.
 *
 * AMPLIFY_BACKEND_URL, AMPLIFY_BACKEND_PUBLISHABLE_KEY, CHECK_EMAIL_A, CHECK_EMAIL_B, CHECK_PASSWORD
 */
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';

const { CHECK_EMAIL_A, CHECK_EMAIL_B, CHECK_PASSWORD } = process.env;
const inputs = { a: { switches: 2 }, b: { switches: 9 } };
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : `  (${detail})`}`);
};
const refused = (r) => Boolean(r.error) || r.data?.length === 0;

async function signedIn(email) {
  const api = createClientFromEnv();
  const { error } = await api.auth.signIn.email({ email, password: CHECK_PASSWORD });
  if (error) throw new Error(`sign-in failed: ${error.code ?? error.message}`);
  const { data } = await api.auth.getSession();
  return { api, id: data.session.user.id };
}

const anon = createClientFromEnv();
const a = await signedIn(CHECK_EMAIL_A);
const b = await signedIn(CHECK_EMAIL_B);

try {
  const row = { scenarios: ['doomscrolling'], experiments: [] };
  const first = await a.api.from('learning_progress').upsert(row, { onConflict: 'owner_id' }).select();
  check('owner can save progress', !first.error && first.data.length === 1, first.error?.message);
  const again = await a.api.from('learning_progress').upsert({ ...row, experiments: ['stroop'] }, { onConflict: 'owner_id' }).select();
  check('owner can update progress', !again.error && again.data[0].experiments[0] === 'stroop', again.error?.message);

  const saved = await a.api.from('saved_comparisons').insert({ scenario_id: 'switching', name: 'access check', inputs }).select('id').single();
  check('owner can save a comparison', !saved.error, saved.error?.message);
  const id = saved.data?.id;

  check('other user reads no progress', (await b.api.from('learning_progress').select('*')).data?.length === 0);
  check('other user reads no comparisons', (await b.api.from('saved_comparisons').select('id')).data?.length === 0);
  check('other user cannot update progress', refused(await b.api.from('learning_progress').update({ scenarios: [] }).eq('owner_id', a.id).select()));
  check('other user cannot delete a comparison', refused(await b.api.from('saved_comparisons').delete().eq('id', id).select('id')));
  check('other user cannot write as the owner', Boolean((await b.api.from('saved_comparisons').insert({ owner_id: a.id, scenario_id: 'switching', name: 'x', inputs })).error));
  check('other user cannot create progress for the owner', Boolean((await b.api.from('learning_progress').insert({ owner_id: a.id })).error));
  check('owner still has the comparison', (await a.api.from('saved_comparisons').select('id').eq('id', id)).data?.length === 1);

  check('anonymous cannot read progress', refused(await anon.from('learning_progress').select('*')));
  check('anonymous cannot read comparisons', refused(await anon.from('saved_comparisons').select('id')));
  check('anonymous cannot write', Boolean((await anon.from('saved_comparisons').insert({ scenario_id: 'switching', name: 'x', inputs })).error));

  const measured = await a.api.from('saved_comparisons').insert({ scenario_id: 'switching', name: 'x', inputs: { a: { measured: 300 }, b: {} } });
  check('database refuses a lab measurement', Boolean(measured.error));
  const long = await a.api.from('saved_comparisons').insert({ scenario_id: 'switching', name: 'x'.repeat(61), inputs });
  check('database refuses an over-long name', Boolean(long.error));

  for (let i = 0; i < 19; i++) await a.api.from('saved_comparisons').insert({ scenario_id: 'switching', name: `n${i}`, inputs });
  const extra = await a.api.from('saved_comparisons').insert({ scenario_id: 'switching', name: 'one too many', inputs });
  check('database stops at 20 comparisons', Boolean(extra.error), `status ${extra.status}`);
} finally {
  for (const { api } of [a, b]) {
    await api.from('saved_comparisons').delete().gt('id', 0);
    await api.from('learning_progress').delete().neq('owner_id', '');
  }
}

console.log(failed ? `${failed} check(s) failed` : 'All access checks passed');
process.exitCode = failed ? 1 : 0;
