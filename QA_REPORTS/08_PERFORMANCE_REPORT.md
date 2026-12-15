# Performance report

The clean default production build emitted a 663.11 kB main script, 185.09 kB gzip, and 95.14 kB CSS, 18.76 kB gzip. Firebase entry code is a separate 96.73 kB script, 28.94 kB gzip. Vite issued its existing chunk-size warning. These are build artifact sizes.

Three Chromium localhost development navigations to the demo entry produced TTFB values of 3.1, 3.7 and 5.1 ms and FCP values of 624, 640 and 608 ms. Median FCP was 624 ms. These are unthrottled lab observations. They exclude connected authentication, production caching and device-specific performance.

LCP, INP, CLS, Total Blocking Time, memory under sustained use, provider latency and query efficiency remain open. Prioritize a representative POS cold start on the shop device before approving optimization work.

[Timing samples](test-results/chromium-workflows.json) · [Build log](logs/build.log)
