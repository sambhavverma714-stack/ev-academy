import { pageMetadata } from '@/lib/seo';
import { getCmsPage } from '@/lib/cms-server';
import { MarkdownPreview } from '@/components/blog/markdown';

export const metadata = pageMetadata({
  title: 'Privacy policy',
  description: 'How EV Academy collects, uses and protects the personal information of students and visitors.',
  path: '/privacy',
});

const FALLBACK = `Last updated: November 2026

## Information We Collect

We collect information you provide directly to us, such as when you create an account, enrol in a course, or contact us. This includes:

- Name and email address
- Payment information (processed securely through Razorpay)
- Course progress and assessment results
- Messages and support requests

## How We Use Your Information

We use the information we collect to:

- Provide, maintain, and improve our services
- Process transactions and send related information
- Send technical notices and support messages
- Respond to comments and questions
- Monitor and analyze trends, usage, and activities

## Information Sharing

We do not sell, trade, or rent your personal information to others. We may share information with:

- Service providers who perform services on our behalf (e.g., payment processing)
- When required by law or to protect our rights
- With your consent for specific purposes

## Data Security

We implement appropriate security measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. This includes encryption, secure servers, and regular security reviews.

## Your Rights

You have the right to:

- Access and update your personal information
- Delete your account and associated data
- Opt-out of marketing communications
- Request a copy of your data

## Analytics, cookies and local storage

If you accept analytics in the cookie banner, we use Google Analytics 4 to understand website traffic (for example page views and which pages are used). We do not use advertising cookies and we do not send your name, email, phone number, or certificate IDs to Google Analytics. You can reject analytics or change your choice later using “Cookie settings” in the footer.

We also store some information in your browser (local storage), such as your sign-in session, cookie choice, and (only if you accept analytics) first-visit attribution information like UTM campaign tags, referrer website name (host only), and the first page you visited. If you register after accepting analytics, we may store that attribution with your account to understand how people find EV Academy.

## Error monitoring and feedback

When something goes wrong, the website/app may record a basic error report (such as the page, error message, and time) so we can fix issues. If you send feedback, we store the rating and message you submit. If you choose to provide an email address for feedback, we store it only to follow up.

## Contact Us

If you have questions about this Privacy Policy, please contact us through the Contact page.

*Admin note: this policy text should be reviewed by a legal professional.*
`;

export default async function PrivacyPage() {
  const page = await getCmsPage('privacy-policy');
  return (
    <div className="min-h-screen bg-white">
      <section className="pt-32 pb-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold text-charcoal mb-4">{page?.title || 'Privacy Policy'}</h1>
          {page?.effectiveDate ? <p className="text-gray-600 mb-6">Effective date: {page.effectiveDate}</p> : null}
          <MarkdownPreview content={page?.body || FALLBACK} />
        </div>
      </section>
    </div>
  );
}
