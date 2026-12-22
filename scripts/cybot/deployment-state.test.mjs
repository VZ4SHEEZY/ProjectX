import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyVercelDeployment,
  evaluateGitHubRuns,
  selectGitHubWorkflowRuns,
  selectVercelDeployments,
} from './deployment-state.mjs';

test('GitHub keeps all matching workflow runs and filters other refs', () => {
  const selected = selectGitHubWorkflowRuns([
    { id: 1, workflow_id: 4, run_number: 1, head_sha: 'abc111', head_branch: 'discover-direct' },
    { id: 2, workflow_id: 4, run_number: 2, head_sha: 'abc111', head_branch: 'discover-direct' },
    { id: 3, workflow_id: 4, run_number: 3, head_sha: 'abc111', head_branch: 'master' },
    { id: 4, workflow_id: 4, run_number: 4, head_sha: 'def222', head_branch: 'discover-direct' },
  ], 'abc', 'discover-direct');
  assert.deepEqual(selected.map(run => run.id), [1, 2]);
});

test('GitHub distinguishes a failed attempt followed by a successful retry', () => {
  const result = evaluateGitHubRuns([{
    run: { id: 10, workflow_id: 2, run_number: 10, name: 'CI' },
    attempts: [
      { attempt: 1, status: 'completed', conclusion: 'failure' },
      { attempt: 2, status: 'completed', conclusion: 'success' },
    ],
  }]);
  assert.equal(result.state, 'success');
  assert.deepEqual(result.history[0].attempts.map(a => a.conclusion), ['failure', 'success']);
});

test('GitHub current run state is not hidden by an older successful run', () => {
  const result = evaluateGitHubRuns([
    { run: { id: 20, workflow_id: 2, run_number: 20, name: 'CI' }, attempts: [{ attempt: 1, status: 'completed', conclusion: 'success' }] },
    { run: { id: 21, workflow_id: 2, run_number: 21, name: 'CI' }, attempts: [{ attempt: 1, status: 'completed', conclusion: 'failure' }] },
  ]);
  assert.equal(result.state, 'failed');
  assert.equal(result.history.length, 2);
});

test('Vercel newest error overrides older ready; a newer successful retry wins', () => {
  const deployment = (uid, createdAt, readyState) => ({
    uid, createdAt, readyState, errorMessage: 'MUST_NOT_ESCAPE',
    meta: { githubCommitSha: 'abc111', githubCommitRef: 'discover-direct' },
  });
  const matches = selectVercelDeployments([
    deployment('old-ready', 1, 'READY'),
    deployment('new-error', 2, 'ERROR'),
  ], 'abc', 'discover-direct');
  assert.equal(classifyVercelDeployment(matches[0]), 'failed');
  assert.deepEqual(matches.map(d => d.uid), ['new-error', 'old-ready']);

  const retried = selectVercelDeployments([...matches, deployment('retry-ready', 3, 'READY')], 'abc', 'discover-direct');
  assert.equal(classifyVercelDeployment(retried[0]), 'ready');
  assert.deepEqual(retried.map(d => d.uid), ['retry-ready', 'new-error', 'old-ready']);
});
