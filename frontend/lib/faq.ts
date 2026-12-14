import type { SeoCourse } from "./courses-server";
import { formatRupees } from "./utils";

// FAQ content for the homepage, /faq and each course page.
// Every answer is a direct 40-60 word reply that states only facts present in the code
// (course data comes from the API; policies such as lifetime access, unlimited retakes and the
// public certificate check are implemented in the backend). Keep answers within 40-60 words.

export interface FaqItem {
  q: string;
  a: string;
  link?: { href: string; label: string };
}

const unique = <T,>(items: T[]) => Array.from(new Set(items));

function passMarkText(courses: SeoCourse[]) {
  const marks = unique(courses.map((c) => c.passingScore));
  return marks.length === 1 ? `${marks[0]}%` : "the pass mark shown on the programme page";
}

function summary(courses: SeoCourse[]) {
  const programmes = courses.length;
  const modules = courses.reduce((sum, c) => sum + c.moduleCount, 0);
  const hours = courses.reduce((sum, c) => sum + c.hours, 0);
  const minHours = Math.min(...courses.map((c) => c.hours));
  const maxHours = Math.max(...courses.map((c) => c.hours));
  return { programmes, modules, hours, minHours, maxHours };
}

const CERTIFICATE_Q: FaqItem = {
  q: "Is the certificate verifiable?",
  a: "Yes. Every certificate carries a unique signed ID. Anyone, including an employer, can enter that ID on the public Verify Certificate page to see the holder's name, the programme, the issue date and whether the certificate is genuine. If the academy has revoked a certificate, the page shows that as well.",
  link: { href: "/verify-certificate", label: "Verify a certificate" },
};

export function homeFaqs(courses: SeoCourse[]): FaqItem[] {
  const s = summary(courses);
  const pass = passMarkText(courses);
  const foundation = courses.find((c) => c.level === "Foundation");
  const levels = unique(courses.map((c) => c.level));

  return [
    {
      q: "What is EV technician training?",
      a: `EV technician training teaches people to inspect, diagnose and repair electric and hybrid vehicles safely. It covers high-voltage safety and protective equipment, battery packs and their management systems, charging equipment, drive motors and inverters, and high-voltage wiring. EV Academy teaches these topics in ${s.programmes} programmes, each with online modules, a final assessment and hands-on lab sessions.`,
      link: { href: "/courses", label: "See the programmes" },
    },
    CERTIFICATE_Q,
    {
      q: "How does EV Academy certification work?",
      a: `Study every module in a programme, then take its final assessment. You need ${pass} or more to pass. You can retake the assessment as often as you need, and your best score is recorded. Once you pass, a certificate with a signed ID is issued and can be checked online by anyone.`,
    },
    {
      q: "Do I need previous EV experience?",
      a: foundation
        ? `No prerequisite is required to enrol in a programme. ${foundation.title} is the Foundation-level programme and the recommended starting point, because isolation and protective equipment are taught first. The Intermediate and Advanced programmes build on it, so beginners should start there before moving on to battery, charging, drive-system and wiring work.`
        : "No prerequisite is required to enrol in a programme. Start with the Foundation-level programme if you are new to electric vehicles, because isolation and protective equipment are taught first. The Intermediate and Advanced programmes build on it, so beginners should complete it before moving on to battery, charging, drive-system and wiring work.",
    },
    {
      q: "Is the training online or in a lab?",
      a: "Both. Modules are studied online at your own pace, with no fixed timetable. Each programme also has hands-on lab sessions held in small groups, which you book from your student dashboard after enrolling. The final assessment is taken online, so you can finish most of the programme from home and visit the lab for the practical work.",
    },
    {
      q: "How many programmes are there and how long do they take?",
      a: `EV Academy offers ${s.programmes} programmes with ${s.modules} modules and ${s.hours} hours of study in total. Individual programmes run from ${s.minHours} to ${s.maxHours} hours. Levels range from ${levels.join(", ").replace(/, ([^,]*)$/, " to $1")}. Each programme is paid for once, in Indian rupees, and the price is shown on its page.`,
      link: { href: "/courses", label: "Compare programmes" },
    },
    {
      q: "Is it free to create an account?",
      a: "Yes. Creating an EV Academy account is free and there is no subscription. You only pay when you choose to enrol in a specific programme. After signing up you can browse the catalogue, see each programme's syllabus and price, and decide when you are ready to pay for enrolment at checkout.",
      link: { href: "/auth/register", label: "Create a free account" },
    },
    {
      q: "What do I need to sign up?",
      a: "You need your name, an email address and a password of at least 8 characters. After you register, EV Academy sends a verification link to your email so we can confirm the address belongs to you. You can sign in right away and start using your account while you complete that step.",
    },
    {
      q: "Can I use the mobile app with the same account?",
      a: "Yes. The EV Academy mobile app uses the same account as the website. Sign in on the app with your email address and the code sent to that email. Your enrolled programmes, progress, lab bookings and certificates stay on the same account whether you use the website or the app.",
      link: { href: "/app", label: "About the mobile app" },
    },
    {
      q: "What happens after I pay?",
      a: "After a successful one-time payment, the programme is unlocked in your student dashboard. You can study the modules online at your own pace, book a hands-on lab session, take the final assessment and, when you pass, receive a verifiable certificate. Your access to the programme does not expire.",
    },
    {
      q: "Who can I contact for help?",
      a: "Use the Contact page to send a message to the EV Academy team. We can help you choose the right starting programme, answer questions about enrolment or payments, and help with account access. The contact page also lists the academy email address and phone number when they are available.",
      link: { href: "/contact", label: "Contact the academy" },
    },
  ];
}

