# Technical debt and release priorities

| Priority | Existing finding | Proposed treatment |
|---|---|---|
| 1 | Connected identity, transaction, media and recovery evidence is missing | Close isolated acceptance before release. Any verified security or integrity failure takes precedence over cleanup work. |
| 2 | Firefox, WebKit, Edge and native Safari not verified in the independent pass. Full accessibility verification is open. | Exercise the actual counter browser and keyboard, contrast and assistive technology on critical paths. Broader browser coverage can follow risk and client requirements. |
| 3 | 138 Biome errors and 83 warnings in the independent run. No npm lint script. | Triage diagnostics individually. Prioritize verified correctness or accessibility issues. Treat style findings as maintenance work. |
| 3 | React Router warning existed in the draft-protection flow. | Keep the passing draft regression as baseline and investigate the warning before a router change. |
| 3 | 663.29 kB minified main chunk in the independent build. | Measure on the counter device. Consider small route boundaries only if measurements justify a change. |

Request approval for remediation after triage. No dependency, formatter, architecture or application changes were made in this phase. [Independent baseline](../release-verification/RELEASE_READINESS.md)
