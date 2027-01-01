import React from "react";
import { NavLink, Link } from "react-router-dom";
import {
  Activity,
  FileClock,
  FileSearch,
  GitCompareArrows,
  Home,
  LayoutDashboard,
  X,
} from "lucide-react";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { UI_COPY } from "../../utils/uiCopy.js";

export default function Sidebar({ open, onClose }) {
  const { language, isHindi } = useLanguage();
  const t = UI_COPY[language] || UI_COPY.en;
  const hi = isHindi ? "font-hindi" : "";

  const navItems = [
    { to: "/dashboard", label: t.navDashboard, icon: LayoutDashboard },
    { to: "/upload", label: t.navAnalyze, icon: FileSearch },
    { to: "/history", label: t.navHistory, icon: FileClock },
    { to: "/compare", label: t.navCompare, icon: GitCompareArrows },
  ];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="h-9 w-9 rounded-lg bg-teal-600 text-white flex items-center justify-center shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <p className="font-bold text-slate-900 text-sm">ReportSaathi</p>
              <p className={`text-[11px] text-slate-500 ${hi}`}>{t.brandSubtitle}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1 rounded-md text-slate-500 hover:bg-slate-100"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <p className={`px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 ${hi}`}>
            {t.workspaceLabel}
          </p>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${hi} ${
                  isActive
                    ? "bg-teal-50 text-teal-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}

          <div className="pt-4 mt-4 border-t border-slate-200">
            <Link
              to="/"
              onClick={onClose}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 ${hi}`}
            >
              <Home className="h-4 w-4 shrink-0" />
              <span>{t.navBackLanding}</span>
            </Link>
          </div>
        </nav>

        <div className={`p-3 m-3 rounded-lg bg-teal-50 border border-teal-200 text-xs text-teal-900 ${hi}`}>
          <p className="font-semibold">{t.sidebarDemoTitle}</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-teal-800">
            {t.sidebarDemoDesc}
          </p>
        </div>
      </aside>
    </>
  );
}
