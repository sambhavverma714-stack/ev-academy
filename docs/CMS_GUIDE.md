# EV Academy CMS Guide (Admin)

This guide explains how a non-technical admin can manage the EV Academy website.

## 1. Log in

1. Open the website and go to **Log in**.
2. Sign in with your admin/staff email and password.
3. Open **Admin Dashboard** (`/admin/dashboard`).
4. You will only see the sections your role can manage.

## 2. Roles and permissions

- **Admin**: full access, including settings, staff, activity log, and all content.
- **Editor**: pages, services, blog, FAQs, clients/partners, testimonials, media.
- **HR**: careers/jobs and applications.
- **Support**: enquiries.

If you need access, ask an admin to create or update your staff account.

## 3. Edit the 10 website pages

### Home
- Home uses existing EV Academy content plus CMS-managed sections where configured.
- Use **Settings** for company name/tagline/contact details and announcement bar.
- Use **Testimonials**, **Clients & Partners**, **Blog**, and **Services** to control the content shown on related public sections.

### About Us
- Go to **Pages** content areas via dashboard links: **Team**, **Milestones**, **Achievements**.
- Add/edit items, set status to **Published** to show them.
- Mission/vision can be updated in **Settings**.

### Services / Products
- Go to **Services**.
- Click **New** to add a service/solution.
- Fill title, slug, summary, description (Markdown), features (one per line), price label, image URL/alt, status.
- Set status to **Published** and Save.
- EV Academy programmes on the Services page come from the live course catalogue (prices/hours/levels are managed in the existing Courses admin).

### Blog / Insights
- Go to **Blog**.
- Create/edit posts, upload/select a cover image, publish now or schedule.
- If no cover image is uploaded, a branded generated cover is used automatically.

### Careers
- Go to **Careers**.
- Create a job with title, slug, type, location, department, description, requirements, closing date, and status.
- Publish the job to show it on `/careers`.
- If there are no published jobs, the site shows an honest "No open roles right now" message and a talent pool form.

### Contact Us
- Go to **Settings** to update contact email/phone/address/support hours/map link (leave empty to hide).
- Go to **Enquiries** to view contact form submissions, update status (new/in-progress/closed), add notes, or delete.

### Clients / Partners
- Go to **Clients & Partners**.
- Add name, type (client/partner/alliance), logo, website, description, status.
- Publish to show on `/partners` (and future home strips where enabled).

### Testimonials / Reviews
- Go to **Testimonials**.
- Add name, role/company, quote, optional rating/story/photo.
- Tick **Permission confirmed** only when you have permission to publish the testimonial.
- Publish to show on `/testimonials`. Unconfirmed testimonials are never shown publicly.

### FAQs
- Go to **FAQs**.
- Add/edit question, answer, category, order, status.
- Keep answers clear (40–60 words, direct answer first).
- Publish to show on `/faq`.

### Privacy Policy / Terms of Service
- Go to **Pages**.
- Edit the `privacy-policy` or `terms-of-service` page.
- Body uses Markdown. Set effective date and status to Published.
- The system keeps the last 10 saved versions in history (admin view).
- **Important:** have legal text reviewed by a legal professional before relying on it.

## 4. Upload images/media

1. Go to **Media**.
2. If Cloudinary is configured, choose a file and it uploads.
3. If Cloudinary is not configured, paste an https image URL and click **Add URL**.
4. Copy the media URL and paste it into image fields (service image, partner logo, testimonial photo, etc.).
5. Add alt text for images.
6. Delete unused media carefully (if used on the site, the link may break).

## 5. Publish a job

1. Go to **Careers** > **New**.
2. Fill job details and slug.
3. Set Status to **Published**.
4. Save. The job appears on `/careers` and gets a detail page.

## 6. Read applications

1. Go to **Applications**.
2. Review applicant details (private; not public).
3. Update status (new/reviewing/shortlisted/rejected/hired).
4. Add notes.
5. Export CSV if needed.
6. Delete an application only when data should be removed.

## 7. Add a testimonial

1. Get permission from the person.
2. Go to **Testimonials** > **New**.
3. Add quote/name/details.
4. Tick **Permission confirmed**.
5. Set status to **Published** and Save.

## 8. Create a staff account and choose a role

1. Go to **Staff** (admin only).
2. Enter name, email, and role.
3. Click **Create staff account**.
4. Copy the temporary password shown once and share it securely.
5. To change access, update role or deactivate the account.

## 9. How long do changes take to appear?

- With `FRONTEND_URL` and `REVALIDATE_SECRET` configured on both backend and frontend: usually within a few seconds after save/publish.
- Without revalidation configured: public pages may take up to about 5 minutes to refresh (cache fallback).
- Private/admin pages update immediately when reloaded.

## 10. Safety notes

- Do not publish personal data without permission.
- Do not publish fabricated clients, partners, testimonials, or statistics.
- Leave empty fields blank if real data is not available; the site hides empty blocks.
- Use strong passwords and deactivate staff accounts that no longer need access.
