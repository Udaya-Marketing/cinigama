"use client";

import { useState } from "react";
import { Phone, ArrowRight, ShieldCheck, Camera, Sparkles } from "lucide-react";

interface CrewLoginProps {
  onLogin: (mobile: string) => Promise<void>;
  isLoading: boolean;
  error?: string | null;
}

export default function CrewLogin({
  onLogin,
  isLoading,
  error,
}: CrewLoginProps) {
  const [mobile, setMobile] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = mobile.replace(/\D/g, "");
    if (digits.length < 10) {
      setLocalError("Please enter a valid 10-digit mobile number.");
      return;
    }
    setLocalError(null);
    await onLogin(digits);
  };

  const displayError = localError || error;

  return (
    <div className="min-h-[85vh] bg-ivory flex items-center justify-center pt-32 pb-24 px-4 sm:px-8">
      <div className="max-w-lg w-full mx-auto space-y-8 animate-in fade-in duration-500">
        {/* Editorial Badge */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-beige border border-bordergray/60">
            <Camera className="w-3.5 h-3.5 text-bronze" />
            <span className="text-[10px] sm:text-[11px] font-sans uppercase tracking-[0.25em] text-bronze font-semibold">
              Cinigama Production Crew
            </span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl text-charcoal font-light tracking-tight leading-[1.1]">
            Crew Management <span className="italic font-normal">Portal</span>
          </h1>

          <p className="text-warmgray text-xs sm:text-sm font-light max-w-md mx-auto leading-relaxed">
            Enter your registered mobile number to view your assigned events,
            check assemble timings, and confirm your schedule.
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-beige/40 border border-bordergray p-6 sm:p-10 rounded-sm shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-bordergray/60">
            <span className="text-xs uppercase tracking-[0.2em] text-charcoal font-medium">
              Crew Sign In
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest text-bronze font-mono">
              <Sparkles className="w-3 h-3" />
              <span>Instant Access • No OTP</span>
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="crew-mobile"
                className="block text-[11px] uppercase tracking-[0.2em] font-medium text-charcoal mb-2"
              >
                Mobile Number
              </label>
              <div className="relative flex items-center">
                <span className="px-3.5 py-3.5 bg-beige border border-r-0 border-bordergray text-xs font-mono text-warmgray select-none">
                  +91
                </span>
                <input
                  id="crew-mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  placeholder="98765 43210"
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  className="w-full pl-4 pr-10 py-3.5 bg-ivory border border-bordergray text-charcoal placeholder:text-warmgray/45 text-sm focus:outline-none focus:border-bronze font-mono transition-colors"
                />
                <Phone className="w-4 h-4 text-warmgray/70 absolute right-3.5 pointer-events-none" />
              </div>
            </div>

            {displayError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-sm">
                {displayError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center space-x-2.5 py-4 bg-charcoal text-ivory text-xs uppercase tracking-[0.2em] font-medium hover:bg-bronze transition-colors duration-300 disabled:opacity-50"
            >
              <span>{isLoading ? "Signing In..." : "Access Assigned Events"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-bordergray/50 flex items-start gap-2.5 text-[11px] text-warmgray font-light">
            <ShieldCheck className="w-4 h-4 text-bronze flex-shrink-0 mt-0.5" />
            <span>
              Direct mobile sign-in without OTP for rapid on-location access.
              Your assigned call sheets and crew rosters load immediately.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

