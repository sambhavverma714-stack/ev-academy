'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Users, BookOpen, Award, DollarSign, Calendar, MessageSquare, Loader2, FileText, Settings, Image as ImageIcon, Briefcase, HelpCircle, Handshake, Quote, Building2, Inbox, Activity, UserCog, ScrollText, BarChart3 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { adminApi } from '@/lib/api';
import { hasPermission, isStaffRole } from '@/lib/permissions';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [blogQueue, setBlogQueue] = useState<any>(null);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!user || !isStaffRole(user.role)) {
      router.push('/auth/login');
      return;
    }
    (async () => {
      if (user.role === 'admin') {
        try {
          const data = await adminApi.getStats();
          setStats(data);
        } catch (err) {
          console.error('Failed to load stats:', err);
        }
        try {
          const q = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050'}/api/admin/blog/queue/status`, { headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` } });
          if (q.ok) setBlogQueue(await q.json());
        } catch {}
      }
      setLoading(false);
    })();
  }, [user, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user || !isStaffRole(user.role)) return null;

  const links = [
    { href: '/admin/students', label: 'Students', icon: Users, show: isAdmin },
    { href: '/admin/courses', label: 'Courses', icon: BookOpen, show: isAdmin },
    { href: '/admin/payments', label: 'Payments', icon: DollarSign, show: isAdmin },
    { href: '/admin/certificates', label: 'Certificates', icon: Award, show: isAdmin },
    { href: '/admin/blog', label: 'Blog', icon: FileText, show: hasPermission(user.role, 'blog.manage') },
    { href: '/admin/cms/pages-content', label: 'Pages', icon: ScrollText, show: hasPermission(user.role, 'pages.manage') },
    { href: '/admin/cms/team', label: 'Team', icon: Users, show: hasPermission(user.role, 'pages.manage') },
    { href: '/admin/cms/milestones', label: 'Milestones', icon: Calendar, show: hasPermission(user.role, 'pages.manage') },
    { href: '/admin/cms/achievements', label: 'Achievements', icon: Award, show: hasPermission(user.role, 'pages.manage') },
    { href: '/admin/cms/services', label: 'Services', icon: Building2, show: hasPermission(user.role, 'services.manage') },
    { href: '/admin/cms/faqs', label: 'FAQs', icon: HelpCircle, show: hasPermission(user.role, 'faqs.manage') },
    { href: '/admin/cms/partners', label: 'Clients & Partners', icon: Handshake, show: hasPermission(user.role, 'partners.manage') },
    { href: '/admin/cms/testimonials', label: 'Testimonials', icon: Quote, show: hasPermission(user.role, 'testimonials.manage') },
    { href: '/admin/cms/careers', label: 'Careers', icon: Briefcase, show: hasPermission(user.role, 'careers.manage') },
    { href: '/admin/cms/applications', label: 'Applications', icon: Inbox, show: hasPermission(user.role, 'careers.manage') },
    { href: '/admin/cms/enquiries', label: 'Enquiries', icon: MessageSquare, show: hasPermission(user.role, 'enquiries.manage') },
    { href: '/admin/cms/media', label: 'Media', icon: ImageIcon, show: hasPermission(user.role, 'media.manage') },
    { href: '/admin/cms/settings', label: 'Settings', icon: Settings, show: isAdmin },
    { href: '/admin/cms/staff', label: 'Staff', icon: UserCog, show: isAdmin },
    { href: '/admin/analytics', label: 'Analytics', icon: BarChart3, show: isAdmin },
    { href: '/admin/cms/activity', label: 'Activity', icon: Activity, show: isAdmin },
    { href: '/admin/system', label: 'System', icon: Activity, show: isAdmin },
    { href: '/admin/email-health', label: 'Email health', icon: MessageSquare, show: isAdmin },
    { href: '/admin/checklist', label: 'Checklist', icon: ScrollText, show: isAdmin },
  ].filter(l => l.show);

  return (
    <div className="min-h-screen bg-white">
      <main className="pt-24 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-charcoal">Admin Dashboard</h1>
            <p className="text-gray-600 mt-2">Signed in as {user.name} ({user.role}).</p>
          </div>

          {stats && (
            <>
              <div className="grid md:grid-cols-4 gap-6 mb-8">
                <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center space-x-3 mb-2"><Users className="h-6 w-6 text-blue-600" /><span className="text-sm text-gray-600">Total Students</span></div>
                  <div className="text-3xl font-bold text-charcoal">{stats.students}</div>
                  <div className="text-sm text-green-600">+{stats.newStudentsThisWeek} this week</div>
                </div>
                <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center space-x-3 mb-2"><BookOpen className="h-6 w-6 text-blue-600" /><span className="text-sm text-gray-600">Enrolments</span></div>
                  <div className="text-3xl font-bold text-charcoal">{stats.enrolments}</div>
                </div>
                <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center space-x-3 mb-2"><DollarSign className="h-6 w-6 text-blue-600" /><span className="text-sm text-gray-600">Revenue</span></div>
                  <div className="text-3xl font-bold text-charcoal">₹{stats.revenue.toLocaleString()}</div>
                </div>
                <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center space-x-3 mb-2"><Award className="h-6 w-6 text-blue-600" /><span className="text-sm text-gray-600">Certificates</span></div>
                  <div className="text-3xl font-bold text-charcoal">{stats.certificates}</div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6 mb-8">
                <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center space-x-3 mb-4"><Calendar className="h-6 w-6 text-blue-600" /><h2 className="text-lg font-semibold text-charcoal">Lab Sessions</h2></div>
                  <div className="space-y-2">
                    <div className="flex justify-between"><span className="text-gray-600">Upcoming sessions</span><span className="font-medium">{stats.upcomingSessions}</span></div>
                    <div className="flex justify-between"><span className="text-gray-600">Booked seats</span><span className="font-medium">{stats.upcomingBookings}</span></div>
                  </div>
                </div>
                <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center space-x-3 mb-4"><MessageSquare className="h-6 w-6 text-blue-600" /><h2 className="text-lg font-semibold text-charcoal">Quick Actions</h2></div>
                  <p className="text-sm text-gray-600">Use the management links below to update website content and operations.</p>
                </div>
              </div>
            </>
          )}

          {blogQueue && (
            <div className={`p-6 rounded-lg border mb-8 ${blogQueue.warning ? 'bg-amber-50 border-amber-300' : 'bg-soft-white border-gray-200'}`}>
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="text-lg font-semibold text-charcoal">Blog queue</h2>
                  <p className="text-sm text-gray-600 mt-1">Scheduled: {blogQueue.scheduledCount} · Days remaining: {blogQueue.daysRemaining} · Last scheduled: {blogQueue.lastScheduledAt ? new Date(blogQueue.lastScheduledAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : 'none'}</p>
                </div>
                {blogQueue.warning && <span className="text-sm font-medium text-amber-800">Warning: fewer than 7 days remain. Add the next batch.</span>}
              </div>
            </div>
          )}

          <div className="bg-soft-white p-6 rounded-lg border border-gray-200 mb-8">
            <h2 className="text-lg font-semibold text-charcoal mb-4">Management</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {links.map((l) => {
                const Icon = l.icon;
                return (
                  <Link key={l.href} href={l.href} className="p-4 bg-white border border-gray-200 rounded-lg hover:shadow-md transition-shadow text-center">
                    <Icon className="h-5 w-5 text-blue-600 mx-auto mb-2" />
                    <span className="text-sm text-charcoal">{l.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {stats?.perCourse && (
            <div>
              <h2 className="text-xl font-semibold text-charcoal mb-4">Course Performance</h2>
              <div className="bg-soft-white rounded-lg border border-gray-200 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Course</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Enrolled</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Started</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Passed</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {stats.perCourse.map((course: any) => (
                      <tr key={course.courseId}>
                        <td className="px-6 py-4 text-sm text-charcoal">{course.title}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{course.enrolled}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{course.started}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{course.passed}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">₹{course.revenue.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
