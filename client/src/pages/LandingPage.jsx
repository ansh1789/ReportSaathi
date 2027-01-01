import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  FlaskConical,
  GitCompareArrows,
  Languages,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import DemoBanner from "../components/layout/DemoBanner.jsx";
import Footer from "../components/layout/Footer.jsx";
import LanguageToggle from "../components/common/LanguageToggle.jsx";
import { fetchHealthStatus } from "../api/axiosClient.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const COPY = {
  en: {
    login: "Login",
    register: "Register",
    openDashboard: "Open Dashboard",
    badge: "Final-Year Academic Demonstration",
    titleBefore: "Understand synthetic lab reports in ",
    titleHighlight: "simple English & Hindi",
    subtitle:
      "Upload a synthetic CBC or blood glucose report, review extracted values, check deterministic backend range flags, read plain-language explanations, and compare results over time.",
    goDashboard: "Go to Dashboard",
    demoCta: "Try Fictional Demo Account",
    signIn: "Sign In",
    healthTitle: "Live Service Connectivity",
    healthNote:
      "All three services run locally. Synthetic CBC & Blood Glucose reports flow through the real extraction, range evaluation, and Gemini pipeline.",
    pipelineTitle: "How the 3-Service Pipeline Works",
    features: [
      {
        icon: FileSearch,
        title: "Real Document Extraction",
        desc: "PyMuPDF extracts digital PDFs while Tesseract OCR handles scanned reports and images, flagging uncertain rows for manual review.",
      },
      {
        icon: ShieldCheck,
        title: "Deterministic Range Evaluation",
        desc: "LOW, NORMAL, HIGH, and NEEDS_REVIEW classifications run purely in Express backend code against each report's printed reference range.",
      },
      {
        icon: Languages,
        title: "Simple English & Hindi Explanations",
        desc: "Gemini explains already-verified values in plain English or Hindi (Devanagari) alongside doctor discussion questions — never diagnoses.",
      },
      {
        icon: GitCompareArrows,
        title: "Unit-Safe Comparison & Trends",
        desc: "Track matching tests across dates with Recharts while refusing to compare incompatible units or silently invent conversions.",
      },
    ],
    steps: [
      [
        "1. Upload & Extract",
        "React sends PDF/PNG/JPG to Express, which validates via Multer and forwards to FastAPI (PyMuPDF / Tesseract OCR).",
      ],
      [
        "2. Review & Classify",
        "normalizer.js and rangeEvaluator.js classify printed ranges strictly as LOW, NORMAL, HIGH, or NEEDS_REVIEW.",
      ],
      [
        "3. Explain & Compare",
        "Gemini explains verified facts in EN/HI with doctor questions; comparator.js charts matching compatible-unit tests.",
      ],
    ],
  },
  hi: {
    login: "लॉगिन",
    register: "रजिस्टर",
    openDashboard: "डैशबोर्ड खोलें",
    badge: "फाइनल-ईयर शैक्षणिक डेमो प्रोजेक्ट",
    titleBefore: "सिंथेटिक लैब रिपोर्ट को समझें ",
    titleHighlight: "सरल हिंदी और अंग्रेजी में",
    subtitle:
      "सिंथेटिक CBC या ब्लड ग्लूकोज़ रिपोर्ट अपलोड करें, निकाले गए मान जांचें, प्रिंटेड रेफरेंस रेंज के आधार पर LOW/NORMAL/HIGH स्थिति देखें, सरल व्याख्या पढ़ें और पुरानी रिपोर्ट से तुलना करें।",
    goDashboard: "डैशबोर्ड पर जाएं",
    demoCta: "फिक्शनल डेमो अकाउंट से शुरू करें",
    signIn: "साइन इन",
    healthTitle: "लाइव सर्विस कनेक्टिविटी",
    healthNote:
      "तीनों सेवाएं लोकल पर चल रही हैं। सिंथेटिक CBC और ग्लूकोज़ रिपोर्ट असली एक्सट्रैक्शन, रेंज जांच और Gemini पाइपलाइन से गुजरती हैं।",
    pipelineTitle: "3-सर्विस पाइपलाइन कैसे काम करती है",
    features: [
      {
        icon: FileSearch,
        title: "असली डॉक्यूमेंट एक्सट्रैक्शन",
        desc: "PyMuPDF डिजिटल PDF से डेटा निकालता है और Tesseract OCR स्कैन की गई रिपोर्ट व इमेज पढ़ता है; अस्पष्ट मान समीक्षा के लिए चिह्नित होते हैं।",
      },
      {
        icon: ShieldCheck,
        title: "सटीक बैकएंड रेंज मूल्यांकन",
        desc: "LOW, NORMAL, HIGH और NEEDS_REVIEW की जांच केवल Express बैकएंड कोड में रिपोर्ट पर प्रिंटेड रेंज से की जाती है।",
      },
      {
        icon: Languages,
        title: "सरल हिंदी व अंग्रेजी व्याख्या",
        desc: "Gemini सत्यापित मानों को आसान हिंदी (देवनागरी) या अंग्रेजी में समझाता है और डॉक्टर से पूछने योग्य प्रश्न देता है — निदान नहीं।",
      },
      {
        icon: GitCompareArrows,
        title: "यूनिट-सुरक्षित तुलना और ट्रेंड्स",
        desc: "Recharts के साथ समान यूनिट वाले टेस्ट की तुलना करें; अलग-अलग यूनिट को बिना बताए कभी परिवर्तित नहीं किया जाता।",
      },
    ],
    steps: [
      [
        "1. अपलोड और एक्सट्रैक्ट",
        "React PDF/PNG/JPG Express को भेजता है, जो Multer से जांचकर FastAPI (PyMuPDF / Tesseract OCR) को भेजता है।",
      ],
      [
        "2. समीक्षा और वर्गीकरण",
        "normalizer.js और rangeEvaluator.js प्रिंटेड रेंज से LOW, NORMAL, HIGH या NEEDS_REVIEW निर्धारित करते हैं।",
      ],
      [
        "3. व्याख्या और तुलना",
        "Gemini हिंदी/अंग्रेजी में सरल व्याख्या व डॉक्टर प्रश्न बनाता है; comparator.js समान यूनिट के ट्रेंड चार्ट दिखाता है।",
      ],
    ],
  },
};

