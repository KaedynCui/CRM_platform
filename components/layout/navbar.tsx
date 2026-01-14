"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Bell, ChevronDown, Settings, LogOut } from "lucide-react";
import SearchBox from "@/components/search/search-box";

export default function Navbar() {
  const router = useRouter();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const [dealsMenuOpen, setDealsMenuOpen] = useState(false);
  const dealsMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
      if (
        dealsMenuRef.current &&
        !dealsMenuRef.current.contains(e.target as Node)
      ) {
        setDealsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSettings = () => {
    setUserMenuOpen(false);
    router.push("/settings");
  };

  const handleSignOut = async () => {
    setUserMenuOpen(false);
    await signOut({ callbackUrl: "/login" });
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="flex h-16 items-center pl-2 pr-6 gap-4">
        <div
          className="flex items-center cursor-pointer py-2 -ml-1 pl-1 pr-2"
          onClick={() => router.push("/admin/deals")}
        >
          <Image
            src="/LifexLogo.png"
            alt="LifeX CRM"
            width={180}
            height={52}
            priority
            className="h-10 w-auto opacity-95 hover:opacity-100 transition"
          />
        </div>

        <SearchBox />

        <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
          <div className="relative" ref={dealsMenuRef}>
            <button
              type="button"
              onClick={() => setDealsMenuOpen((v) => !v)}
              className="flex items-center gap-1 text-blue-600 font-semibold hover:text-blue-700 transition-colors"
            >
              Deals
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  dealsMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {dealsMenuOpen && (
              <div className="absolute left-0 mt-2 w-40 rounded-lg bg-white shadow-lg border border-slate-200 z-50 overflow-hidden">
                <button
                  className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                  onClick={() => {
                    router.push("/deals");
                    setDealsMenuOpen(false);
                  }}
                >
                  Deals
                </button>
                <button
                  className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                  onClick={() => {
                    router.push("/admin/lost");
                    setDealsMenuOpen(false);
                  }}
                >
                  Lost
                </button>
                <button
                  className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                  onClick={() => {
                    router.push("/admin/history");
                    setDealsMenuOpen(false);
                  }}
                >
                  History
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => router.push("/admin/dashboard")}
            className="hover:text-slate-900 transition-colors"
          >
            Dashboard
          </button>
        </nav>

        <div className="flex-1" />

        <div className="flex items-center gap-4">
          <button className="px-2 w-9 h-9 hover:bg-slate-100 rounded-md transition-colors">
            <Bell className="h-5 w-5 text-slate-600" />
          </button>

          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setUserMenuOpen((v) => !v)}
              className="h-9 w-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold border border-indigo-200 hover:ring-2 hover:ring-indigo-300 transition"
              aria-label="User menu"
            >
              JD
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white shadow-lg border border-slate-200 z-50 overflow-hidden">
                <div className="flex items-center gap-3 px-4 py-3 border-b">
                  <div className="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center text-white font-semibold">
                    LT
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">
                      LifeX Team
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      THINK ADVANCE SOLUTIONS T/A LIFEX
                    </div>
                  </div>
                </div>

                <div className="py-1">
                  <button
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                    onClick={handleSettings}
                  >
                    <Settings className="h-4 w-4 text-slate-400" />
                    <span>Settings</span>
                  </button>

                  <button
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                    onClick={handleSignOut}
                  >
                    <LogOut className="h-4 w-4 text-slate-400" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
