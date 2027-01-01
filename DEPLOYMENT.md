# Publishing GridironIQ on GitHub Pages

## Enable Pages

In the repository: **Settings > Pages > Build and deployment > Source: GitHub
Actions**.

## Allow the weekly model commit

**Settings > Actions > General > Workflow permissions: Read and write.**
If `main` is branch-protected, allow GitHub Actions to push to it.

## Publish

**Actions > Deploy site > Run workflow.** (The run started by your first push
fails if Pages was not yet enabled; this re-run fixes it.) The site appears at
`https://YOUR_NAME.github.io/gridiron-iq/`.

## Schedule

| Workflow | When | What |
|---|---|---|
| Deploy site | every push to main, or manually | download, predict, validate, build, publish |
| Update data | daily 10:17 UTC, or manually | the same, on fresh data |
| Train models | Wednesdays 11:41 UTC, or manually | retrain, commit if changed, publish |

A failed run publishes nothing, so the previous site stays online. GitHub emails
you about failures. GitHub pauses schedules in public repositories after 60 days
without repository activity; re-enable them on the Actions tab.

## Secrets

The website needs none. `KAGGLE_API_TOKEN` (Settings > Secrets and variables >
Actions) is only used by the optional `verify_research` box in **Train models**,
and only if you add the research code to a repository. The clean copy leaves it
out, so you do not need the secret.

## Troubleshooting

- *404 on the whole site:* Pages source is not set to GitHub Actions, or the first deploy has not finished.
- *Refreshing a player page:* handled by `404.html`; the browser shows the page although the server reports status 404.
- *Data step fails:* nflverse or the GitHub API was unavailable; re-run later.