const words = (text: string) => text.trim().split(/\s+/).length;

// Short descriptions get one more real sentence (pass mark and certificate) to give a complete answer.
function learnAnswer(course: SeoCourse) {
  const base = `${course.title} is a ${course.level}-level programme of ${course.hours} hours across ${course.moduleCount} modules. ${course.description}`;
  return words(base) >= 40
    ? base
    : `${base} It ends with a final assessment passed at ${course.passingScore}%, and a verifiable certificate is issued when you succeed.`;
}

export function courseFaqs(course: SeoCourse): FaqItem[] {
  const questions = course.questionCount ? `${course.questionCount}-question ` : "";
  return [
    {
      q: `What will I learn in ${course.title}?`,
      a: learnAnswer(course),
    },
    {
      q: `How long does ${course.title} take?`,
      a: `The programme contains ${course.hours} hours of study across ${course.moduleCount} modules. You study online at your own pace with no fixed timetable, and access to the modules does not expire. Hands-on lab sessions are booked separately from your student dashboard after you enrol, in small groups.`,
    },
    {
      q: `How do I earn the ${course.title} certificate?`,
      a: `Complete every module, then pass the final ${questions}assessment with ${course.passingScore}% or more. You can retake the assessment as often as you need, and your best score is recorded. When you pass, a certificate with a signed ID is issued, and anyone can verify it on the public Verify Certificate page.`,
      link: { href: "/verify-certificate", label: "Verify a certificate" },
    },
    {
      q: `How much does ${course.title} cost?`,
      a:
        course.price > 0
          ? `${course.title} costs ${formatRupees(course.price)} as a one-time payment. Enrolling gives you lifetime access to the modules, the ability to book hands-on lab sessions, and the final assessment with a verifiable certificate. You sign in to your student account and pay online at checkout.`
          : `${course.title} is free to enrol in. Enrolling gives you access to the modules, the ability to book hands-on lab sessions, and the final assessment with a verifiable certificate. You sign in to your student account and enrol online at checkout.`,
      link: { href: `/checkout?course=${course.id}`, label: "Enrol in this programme" },
    },
    CERTIFICATE_Q,
  ];
}

export function siteFaqs(courses: SeoCourse[]): FaqItem[] {
  const s = summary(courses);
  const pass = passMarkText(courses);
  const home = homeFaqs(courses);
  return [
    home[0], // What is EV technician training?
    {
      q: "Which programmes does EV Academy offer?",
      a: `EV Academy offers ${s.programmes} programmes: ${courses.map((c) => c.title).join("; ")}. Together they contain ${s.modules} modules and ${s.hours} hours of study. Every programme has its own page with the syllabus and price.`,
      link: { href: "/courses", label: "Browse the catalogue" },
    },
    {
      q: "What is the pass mark, and can I retake the assessment?",
      a: `You need ${pass} to pass an assessment. You can retake it as often as you like, because there is no limit on attempts, and your best score is the one recorded. Completing every module unlocks the assessment, and once you pass it your certificate is issued with a signed ID.`,
    },
    {
      q: "How does an employer check my certificate?",
      a: "Every certificate has a unique ID. Anyone can enter it on the public Verify Certificate page to confirm that it is genuine. The page shows the holder's name, the programme, the issue date and whether the certificate is valid or has been revoked by the academy. No login is needed to check it.",
      link: { href: "/verify-certificate", label: "Verify a certificate" },
    },
    {
      q: "How do the lab sessions work?",
      a: "After you enrol in a programme, you book a hands-on lab session from your student dashboard. Sessions run in dedicated workshop bays with the academy's own EV equipment, and each session has a limited number of seats so every student gets time on the equipment.",
    },
    {
      q: "How do I pay, and how long is my access?",
      a: "You sign in, choose a programme and pay online at checkout, once per programme, in Indian rupees through Razorpay. Payment unlocks the programme in your student dashboard. Access does not expire, so you can revisit modules and retake the assessment whenever you need, and your progress is saved to your account.",
    },
    home[3], // Do I need previous EV experience?
    {
      q: "What do I need to study online?",
      a: "You need a device with a web browser and an internet connection, such as a computer, tablet or phone, plus a student account. All modules and the final assessment are delivered online. For the hands-on part, you book a lab session in the academy's workshop bays after you enrol, so the practical work happens in person.",
    },
  ];
}
