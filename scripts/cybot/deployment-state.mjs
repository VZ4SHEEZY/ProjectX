/** Pure, provider-safe deployment state selectors used by the CI watchers. */
export function selectGitHubWorkflowRuns(runs, shaPrefix, branch) {
  const matching = runs.filter(r => String(r.head_sha || '').startsWith(shaPrefix)
    && (!branch || r.head_branch === branch));
  return matching.sort((a, b) => String(a.name).localeCompare(String(b.name))
    || Number(a.run_number || 0) - Number(b.run_number || 0));
}

export function evaluateGitHubRuns(runs) {
  const current = new Map();
  const history = runs.map(({ run, attempts }) => {
    const workflow = String(run.workflow_id ?? run.name ?? run.id);
    const latestAttempt = attempts.at(-1) || { status: 'unknown', conclusion: null };
    const previous = current.get(workflow);
    if (!previous || Number(run.run_number || 0) > Number(previous.run.run_number || 0)) {
      current.set(workflow, { run, latestAttempt });
    }
    return {
      workflow: run.name || workflow,
      runNumber: run.run_number || run.id,
      attempts: attempts.map(a => ({
        number: a.attempt,
        status: a.status,
        conclusion: a.conclusion || 'none',
      })),
    };
  });
  let state = 'success';
  for (const { latestAttempt } of current.values()) {
    if (latestAttempt.status !== 'completed') state = 'pending';
    else if (latestAttempt.conclusion !== 'success') return { state: 'failed', history };
  }
  return { state, history };
}

export function selectVercelDeployments(deployments, shaPrefix, branch) {
  return deployments.filter(d => String(d.meta?.githubCommitSha || '').startsWith(shaPrefix)
    && (!d.meta?.githubCommitRef || d.meta.githubCommitRef === branch))
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
}

export function classifyVercelDeployment(latest) {
  if (!latest) return 'waiting';
  if (latest.readyState === 'READY') return 'ready';
  if (latest.readyState === 'ERROR' || latest.readyState === 'CANCELED') return 'failed';
  return 'pending';
}
