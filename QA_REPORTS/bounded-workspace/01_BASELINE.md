# Phase 09B baseline

Base Git revision `7a6488b9c9c759ed518678e40ba4a8af91a977a8` plus the existing uncommitted Phase 09A validation, QA and documentation work. The previous verified baseline is 124 Vitest passes, ten headed Chromium cases, successful TypeScript and Vite builds, and unchanged Biome findings. The Phase 09A changes and evidence are preserved. [Phase 09A verification](../capacity-remediation/02_REGRESSION_RESULTS.md)

Before Stage A, Firebase session validation loaded `read` for the entire workspace. Refresh repeated that call. `checkout` and `lookup_checkout` returned the full role-projected workspace and receipt. `save` sent and returned full workspaces and `backup` returned an Owner snapshot. The latter two actions and historical route readback are addressed by later stages. [Existing path inventory](../capacity-remediation/03_WORKSPACE_PAYLOAD_ANALYSIS.md)

At 32,400 added sales the baseline measured 34,123,295 response bytes for `read`, 164 request bytes and 34,125,099 response bytes for checkout, and 34,125,099 response bytes for checkout lookup. The prior loopback checkout took 734 ms in a single sample. It did not include hosted or live provider latency. [Baseline payload samples](../capacity-remediation/test-results/capacity.json)
