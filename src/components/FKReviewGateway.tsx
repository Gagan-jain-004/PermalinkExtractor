"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Link as LinkIcon,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  History,
  Trash2,
  Moon,
  Sun,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Search,
  BookOpen,
  Loader2,
  X
} from "lucide-react";

// Helper function to extract PID from Flipkart URL
function extractPID(input: string): string | null {
  let cleanInput = input.trim();
  // Strip surrounding quotes
  if (
    (cleanInput.startsWith('"') && cleanInput.endsWith('"')) ||
    (cleanInput.startsWith("'") && cleanInput.endsWith("'")) ||
    (cleanInput.startsWith("`") && cleanInput.endsWith("`"))
  ) {
    cleanInput = cleanInput.slice(1, -1).trim();
  }

  if (!cleanInput) return null;

  try {
    const parsedUrl = new URL(cleanInput);
    const pid = parsedUrl.searchParams.get("pid");
    if (pid) return pid;
  } catch {
    // Fallback to regex if URL parsing fails
  }

  // Fallback regex to capture pid=...
  const regex = /pid=([A-Za-z0-9]+)/i;
  const match = cleanInput.match(regex);
  if (match && match[1]) {
    return match[1];
  }

  return null;
}

// Check if input looks like a Flipkart URL
function isFlipkartUrl(input: string): boolean {
  let cleanInput = input.trim();
  if (
    (cleanInput.startsWith('"') && cleanInput.endsWith('"')) ||
    (cleanInput.startsWith("'") && cleanInput.endsWith("'")) ||
    (cleanInput.startsWith("`") && cleanInput.endsWith("`"))
  ) {
    cleanInput = cleanInput.slice(1, -1).trim();
  }

  try {
    const host = new URL(cleanInput).hostname;
    return host.endsWith("flipkart.com") || host === "flipkart.com";
  } catch {
    return cleanInput.toLowerCase().includes("flipkart.com");
  }
}

interface HistoryItem {
  url: string;
  pid: string;
  index: string;
  timestamp: number;
}

