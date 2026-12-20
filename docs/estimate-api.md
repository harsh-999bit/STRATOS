# Estimation API

POST a Workload Builder profile as JSON to `/api/estimate`. The body can be the workload itself or an object containing `workload` and optional `costSettings`.

```json
{
  "workload": {
    "name": "Campus API",
    "category": "Web API",
    "description": "Campus application API",
    "dailyActiveUsers": 8000,
    "peakConcurrentUsers": 600,
    "averageRequestsPerSecond": 40,
    "averageProcessingMs": 120,
    "trafficPattern": "steady",
    "hourlyRequestsPerSecond": [40,40,40,40,40,40,40,40,40,40,40,40,40,40,40,40,40,40,40,40,40,40,40,40],
    "cpuCores": 4,
    "ramGb": 16,
    "storageGb": 200,
    "monthlyOutboundGb": 500,
    "availability": "99.9",
    "dataSensitivity": "internal",
    "osControl": "none",
    "campusDataResidency": false,
    "monthlyBudgetInr": 50000
  },
  "costSettings": {
    "saasBillableUsers": 125,
    "resourceAssumptions": {
      "saas": { "storage": "rate-card", "transfer": "not-separately-billed" },
      "onPrem": { "storage": "rate-card", "transfer": "rate-card" }
    }
  }
}
```

Resource assumptions accept `unknown`, `rate-card`, or `not-separately-billed`. Omit `costSettings` to leave subscription count and applicable resource charges unknown. The response includes five `options`, with `null` amounts for unresolved charges and totals. Amounts are monthly INR.

Errors contain an `error` object with `code`, `message`, and optional `details`. Invalid JSON returns 400, an oversized body returns 413, and invalid workload or pricing inputs return 422.

GET `/health` or `/api/health` for the CloudWise roll number, problem number and deployed commit SHA. Vercel supplies `VERCEL_GIT_COMMIT_SHA` at runtime. Other deployments can set `GIT_COMMIT_SHA` to the deployed full Git SHA. When no valid SHA is available, `commit` is null.
