import { getCourses } from "@/lib/courses-server";
import { getBlogPosts } from "@/lib/blog-server";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, absoluteUrl } from "@/lib/site";
import { formatRupees } from "@/lib/utils";

// /llms.txt: a plain-text guide to the site for AI assistants. Built from the live catalogue,
// so programme names, hours and prices always match the website.
export async function GET() {
  const [courses, blog] = await Promise.all([getCourses(), getBlogPosts({ page: 1, limit: 10 })]);
  const modules = courses.reduce((n, c) => n + c.moduleCount, 0);
  const hours = courses.reduce((n, c) => n + c.hours, 0);

  const lines: string[] = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_NAME} · ${SITE_TAGLINE}. ${SITE_DESCRIPTION}`,
    "",
    `${SITE_NAME} runs ${courses.length} programmes (${modules} modules, ${hours} hours of study in total). Modules are studied online at your own pace. Each programme also has hands-on lab sessions in small groups, booked from the student dashboard after enrolment, and ends with a final assessment. A certificate with a signed ID is issued on passing, and anyone can verify it on the public Verify Certificate page. Prices are one-time payments in Indian rupees (INR).`,
    "",
    "## Programmes",
    "",
    ...courses.map(
      (c) =>
        `- [${c.title}](${absoluteUrl(`/courses/${c.id}`)}): ${c.level} level, ${c.hours} hours, ${c.moduleCount} modules, pass mark ${c.passingScore}%, ${formatRupees(c.price)}. ${c.description}`
    ),
    "",
    "## Key pages",
    "",
    `- [Home](${absoluteUrl("/")}): overview of the academy and its programmes`,
    `- [All programmes](${absoluteUrl("/courses")}): the full catalogue with level, duration and price`,
    `- [About](${absoluteUrl("/about")}): who we are, what we teach and how certificates are verified`,
    `- [FAQ](${absoluteUrl("/faq")}): answers about programmes, certification, lab sessions, payment and access`,
    `- [Verify a certificate](${absoluteUrl("/verify-certificate")}): public check of a certificate ID (shows holder, programme, issue date and whether it is valid or revoked)`,
    `- [Blog](${absoluteUrl("/blog")}): articles on EV safety, diagnostics, charging, drive systems, and training`,
    `- [Contact](${absoluteUrl("/contact")}): send a message to the academy`,
    "",
    "## Mobile app",
    "",
    `- [EV Academy app](${absoluteUrl("/app")}): iOS and Android app. Students sign in with a one-time 4-digit code sent to their email, using the same account as the website. Store links are on that page. App link scheme: evacademy://login`,
    "",
  ];

  if (blog.posts.length > 0) {
    lines.push("## Blog", "");
    for (const p of blog.posts.slice(0, 10)) {
      const date = p.publishedAt ? p.publishedAt.slice(0, 10) : "";
      lines.push(`- [${p.title}](${absoluteUrl(`/blog/${p.slug}`)})${date ? ` (${date})` : ""}: ${p.excerpt}`);
    }
    lines.push("");
  }

  lines.push(
    "## Optional",
    "",
    `- [Sitemap](${absoluteUrl("/sitemap.xml")})`,
    `- [Privacy policy](${absoluteUrl("/privacy")})`,
    `- [Terms](${absoluteUrl("/terms")})`,
    "",
  );

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
