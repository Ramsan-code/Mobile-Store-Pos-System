# Business volume projection

The owner supplied planning assumptions of **30 sales/day × 30 operating days/month = 900 sales/month**, with **10,800/year** and **32,400 over three years**. These are estimates for sizing. The comparison volumes use the same 360 operating days per year. The matrix gives compact Owner read response size in decimal MB. Measured cases include the two bundled sales. Estimates beyond the measured range assume the last measured slope and cannot establish runtime headroom.

| Daily sales | Years | Retained sales | Owner read MB | Evidence |
|---:|---:|---:|---:|---|
| 10 | 1 | 3,600 | 3.81 | Interpolated |
| 10 | 3 | 10,800 | 11.39 | Measured |
| 10 | 5 | 18,000 | 18.97 | Interpolated |
| 30 | 1 | 10,800 | 11.39 | Measured |
| 30 | 3 | 32,400 | 34.12 | Measured |
| 30 | 5 | 54,000 | 56.86 | Measured |
| 50 | 1 | 18,000 | 18.97 | Interpolated |
| 50 | 3 | 54,000 | 56.86 | Measured |
| 50 | 5 | 90,000 | 94.73 | Extrapolated |
| 100 | 1 | 36,000 | 37.91 | Interpolated |
| 100 | 3 | 108,000 | 113.67 | Extrapolated |
| 100 | 5 | 180,000 | 189.43 | Extrapolated |

Near the caps, interpolation between the 2,500 and 4,500 local runs puts the app's 4 MiB save ceiling at approximately **3,961 added sales**, the default 4.5 MB read ceiling at **4,252**, and the default 4.5 MB backup response ceiling at **3,828** for this fixture. At 30 per day those correspond to about 132, 142, and 128 operating days respectively. These are risk estimates and depend on lines per sale, cost snapshots, credit records, other collections and actual Vercel configuration. The observed 2,500-save pass and 4,500-save rejection bracket the failure. At the owner's three-year planning case the measured read was **34.12 MB**, full save was rejected at **34.12 MB**, Atlas backup returned **37.88 MB**, and the browser portable file was **52.50 MB**. Capacity requires bounded transport and independent recovery before release.

[Capacity measurements](test-results/capacity.json) · [Hosting limits](https://vercel.com/docs/functions/limitations#response-body-size)
