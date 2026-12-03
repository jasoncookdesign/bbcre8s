# Content Editor Guide

All site content is managed through **Sveltia CMS** — no code editing required.

## Getting Started

1. Go to **https://bbcre8s.com/admin**
2. Log in with your GitHub account (use the same account that has access to the `jasoncookdesign/bbcre8s` repository)
3. Make your changes and click **Save** — each save opens a pull request for review
4. Click **Publish Entry** in the editor (or find your change under **Editorial Workflow** in the top menu and click **Publish Entry** there)
5. The site rebuilds automatically within about 1 minute

A change goes live only after you click **Publish Entry**. If Sveltia asks whether to send the change for review, you can skip it — Publish Entry works at any stage. The site checks every change for mistakes first, so a bad edit can't break the live site.

---

## What You Can Edit

### Hero & Stats (Home)
Controls the top of the page: your eyebrow tagline, headline, subhead, outcome statement, CTA button labels, and the stats band (based-in, industries, experience, availability). Also controls the showreel video: use the **Showreel video** group to set the provider, video ID, and caption. Leave it empty to show the placeholder.

### Portfolio
One entry per video clip. Each entry has:
- **title** — clip title shown in the grid
- **category** — must match one of your category entries (e.g. `travel`, `events`, `lifestyle`). A category's filter button only shows once at least one visible reel uses it.
- **video** — YouTube video ID and a caption
- **order** — controls sort position (lower numbers appear first; use steps of 10)
- **visible** — show or hide this clip on the live site
- **featured** / **featuredOrder** — promotes the clip to the featured section at the top; `featuredOrder` controls which position (1 = first)
- **status** — `placeholder` while the clip is stand-in content; set to `ready` once it is a real YouTube video, and the tile shows that video's own thumbnail

### Services
One entry per service offering. Each has a title, blurb, icon, order, and visible flag. The icon is one of these names: `video`, `camera`, `calendar`, `plane`, `repeat`, `box`, `mail`, `instagram`, `tiktok`, `youtube`, or `star`. An unrecognized value shows the star.

### Testimonials
Client quotes. Each has a quote, attribution, optional context (role and brand), an optional brand logo, and a visible flag. Reviews stack one per row: quote mark, quote, then the logo (or initials) with the name and context. Set `visible: false` to keep a quote in the system without showing it yet.

### Brand Logos
Logos shown in the brand strip. Each has a name, a logo image, an optional website URL, order, and visible flag. Upload the image in the entry's logo field.

### Process
How-I-work steps shown in the process section.

---

## Common Tasks

### Add a new portfolio clip
1. Open **Portfolio** in the CMS sidebar
2. Click **New entry**
3. Fill in all fields — paste the YouTube video ID (the part after `?v=` in the URL)
4. Set `visible: true` when ready to publish
5. Save, then Publish Entry — the site rebuilds in ~1 minute

### Feature a clip on the homepage
- Set `featured: true` and assign a `featuredOrder` (1–4)
- Only `visible: true` entries will actually appear

### Hide a clip without deleting it
- Set `visible: false`
- The entry stays in the CMS and can be re-enabled any time

### Reorder clips
- Change the `order` value on each entry
- Lower numbers appear first
- Use steps of 10 (10, 20, 30…) so it's easy to insert something between two items later

### Replace a placeholder clip
- Open the entry in Portfolio
- Update the video ID, title, and caption with the real content
- Change `status` from `placeholder` to `ready`

### Update your booking or contact links
These are configured in `src/content/site.ts` in the repository — not editable in the CMS. Ask your developer to update Fiverr, Upwork, cal.com, or social links there.

---

## Content Rules

- Every entry needs a unique filename/ID — the CMS handles this automatically
- `order` values control display order; keep gaps between them (10, 20, 30)
- `visible: false` hides an entry from the live site without deleting it
- Invalid content (missing required field, wrong type) will fail the build — the live site stays on its last good version until the issue is fixed
- Media files (images, videos) are served via YouTube — no file uploads are needed for video content

---

## Uploading Media

Images and other media can be uploaded directly in the CMS using the **Media** tab. Files land in `public/media/uploads/` in the repository, and the poster and logo fields upload straight into that folder.

Keep images lightweight — optimize before uploading. The site is designed around YouTube for video, so direct video file uploads are not needed.

---

## If Something Looks Wrong

- Check that `visible` is set to `true` on the entry
- Check that a required field isn't blank — a missing field will cause the build to fail
- Check the **Actions** tab in the GitHub repository (`https://github.com/jasoncookdesign/bbcre8s/actions`) to see if a recent build failed and why
