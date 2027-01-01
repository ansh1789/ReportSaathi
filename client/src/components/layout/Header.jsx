import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, Menu, UserCircle2 } from "lucide-react";
import LanguageToggle from "../common/LanguageToggle.jsx";
import DemoDataBadge from "../common/DemoDataBadge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { UI_COPY } from "../../utils/uiCopy.js";

export default function Header({ title, onOpenMenu }) {
  const { user, logout } = useAuth();
  const { language, isHindi } = useLanguage();
  const t = UI_COPY[language] || UI_COPY.en;
  const hi = isHindi ? "font-hindi" : "";
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <LanguageToggle compact />
        {user ? (
          <div className="flex items-center gap-2.5 text-sm text-slate-700">
            <UserCircle2 className="h-5 w-5 text-teal-600 hidden sm:block" />
            <span className="hidden md:inline font-medium max-w-[160px] truncate">
              {user.name}
            </span>
            {user.isDemo && <DemoDataBadge label="DEMO" />}
            <button
              type="button"
              onClick={handleLogout}
              className="btn-secondary py-1.5 px-2.5 text-xs"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className={`hidden sm:inline ${hi}`}>{t.logout}</span>
            </button>
          </div>
        ) : (
          <Link to="/login" className={`btn-secondary py-1.5 px-3 text-xs ${hi}`}>
            {t.signIn}
          </Link>
        )}
      </div>
    </header>
  );
}
