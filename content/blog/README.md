# EV Academy blog content batch (30 posts)

This folder contains 30 blog posts (one per day) for EV Academy, plus frontmatter used by the scheduling script.

## How the batch is organised

- Files: `content/blog/NN-<slug>.md` (01 to 30)
- Order/topic list follows the 30-day plan (EV basics, high-voltage safety, batteries/charging, drive/wiring, platform/visibility).
- Each post has frontmatter: `title`, `slug`, `excerpt`, `seoTitle`, `seoDescription`, `tags`, `primaryKeyword`, `day`.
- Body starts with a **Short answer** paragraph (no H1 in body), then H2/H3 sections, **Key takeaways**, **FAQ**, and a **Next step**.

## Validate content

From the repo root:

```bash
node scripts/validate-blog-content.mjs
```

The validator fails (non-zero) if a post breaks the required word/structure/SEO/link/banned-word rules. It prints a per-post table.

## Schedule posts (admin API)

The scheduler reads credentials from environment variables only (never stored/logged):

- `BLOG_API_URL` (example: `https://your-api.onrender.com`)
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

Dry run (no changes):

```bash
BLOG_API_URL="https://your-api.onrender.com" ADMIN_EMAIL="admin@example.com" ADMIN_PASSWORD="***" node scripts/schedule-blog-posts.mjs --dry-run
```

Real run:

```bash
BLOG_API_URL="https://your-api.onrender.com" ADMIN_EMAIL="admin@example.com" ADMIN_PASSWORD="***" node scripts/schedule-blog-posts.mjs
```

Options:
- `--dry-run` prints the plan (day, local IST time, UTC time, title, slug) and changes nothing.
- `--only <day>` schedules/publishes only that day (1-30).
- `--unschedule-all` moves this batch back to draft (matched by slug).

Scheduling rules:
- Day 1 = today, day N = today + (N-1) days, at 10:00 India time (Asia/Kolkata, UTC+5:30).
- If today's 10:00 IST has already passed when the script runs, day 1 is published immediately and days 2-30 are scheduled for the following mornings at 10:00 IST.
- Idempotent: if a slug already exists, it is skipped.

## Review posts before publishing

1. Run the validator.
2. Run the scheduler with `--dry-run` and confirm dates/titles/slugs.
3. Review `content/blog/CONTENT_REVIEW.md` for technical claims that need human confirmation.
4. Spot-check a few posts in the admin editor (preview, links, SEO fields).

## Change a post after scheduling

- **Before it goes live:** edit in `/admin/blog` (or update the markdown and re-run with care). You can unschedule with the admin UI or `--unschedule-all` for the batch.
- **After it goes live:** edit the post in `/admin/blog` and save. Public pages/sitemap/llms/RSS use the live post data; the public site cache refreshes within the normal blog cache window.
- If you need to replace content for a scheduled post that already exists, delete/unpublish it in admin, then run the scheduler again for that day with `--only <day>`.

## Batch 2 (60 posts, days 31-90)

Batch 2 lives in `content/blog/batch2/` and follows the same rules. Validate all batches:

```bash
node scripts/validate-blog-content.mjs
```

Dry run batch 2, continuing one-per-day after the last currently scheduled post:

```bash
BLOG_API_URL="https://ev-academy-backend.onrender.com" ADMIN_EMAIL="admin@example.com" read -s ADMIN_PASSWORD && export ADMIN_PASSWORD && node scripts/schedule-blog-posts.mjs --batch 2 --continue-after-last --dry-run
```

Real schedule (after reviewing dry run):

```bash
BLOG_API_URL="https://ev-academy-backend.onrender.com" ADMIN_EMAIL="admin@example.com" read -s ADMIN_PASSWORD && export ADMIN_PASSWORD && node scripts/schedule-blog-posts.mjs --batch 2 --continue-after-last
```

Options for batch 2:
- `--batch 2` reads `content/blog/batch2`.
- `--continue-after-last` finds the last scheduled/published post and continues at 10:00 IST the next day.
- `--only <day>` supports 1-90 (use the post's `day` value).
- `--dry-run` and `--unschedule-all` work the same way.

## Queue warning

- Admin dashboard shows "Blog queue" (scheduled count, last scheduled date, days remaining) and warns when fewer than 7 days remain.
- Daily report email includes blog queue status.
- GitHub Actions workflow `Blog queue check` runs weekly (and manually) and opens a GitHub issue "Blog queue running low" when fewer than 7 days remain (or comments on the existing open issue). It uses existing repo secrets `BACKEND_URL` and `REPORT_CRON_SECRET`.