export default function LandingPage() {
  const { language, isHindi } = useLanguage();
  const { isAuthenticated, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [health, setHealth] = useState(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState("");

  const t = COPY[language] || COPY.en;
  const hiClass = isHindi ? "font-hindi" : "";

  useEffect(() => {
    fetchHealthStatus()
      .then((data) => setHealth(data))
      .catch(() => setHealth(null));
  }, []);

  async function handleDemoStart() {
    setDemoLoading(true);
    setDemoError("");
    try {
      await demoLogin();
      navigate("/dashboard");
    } catch (err) {
      setDemoError(err.response?.data?.error || "Unable to start demo session.");
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoBanner />

      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-teal-600 text-white flex items-center justify-center">
              <Activity className="h-5 w-5" />
            </div>
            <span className="font-bold text-slate-900">ReportSaathi</span>
          </div>
          <div className="flex items-center gap-3">
            <LanguageToggle compact />
            {isAuthenticated ? (
              <Link to="/dashboard" className={`btn-primary py-1.5 px-3 text-xs ${hiClass}`}>
                {t.openDashboard}
              </Link>
            ) : (
              <>
                <Link to="/login" className={`btn-secondary py-1.5 px-3 text-xs ${hiClass}`}>
                  {t.login}
                </Link>
                <Link to="/register" className={`btn-primary py-1.5 px-3 text-xs ${hiClass}`}>
                  {t.register}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-semibold text-teal-800 mb-4 ${hiClass}`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.badge}
            </span>
            <h1
              className={`text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight ${hiClass}`}
            >
              {t.titleBefore}
              <span className="text-teal-600">{t.titleHighlight}</span>
            </h1>
            <p className={`mt-4 text-base text-slate-600 max-w-2xl leading-relaxed ${hiClass}`}>
              {t.subtitle}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <Link to="/dashboard" className={`btn-primary px-5 py-2.5 ${hiClass}`}>
                  {t.goDashboard} <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleDemoStart}
                    disabled={demoLoading}
                    className={`btn-primary px-5 py-2.5 ${hiClass}`}
                  >
                    {demoLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FlaskConical className="h-4 w-4" />
                    )}
                    {t.demoCta}
                  </button>
                  <Link to="/login" className={`btn-secondary px-5 py-2.5 ${hiClass}`}>
                    {t.signIn} <ArrowRight className="h-4 w-4" />
                  </Link>
                </>
              )}
            </div>
            {demoError && <p className="mt-2 text-xs text-rose-600">{demoError}</p>}
          </div>

          <div className="lg:col-span-5">
            <div className="card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className={`text-sm font-semibold text-slate-900 ${hiClass}`}>
                  {t.healthTitle}
                </h2>
                <span className="text-[11px] font-medium text-slate-500">/api/health</span>
              </div>
              <div className="space-y-2.5 text-sm">
                <ServiceRow label="React + Vite Frontend" status="up" />
                <ServiceRow
                  label="Express REST API (:5000)"
                  status={health?.services?.express?.status || "unreachable"}
                />
                <ServiceRow
                  label="MongoDB Atlas"
                  status={health?.services?.mongodb?.status || "unknown"}
                />
                <ServiceRow
                  label="FastAPI Doc-Service (:8000)"
                  status={health?.services?.fastapi?.status || "unreachable"}
                />
              </div>
              <p className={`text-xs text-slate-500 border-t border-slate-100 pt-3 ${hiClass}`}>
                {t.healthNote}
              </p>
            </div>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card p-5">
                <div className="h-10 w-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center mb-3">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className={`text-sm font-semibold text-slate-900 ${hiClass}`}>{title}</h3>
                <p className={`mt-1.5 text-xs text-slate-600 leading-relaxed ${hiClass}`}>
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
          <div className="card p-6 sm:p-8 bg-slate-900 text-white border-slate-800">
            <h2 className={`text-lg font-semibold mb-4 ${hiClass}`}>{t.pipelineTitle}</h2>
            <div className="grid md:grid-cols-3 gap-6 text-sm">
              {t.steps.map(([step, text]) => (
                <div key={step} className="flex gap-3">
                  <CheckCircle2 className="h-5 w-5 text-teal-400 shrink-0 mt-0.5" />
                  <div>
                    <p className={`font-semibold ${hiClass}`}>{step}</p>
                    <p className={`mt-1 text-xs text-slate-300 leading-relaxed ${hiClass}`}>
                      {text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function ServiceRow({ label, status }) {
  const pill =
    status === "up"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : status === "not_configured" || status === "degraded"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : "bg-slate-100 text-slate-600 border-slate-200";

  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
      <span className="text-slate-700">{label}</span>
      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${pill}`}>
        {status.replace("_", " ")}
      </span>
    </div>
  );
}
