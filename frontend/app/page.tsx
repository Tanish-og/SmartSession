import Link from 'next/link';
import { ArrowRight, User, GraduationCap } from 'lucide-react';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-[#0f172a] to-black text-white">
      <div className="z-10 grid place-items-center gap-8 max-w-4xl text-center">

        {/* Hero Section */}
        <div className="space-y-4">
          <h1 className="text-6xl font-bold tracking-tight bg-gradient-to-r from-cyan-400 to-blue-600 bg-clip-text text-transparent">
            SmartSession
          </h1>
          <p className="text-lg text-slate-400 max-w-xl mx-auto">
            The future of proctoring and student engagement.
            Real-time AI analysis for "Super Vision".
          </p>
        </div>

        {/* Selection Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full mt-12">

          <Link href="/student"
            className="group relative flex flex-col items-center gap-4 p-8 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-cyan-500/50 transition-all duration-300 backdrop-blur-sm cursor-pointer"
          >
            <div className="p-4 rounded-full bg-cyan-500/20 text-cyan-400 group-hover:scale-110 transition-transform">
              <User size={48} />
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-bold mb-2">Student Portal</h2>
              <p className="text-sm text-slate-400">Join a session and start learning.</p>
            </div>
            <ArrowRight className="absolute bottom-8 right-8 text-white/20 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all" />
          </Link>

          <Link href="/teacher"
            className="group relative flex flex-col items-center gap-4 p-8 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-blue-500/50 transition-all duration-300 backdrop-blur-sm cursor-pointer"
          >
            <div className="p-4 rounded-full bg-blue-500/20 text-blue-400 group-hover:scale-110 transition-transform">
              <GraduationCap size={48} />
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-bold mb-2">Teacher Dashboard</h2>
              <p className="text-sm text-slate-400">Monitor student engagement live.</p>
            </div>
            <ArrowRight className="absolute bottom-8 right-8 text-white/20 group-hover:text-blue-400 group-hover:translate-x-1 transition-all" />
          </Link>

        </div>
      </div>
    </main>
  );
}