export default function FKReviewGateway() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  // Read state from URL search params
  const urlParam = searchParams.get("url") || "";
  const indexParam = searchParams.get("index") || "1";

  // Local state for editing inputs
  const [urlInput, setUrlInput] = useState(urlParam);
  const [indexInput, setIndexInput] = useState(indexParam);

  // Status and details state
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(true);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Sync inputs with URL changes (for back/forward navigation or refresh)
  useEffect(() => {
    setUrlInput(urlParam);
    setIndexInput(indexParam);
  }, [urlParam, indexParam]);

  // Load localStorage assets (Theme & History)
  useEffect(() => {
    // Theme setup
    const savedTheme = localStorage.getItem("theme");
    const systemPrefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    if (savedTheme === "dark" || (!savedTheme && systemPrefersDark)) {
      setTheme("dark");
      document.documentElement.classList.add("dark");
    } else {
      setTheme("light");
      document.documentElement.classList.remove("dark");
    }

    // Search History setup
    const savedHistory = localStorage.getItem("fk_review_history_single");
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch {
        localStorage.removeItem("fk_review_history_single");
      }
    }
  }, []);

  // Sync warning if initial URL has validation warning
  useEffect(() => {
    if (urlParam) {
      if (!isFlipkartUrl(urlParam)) {
        setWarning("This doesn't look like a Flipkart URL — results may be incorrect.");
      } else {
        setWarning(null);
      }
      const pid = extractPID(urlParam);
      if (!pid) {
        setError("Couldn't find a product ID (pid) in this URL — please check the link and try again.");
      } else {
        setError(null);
      }
    } else {
      setError(null);
      setWarning(null);
    }
  }, [urlParam]);

  // Dark Mode toggle
  const toggleTheme = () => {
    if (theme === "light") {
      setTheme("dark");
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      setTheme("light");
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  // Add search entry to history
  const addToHistory = (url: string, pid: string, index: string) => {
    const updated = [
      { url, pid, index, timestamp: Date.now() },
      ...history.filter((item) => item.pid !== pid || item.index !== index)
    ].slice(0, 5);

    setHistory(updated);
    localStorage.setItem("fk_review_history_single", JSON.stringify(updated));
  };

  // Clear search history
  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem("fk_review_history_single");
  };

  // Load a URL + index from history
  const loadHistoryItem = (item: HistoryItem) => {
    setUrlInput(item.url);
    setIndexInput(item.index);
    setError(null);
    setWarning(null);

    const params = new URLSearchParams(searchParams.toString());
    params.set("url", item.url);
    params.set("index", item.index);
    router.push(`${pathname}?${params.toString()}`);
  };

  // Extracted Product ID based on url parameter in browser address
  const activePid = useMemo(() => {
    if (!urlParam) return null;
    return extractPID(urlParam);
  }, [urlParam]);

  // Generate review link object
  const generatedLink = useMemo(() => {
    if (!activePid) return null;
    const idxVal = Math.max(1, parseInt(indexParam) || 1);
    return {
      index: idxVal,
      url: `https://www.flipkart.com/reviews/${activePid}:${idxVal}`
    };
  }, [activePid, indexParam]);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setWarning(null);

    const rawInput = urlInput.trim();
    if (!rawInput) {
      setError("Please enter a Flipkart product URL.");
      return;
    }

    const pid = extractPID(rawInput);
    if (!pid) {
      setError("Couldn't find a product ID (pid) in this URL — please check the link and try again.");
      return;
    }

    const idxNum = parseInt(indexInput);
    if (isNaN(idxNum) || idxNum < 1) {
      setError("Index must be a positive integer starting at 1.");
      return;
    }

    setIsLoading(true);

    // Simulate link extraction/generation delay for loading feedback
    setTimeout(() => {
      if (!isFlipkartUrl(rawInput)) {
        setWarning("This doesn't look like a Flipkart URL — results may be incorrect.");
      }

      addToHistory(rawInput, pid, String(idxNum));

      // Write parameters to URL
      const params = new URLSearchParams();
      params.set("url", rawInput);
      params.set("index", String(idxNum));
      router.push(`${pathname}?${params.toString()}`);
      
      setIsLoading(false);
    }, 800);
  };

  return (
    <div className="w-full min-h-screen flex flex-col font-sans">
      {/* Header bar */}
      <header className="relative w-full bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-700 text-white py-8 px-4 text-center shadow-lg overflow-hidden select-none">
        {/* Subtle grid visual effect */}
        <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:14px_24px]"></div>

        {/* Dark mode toggle */}
        <button
          onClick={toggleTheme}
          aria-label="Toggle dark mode"
          className="absolute right-4 top-4 p-2 rounded-full bg-white/10 hover:bg-white/20 transition-all border border-white/10 text-white backdrop-blur-sm shadow"
        >
          {theme === "light" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
        </button>

        <div className="relative max-w-4xl mx-auto flex flex-col items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-purple-200 text-xs font-semibold tracking-wider uppercase border border-white/10 mb-1">
            <Sparkles className="h-3 w-3 animate-pulse" />
            Productivity Utility
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight drop-shadow-sm">
            FK Review Link Gateway
          </h1>
          <p className="text-purple-100 text-sm md:text-base font-light max-w-xl">
            Flipkart Review Permalink Extractor & Preview Tool
          </p>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 flex flex-col gap-6">

        {/* Top Split Section: URL inputs + collapsible details */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">

          {/* Main Controls Card */}
          <div className="md:col-span-8 space-y-6">
            <div className="bg-white dark:bg-[#130f20] border border-slate-200/60 dark:border-[#261e3d] shadow-md rounded-2xl p-6 md:p-8 transition-colors">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
                <LinkIcon className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                Configure Link Extractor
              </h2>

              <form onSubmit={handleGenerate} className="space-y-6">
                {/* URL input field */}
                <div className="space-y-2">
                  <label
                    htmlFor="flipkart-url"
                    className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Flipkart Product URL
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search className="h-5 w-5 text-slate-400" />
                    </div>
                    <input
                      id="flipkart-url"
                      type="text"
                      disabled={isLoading}
                      placeholder="Paste your Flipkart product link here... (must contain pid=...)"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      className="block w-full pl-10 pr-10 py-3 bg-slate-50 dark:bg-[#0d0a16] border border-slate-300 dark:border-[#261e3d] rounded-xl text-sm md:text-base text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 focus:bg-white dark:focus:bg-[#130f20] transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                    {urlInput && !isLoading && (
                      <button
                        type="button"
                        onClick={() => setUrlInput("")}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                        aria-label="Clear URL input"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Index input field */}
                <div className="space-y-2">
                  <label
                    htmlFor="start-index"
                    className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Review Index
                  </label>
                  <input
                    id="start-index"
                    type="number"
                    min="1"
                    disabled={isLoading}
                    value={indexInput}
                    onChange={(e) => setIndexInput(e.target.value)}
                    className="block w-full px-4 py-3 bg-slate-50 dark:bg-[#0d0a16] border border-slate-300 dark:border-[#261e3d] rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>

                {/* Error messages block */}
                {error && (
                  <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl text-red-700 dark:text-red-300 text-sm animate-fade-in">
                    <AlertTriangle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
                    <p>{error}</p>
                  </div>
                )}

                {/* Warning message block */}
                {warning && !error && (
                  <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 rounded-xl text-amber-700 dark:text-amber-300 text-sm animate-fade-in">
                    <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
                    <p>{warning}</p>
                  </div>
                )}

                {/* Generate button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className={`w-full flex items-center justify-center gap-2 py-3.5 px-5 text-white font-semibold rounded-xl transition-all shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-violet-500 ${
                    isLoading
                      ? "bg-violet-400 dark:bg-violet-800 cursor-not-allowed opacity-80"
                      : "bg-violet-600 hover:bg-violet-700 active:bg-violet-800 dark:bg-violet-700 dark:hover:bg-violet-600 dark:active:bg-violet-800 hover:shadow-lg"
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      Generate Link
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Target Display Panel: Renders loading state or generated card directly below the configurations */}
            {isLoading ? (
              <div className="bg-white dark:bg-[#130f20] border border-slate-200/60 dark:border-[#261e3d] shadow-md rounded-2xl p-6 md:p-8 text-center space-y-4 transition-colors animate-fade-in flex flex-col items-center justify-center py-10">
                <div className="relative flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full bg-violet-500/10 dark:bg-violet-500/5 animate-ping h-12 w-12"></div>
                  <div className="relative z-10 animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-violet-600 dark:border-violet-400"></div>
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 animate-pulse">
                    Generating Review Permalink...
                  </h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    Extracting product ID and setting up redirect gateway...
                  </p>
                </div>
              </div>
            ) : (
              generatedLink && (
                <div className="bg-white dark:bg-[#130f20] border border-slate-200/60 dark:border-[#261e3d] shadow-md rounded-2xl p-6 md:p-8 text-center space-y-4 transition-colors animate-fade-in">
                  <div className="flex flex-col items-center gap-1">
                    {/* <div className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-100/50 dark:border-violet-900/40 mb-2">
                      Review Index #{generatedLink.index}
                    </div> */}
                    <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                      Review Permalink is Ready!
                    </h3>
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      Click below to view the review directly on Flipkart.
                    </p>
                  </div>

                  <a
                    href={generatedLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 dark:bg-violet-700 dark:hover:bg-violet-600 rounded-xl transition-all shadow-md hover:shadow-lg"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open in Flipkart
                  </a>
                </div>
              )
            )}
          </div>

          {/* Collapsible Info / History column */}
          <div className="md:col-span-4 flex flex-col gap-6">

            {/* How it Works Panel */}
            <div className="bg-white dark:bg-[#130f20] border border-slate-200/60 dark:border-[#261e3d] shadow-md rounded-2xl transition-colors overflow-hidden">
              <button
                onClick={() => setIsHowItWorksOpen(!isHowItWorksOpen)}
                className="w-full px-6 py-4 flex items-center justify-between text-left font-bold text-slate-800 dark:text-slate-100 border-b border-slate-100 dark:border-[#261e3d] hover:bg-slate-50 dark:hover:bg-[#0d0a16]/40 transition-all"
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                  How it Works
                </span>
                {isHowItWorksOpen ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {isHowItWorksOpen && (
                <div className="p-6 space-y-4 text-sm text-slate-600 dark:text-slate-400 leading-relaxed animate-fade-in">
                  <ol className="space-y-4 list-decimal list-inside marker:text-violet-600 dark:marker:text-violet-400 marker:font-bold">
                    <li className="pl-1 text-slate-600 dark:text-slate-400">
                      Paste your Flipkart product URL in the input field.
                    </li>
                    <li className="pl-1 text-slate-600 dark:text-slate-400">
                      Set the review Index 1,2,3,4,5 number whichever works for you.
                    </li>
                    <li className="pl-1 text-slate-600 dark:text-slate-400">
                      Click <strong className="text-slate-800 dark:text-slate-200">Generate Link</strong>.
                    </li>
                    <li className="pl-1 text-slate-600 dark:text-slate-400">
                      Click Open in flipkart button . <strong className="text-slate-800 dark:text-slate-200"> If not any review shows up on the flipkart </strong>, Keep changing index to 2,3,4,5,. in input and again click on generate link. 
                    </li>
                    <li className="pl-1 text-slate-600 dark:text-slate-400">
                      Once page opens, click <strong className="text-slate-800 dark:text-slate-200">View all reviews of the product</strong>.
                    </li>
                    <li className="pl-1 text-slate-600 dark:text-slate-400">
                      Flipkart reviews will shown up there , filter most recent and search your review then click on   <strong className="text-slate-800 dark:text-slate-200">^  then click on permalink . </strong>
                    </li>
                  </ol>
                  {/* <div className="mt-4 p-3 bg-violet-50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/30 rounded-xl flex gap-2.5 items-start text-xs text-violet-800 dark:text-violet-300">
                    <Info className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400 mt-0.5" />
                    <p>
                    </p>
                  </div> */}
                </div>
              )}
            </div>

            {/* Local Storage Search History Panel */}
            <div className="bg-white dark:bg-[#130f20] border border-slate-200/60 dark:border-[#261e3d] shadow-md rounded-2xl p-6 transition-colors">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <History className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                  Recent Searches
                </h3>
                {history.length > 0 && (
                  <button
                    onClick={clearHistory}
                    disabled={isLoading}
                    className="text-xs text-red-500 hover:text-red-600 dark:hover:text-red-400 flex items-center gap-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-4">
                  No recent searches. Valid generations will be saved here.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {history.map((item, index) => (
                    <button
                      key={index}
                      onClick={() => loadHistoryItem(item)}
                      disabled={isLoading}
                      className="w-full text-left p-3 rounded-xl border border-slate-100 dark:border-[#261e3d] bg-slate-50/50 dark:bg-[#0d0a16]/30 hover:bg-violet-50/40 dark:hover:bg-[#1b152d]/50 hover:border-violet-100 dark:hover:border-[#3d3062]/50 transition-all group disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-violet-600 dark:text-violet-400 mb-1">
                        <span>PID: {item.pid}</span>
                        <span className="text-slate-400 dark:text-slate-500 text-[10px]">Index: #{item.index}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate font-mono select-none">
                        {item.url}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>

      </main>

      {/* Footer bar */}
      <footer className="w-full text-center border-t border-slate-200/60 dark:border-[#261e3d] py-6 text-xs text-slate-400 dark:text-slate-500 bg-slate-50/50 dark:bg-[#0d0a16]/40 mt-auto transition-colors">
        <p className="max-w-4xl mx-auto px-4">
          FK Review Link Gateway is a client-side productivity tool and is not affiliated with, authorized, or endorsed by Flipkart. All product names, logos, and brands are property of their respective owners.
        </p>
      </footer>
    </div>
  );
}
