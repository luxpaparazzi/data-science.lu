import { pathToFileURL } from "node:url";

const API = "https://api.github.com/repos/luxpaparazzi/data-science.lu";

export function acceptedFromLog(log) {
  const lines = log.split(/\r?\n/);
  const hasSubmittedUrls = lines.some((line) => /^\S+ SUBMIT https:\/\/www\.data-science\.lu\/\S+$/.test(line));
  const candidates = [];
  const batches = [];
  let noChanges = false;
  let pending = [];
  for (const line of lines) {
    const candidate = line.match(/^\S+ (?:NEW|MODIFIED|DELETED) (https:\/\/www\.data-science\.lu\/\S+)$/);
    if (candidate) candidates.push(candidate[1]);
    const submitted = line.match(/^\S+ SUBMIT (https:\/\/www\.data-science\.lu\/\S+)$/);
    if (submitted) pending.push(submitted[1]);
    const accepted = line.match(/^(\S+) IndexNow accepted (\d+) URLs \(HTTP (200|202)/);
    if (accepted) {
      const batch = { time: accepted[1], count: Number(accepted[2]), status: Number(accepted[3]) };
      if (hasSubmittedUrls) {
        if (pending.length !== batch.count || new Set(pending).size !== pending.length) {
          throw new Error("Cannot match accepted IndexNow batch to the logged submitted URLs");
        }
        batch.urls = pending;
        pending = [];
      }
      batches.push(batch);
    }
    if (/^\S+ Submitted: 0; (?:manifest remains unchanged|reconciled manifest saved)\.$/.test(line)) noChanges = true;
  }
  if (hasSubmittedUrls) return { noChanges, batches };
  candidates.sort();
  const count = batches.reduce((total, batch) => total + batch.count, 0);
  if (new Set(candidates).size !== candidates.length || count > candidates.length) {
    throw new Error("Cannot match accepted IndexNow batches to the logged candidate URLs");
  }
  let offset = 0;
  return {
    noChanges,
    batches: batches.map((batch) => {
      const urls = candidates.slice(offset, offset + batch.count);
      offset += batch.count;
      return { ...batch, urls };
    }),
  };
}

export async function reportLastDeployment(fetcher = fetch, token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN) {
  const headers = { accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" };
  if (token) headers.authorization = `Bearer ${token}`;
  const get = async (url) => {
    const response = await fetcher(url, { headers, signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status} for ${url}`);
    return response;
  };
  const runs = await (await get(`${API}/actions/workflows/static.yml/runs?event=push&branch=main&per_page=1`)).json();
  const run = runs.workflow_runs?.[0];
  if (!run) throw new Error("GitHub returned no main-branch deployment runs");
  console.log(`Latest GitHub deployment run: ${run.html_url}`);
  console.log(`Started: ${run.run_started_at}; status: ${run.status}; conclusion: ${run.conclusion ?? "pending"}.`);
  const jobs = await (await get(`${API}/actions/runs/${run.id}/jobs?per_page=100`)).json();
  const job = jobs.jobs?.find((item) => item.name === "indexnow");
  if (!job) {
    console.log("The latest run has no IndexNow job yet; no submission can be confirmed.");
    return;
  }
  console.log(`IndexNow job: ${job.status}; conclusion: ${job.conclusion ?? "pending"}; completed: ${job.completed_at ?? "pending"}.`);
  if (job.status !== "completed") {
    console.log("The IndexNow job has not completed; its submission outcome is not yet known.");
    return;
  }
  let response;
  try {
    response = await get(`${API}/actions/jobs/${job.id}/logs`);
  } catch (error) {
    throw new Error(`Cannot read IndexNow job logs. A GitHub token with Actions read access may be required. ${error.message}`);
  }
  const result = acceptedFromLog(await response.text());
  if (!result.batches.length) {
    console.log(result.noChanges
      ? "No URLs were submitted: changes were absent or reconciled."
      : "No URLs are confirmed as accepted in the job log; inspect the job for errors or an unknown outcome.");
    return;
  }
  for (const batch of result.batches) {
    console.log(`IndexNow accepted ${batch.count} URLs at ${batch.time} (HTTP ${batch.status}${batch.status === 202 ? "; key validation pending" : ""}):`);
    for (const url of batch.urls) console.log(`  ${url}`);
  }
  if (job.conclusion !== "success") console.warn("The job did not succeed; other requests may have an unknown outcome.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  reportLastDeployment().catch((error) => {
    console.error(`Last deployment report unavailable: ${error.message}`);
    process.exitCode = 1;
  });
}
