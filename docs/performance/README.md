# Performance

## Lighthouse (run manually / CI)
Run against production (3 runs each, take median):

```bash
# Mobile
npx --yes lighthouse https://ev-academy-1fed.vercel.app/ --output=json --output=html --output-path=docs/performance/home-mobile --chrome-flags="--headless=new --no-sandbox"
# Desktop
npx --yes lighthouse https://ev-academy-1fed.vercel.app/ --output=json --output=html --output-path=docs/performance/home-desktop --preset=desktop --chrome-flags="--headless=new --no-sandbox"
```

Pages to test: `/`, `/courses`, `/courses/hv-safety`, `/blog`, one blog post, `/services`, `/careers`, `/contact`, `/auth/login`, `/auth/register`.

Targets (mobile): Performance >= 85, Accessibility >= 95, Best Practices >= 95, SEO = 100. CWV: LCP < 2.5s, CLS < 0.1, TBT low.

**This environment did not run Lighthouse (Chrome not installed).** Use the GitHub Actions `Lighthouse (production)` workflow or run locally.

## Backend latency (local only)
Start local backend with temp data, then:
```bash
npx --yes autocannon -c 20 -d 30 http://localhost:5050/api/courses
npx --yes autocannon -c 20 -d 30 http://localhost:5050/api/blog
npx --yes autocannon -c 20 -d 30 http://localhost:5050/healthz
```
Report p50/p95/p99 latency and req/sec. Do not run load tests against production.

## Render cold start (production, read-only)
Measure first request after idle:
```bash
curl -o /dev/null -s -w "time_total=%{time_total} http_code=%{http_code}\n" https://ev-academy-backend.onrender.com/healthz
```
Repeat after idle period; document the warm vs cold time.
