# Automation guide

Use Node 24, already installed npm dependencies, and an already available Playwright module and supported browser. The harness uses the checked-in disposable fixture. Browser requests are limited to the loopback QA origin, and each workflow runs in a fresh context.

Create a clean source export into a new directory, and use dependencies installed against the project lockfile. The examples assume tracked application source and fixture files at the chosen revision. Set the server working directory to the export before launching Vite. Its middleware resolves provider variables from that working directory. Confirm the directory contains no `.env`, `.env.local`, or `.vercel`.

```sh
qa_checkout=$(mktemp -d /tmp/gunam-browser-qa.XXXXXX)
git archive HEAD | tar -xf - -C "$qa_checkout"
ln -s "$PWD/node_modules" "$qa_checkout/node_modules"
(
  cd "$qa_checkout"
  env -i PATH="$PATH" VITE_POS_AUTH_MODE=demo POS_AUTH_MODE=demo \
    npm run dev -- --host 127.0.0.1 --port 4188 --strictPort
)
```

In a second terminal at the original project root, use a new output directory per run and verify the four credential-free API assertions before running a browser suite.

```sh
export POS_QA_REPORT="$(mktemp -d /tmp/gunam-browser-evidence.XXXXXX)"
# Optional when Playwright is provided outside the repository.
# export POS_QA_PLAYWRIGHT=/absolute/path/to/playwright
node qa/local-api-audit.mjs
node qa/browser-audit.mjs workflows
node qa/browser-audit.mjs extended
node qa/browser-audit.mjs layout
POS_QA_ENGINE=chrome POS_QA_CASES=S01,F01 node qa/browser-audit.mjs workflows
```

The layout suite currently includes the assertions for QA-01 and QA-02, so a nonzero exit is expected while either defect reproduces. View failure screenshots and zipped Playwright traces in the chosen output folder. Use `POS_QA_CASES` with comma-separated case IDs for targeted reruns. Use `npm test -- --run` and `npm run build` from the clean export for the baseline. The report stores the actual executed cases, console warnings and errors, API/HTTP failures, and browser inventory in JSON.

## Headed, serial control audit

On a machine with a working desktop display, set `POS_QA_HEADED=1`. These runners use one browser and execute cases sequentially. Use the verified clean demo server on 4188 for the workflow and contract runners.

```sh
export POS_QA_HEADED=1
export POS_QA_REPORT="$(mktemp -d /tmp/gunam-headed-evidence.XXXXXX)"
node qa/local-api-audit.mjs
node qa/browser-audit.mjs workflows
node qa/browser-audit.mjs extended
node qa/browser-audit.mjs controls
node qa/browser-audit.mjs layout
node qa/interaction-audit.mjs
node qa/write-control-matrix.mjs
```

The individual runner records the action result, browser console and relevant network events per control, with screenshots and route traces on failure. Browser storage is seeded from the disposable fixture on page loads. The runner uses the same origin for page navigation and blocks API and off-origin requests. Developer connection forms are covered separately on the clean local server by a scripted case that asserts the unconfigured API responses.

Use `POS_QA_ROUTES=/products,/settings` for selected routes. To resume a stopped interaction run after its last complete page, set `POS_QA_RESUME=1` and reuse the evidence directory. Review the last page for interrupted rows before resuming. The individual runner also accepts `POS_QA_ORIGIN=http://127.0.0.1:4190` or port 4191 for a credential-free build served by Vite Preview.

## Resume suites

Use a fresh evidence directory for each batch. Run `node qa/browser-audit.mjs resume` with the credential-free 4188 demo. Run `node qa/browser-audit.mjs resume-ui` at the same origin with `POS_QA_CASES=D09,D10,D11,D12`. D13 uses the credential-free build preview on port 4190. Run it with `POS_QA_ORIGIN=http://127.0.0.1:4190 POS_QA_CASES=D13 node qa/browser-audit.mjs resume-ui`. The separate `resume-edge` suite runs against that preview with the same origin setting. Preview results include a `-preview` filename suffix. Set `POS_QA_HEADED=1` to match the recorded run. [Case disposition and evidence](resume/EXECUTION_SUMMARY.md)
