'use client';
import { Suspense } from "react";

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Zap, BookOpen, Award, Calendar, Settings, LogOut, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { coursesApi, siteApi } from '@/lib/api';

function StudentDashboardPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, logout, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [error, setError] = useState('');

  const enrollCourse = searchParams.get('enroll');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login');
      return;
    }

    async function loadData() {
      if (!user) return;
      setLoading(true);
      try {
        const [progressData, announcementsData] = await Promise.all([
          coursesApi.getMyProgress(),
          siteApi.getAnnouncements()
        ]);
        setProgress(progressData.progress);
        setAnnouncements(announcementsData.announcements);
      } catch (err: any) {
        setError(err.message || 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    }

    if (user) {
      loadData();
    }
  }, [user, authLoading, router]);

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const enrolledCourses = progress.filter(p => p.enrolled);
  const completedCourses = progress.filter(p => p.passed);
  const totalCertificates = completedCourses.length;
  const inProgressCourses = enrolledCourses.filter(p => !p.passed && p.completedModules > 0);

  return (
    <div className="min-h-screen bg-white">
{/* Main Content */}
      <main className="pt-24 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Announcements */}
          {announcements.length > 0 && (
            <div className="mb-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-semibold text-charcoal mb-2">📢 Announcement</h3>
              {announcements.map((a) => (
                <div key={a.id} className="text-sm text-gray-700">
                  <strong>{a.title}</strong>: {a.body}
                </div>
              ))}
            </div>
          )}

          {/* Email Verification Banner */}
          {!user.emailVerified && (
            <div className="mb-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center space-x-3">
              <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm text-yellow-800">
                  Please verify your email address to enrol in courses.
                </p>
              </div>
              <Link
                href="/auth/verify-email"
                className="text-sm font-medium text-yellow-800 hover:underline"
              >
                Verify Now
              </Link>
            </div>
          )}

          {/* Enroll CTA */}
          {enrollCourse && (
            <div className="mb-8 p-6 bg-green-50 border border-green-200 rounded-lg">
              <h3 className="font-semibold text-charcoal mb-2">Ready to Enrol?</h3>
              <p className="text-gray-600 mb-4">You're one step away from starting your course.</p>
              <Link
                href={`/courses/${enrollCourse}`}
                className="inline-flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                <BookOpen className="h-5 w-5" />
                <span>Go to Course</span>
              </Link>
            </div>
          )}

          {/* Stats */}
          <div className="grid md:grid-cols-4 gap-6 mb-8">
            <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
              <div className="text-3xl font-bold text-charcoal mb-1">{enrolledCourses.length}</div>
              <div className="text-sm text-gray-600">Enrolled Courses</div>
            </div>
            <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
              <div className="text-3xl font-bold text-charcoal mb-1">{inProgressCourses.length}</div>
              <div className="text-sm text-gray-600">In Progress</div>
            </div>
            <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
              <div className="text-3xl font-bold text-charcoal mb-1">{totalCertificates}</div>
              <div className="text-sm text-gray-600">Certificates Earned</div>
            </div>
            <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
              <div className="text-3xl font-bold text-charcoal mb-1">
                {enrolledCourses.length > 0
                  ? Math.round(enrolledCourses.reduce((sum, c) => sum + (c.completedModules / c.totalModules) * 100, 0) / enrolledCourses.length)
                  : 0}%
              </div>
              <div className="text-sm text-gray-600">Average Progress</div>
            </div>
          </div>

          {/* Continue Learning */}
          {inProgressCourses.length > 0 && (
            <section className="mb-8">
              <h2 className="text-2xl font-bold text-charcoal mb-4">Continue Learning</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {inProgressCourses.slice(0, 3).map((course) => (
                  <Link
                    key={course.courseId}
                    href={`/student/learn/${course.courseId}`}
                    className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <h3 className="text-lg font-semibold text-charcoal mb-2">{course.title}</h3>
                    <div className="mb-4">
                      <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Progress</span>
                        <span>{Math.round((course.completedModules / course.totalModules) * 100)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${(course.completedModules / course.totalModules) * 100}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-blue-600 font-medium text-sm">Continue →</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* My Courses */}
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-charcoal">My Courses</h2>
              <Link href="/student/courses" className="text-blue-600 hover:underline text-sm">
                View All →
              </Link>
            </div>

            {enrolledCourses.length === 0 ? (
              <div className="bg-soft-white p-8 rounded-lg border border-gray-200 text-center">
                <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-charcoal mb-2">No courses yet</h3>
                <p className="text-gray-600 mb-4">Start your learning journey by enrolling in a course.</p>
                <Link
                  href="/courses"
                  className="inline-flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  <BookOpen className="h-5 w-5" />
                  <span>Browse Courses</span>
                </Link>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {enrolledCourses.map((course) => (
                  <Link
                    key={course.courseId}
                    href={`/student/learn/${course.courseId}`}
                    className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded">
                        {course.passed ? 'Completed' : 'In Progress'}
                      </span>
                      {course.passed && <Award className="h-5 w-5 text-green-600" />}
                    </div>
                    <h3 className="text-lg font-semibold text-charcoal mb-2">{course.title}</h3>
                    <div className="mb-4">
                      <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Progress</span>
                        <span>{Math.round((course.completedModules / course.totalModules) * 100)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${(course.completedModules / course.totalModules) * 100}%` }}
                        />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Quick Links */}
          <section>
            <h2 className="text-2xl font-bold text-charcoal mb-4">Quick Links</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <Link
                href="/student/certificates"
                className="bg-soft-white p-6 rounded-lg border border-gray-200 hover:shadow-md transition-shadow flex items-center space-x-4"
              >
                <Award className="h-8 w-8 text-blue-600" />
                <div>
                  <h3 className="font-semibold text-charcoal">My Certificates</h3>
                  <p className="text-sm text-gray-600">View and download</p>
                </div>
              </Link>

              <Link
                href="/student/bookings"
                className="bg-soft-white p-6 rounded-lg border border-gray-200 hover:shadow-md transition-shadow flex items-center space-x-4"
              >
                <Calendar className="h-8 w-8 text-blue-600" />
                <div>
                  <h3 className="font-semibold text-charcoal">Lab Sessions</h3>
                  <p className="text-sm text-gray-600">Book hands-on training</p>
                </div>
              </Link>

              <Link
                href="/student/profile"
                className="bg-soft-white p-6 rounded-lg border border-gray-200 hover:shadow-md transition-shadow flex items-center space-x-4"
              >
                <Settings className="h-8 w-8 text-blue-600" />
                <div>
                  <h3 className="font-semibold text-charcoal">Profile Settings</h3>
                  <p className="text-sm text-gray-600">Manage your account</p>
                </div>
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

/**
 * The page reads query parameters, which are only available at request time.
 * The Suspense boundary lets the rest of the layout prerender immediately.
 */
export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-soft-white" />}>
      <StudentDashboardPageContent />
    </Suspense>
  );
}
