# Backend security

Current access is required on each protected request. Employee business reads use named scopes and page responses of at most 64 rows and 1 MiB. Record patches are bounded and grouped into existing integrity transactions. Current role and version are checked inside employee write transactions. Account administration, backups, legacy full snapshots and protected decisions are Owner-only. Financial, warranty and lease write gates still apply.
