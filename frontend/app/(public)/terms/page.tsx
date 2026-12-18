import { pageMetadata } from '@/lib/seo';
import { getCmsPage } from '@/lib/cms-server';
import { MarkdownPreview } from '@/components/blog/markdown';

export const metadata = pageMetadata({
  title: 'Terms of service',
  description: 'The terms that apply when you use the EV Academy website, enrol in a programme or book a lab session.',
  path: '/terms',
});

const FALLBACK = `Last updated: November 2026

## Acceptance of Terms

By accessing or using EV Academy, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our service.

## Account Registration

To access certain features of our service, you must register for an account. You agree to:

- Provide accurate, current, and complete information
- Maintain the security of your password
- Notify us immediately of any unauthorized use
- Be responsible for all activities under your account

## Course Enrolment and Access

Upon successful payment, you will receive access to the enrolled course. Access is granted for the lifetime of the course, subject to our continued operation of the platform.

Course content is protected by copyright and intellectual property laws. You may not:

- Copy, reproduce, or distribute course materials
- Use course content for commercial purposes
- Share your account credentials with others

## Payments and Refunds

All payments are processed through Razorpay. By making a payment, you agree to Razorpay's terms of service. Refunds are handled on a case-by-case basis and are not guaranteed.

## Certificates

Certificates are issued upon successful completion of course assessments. Certificates are the property of EV Academy and may be revoked for:

- Violation of these terms
- Fraudulent assessment completion
- Misrepresentation of credentials

## Lab Sessions

Hands-on lab sessions are subject to availability. Bookings can be cancelled before the session start time. No-shows may affect your ability to book future sessions.

## User Conduct

You agree not to:

- Use the service for any illegal purpose
- Harass, abuse, or harm other users
- Interfere with or disrupt the service
- Attempt to gain unauthorized access

## Limitation of Liability

EV Academy is provided "as is" without warranties of any kind. To the maximum extent permitted by law, EV Academy shall not be liable for any indirect, incidental, special, or consequential damages.

## Contact Us

If you have questions about these Terms, please contact us through the Contact page.
`;

export default async function TermsPage() {
  const page = await getCmsPage('terms-of-service');
  return (
    <div className="min-h-screen bg-white">
      <section className="pt-32 pb-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold text-charcoal mb-4">{page?.title || 'Terms of Service'}</h1>
          {page?.effectiveDate ? <p className="text-gray-600 mb-6">Effective date: {page.effectiveDate}</p> : null}
          <MarkdownPreview content={page?.body || FALLBACK} />
        </div>
      </section>
    </div>
  );
}
