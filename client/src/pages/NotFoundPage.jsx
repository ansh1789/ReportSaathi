import React from "react";
import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import DemoBanner from "../components/layout/DemoBanner.jsx";
import Footer from "../components/layout/Footer.jsx";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner />
      <main className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="h-14 w-14 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
          <Compass className="h-7 w-7" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900">404</h1>
        <p className="mt-2 text-sm text-slate-600 max-w-sm">
          The page you&apos;re looking for doesn&apos;t exist in ReportSaathi.
        </p>
        <div className="mt-6 flex gap-3">
          <Link to="/" className="btn-primary">
            Back to Home
          </Link>
          <Link to="/dashboard" className="btn-secondary">
            Go to Dashboard
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
