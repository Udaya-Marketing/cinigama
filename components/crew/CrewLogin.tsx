"use client";

import { useFormState, useFormStatus } from "react-dom";
import { Phone, ArrowRight, ShieldCheck, Camera, AlertCircle } from "lucide-react";
import { loginWithPhoneAction, type LoginActionState } from "@/app/crew/actions";

interface CrewLoginProps {
  redirectTo?: string;
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full inline-flex items-center justify-center space-x-2.5 py-3.5 px-6 bg-[#5A1A22] hover:bg-[#431118] text-ivory text-xs uppercase tracking-[0.2em] font-medium transition-colors duration-300 disabled:opacity-60 shadow-md"
    >
      <span>{pending ? "Verifying..." : "Access Crew Schedule"}</span>
      <ArrowRight className="w-4 h-4" />
    </button>
  );
}

const initialState: LoginActionState = {};

export default function CrewLogin({ redirectTo = "/crew" }: CrewLoginProps) {
  const [state, formAction] = useFormState(loginWithPhoneAction, initialState);

  return (
    <div className="min-h-screen bg-ivory pt-28 sm:pt-36 pb-20 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-md bg-white border border-[#D8B4B8] shadow-xl rounded-sm overflow-hidden">
        {/* Top Maroon Header Banner */}
        <div className="bg-[#5A1A22] text-ivory px-6 py-6 text-center space-y-2">
          <div className="w-11 h-11 mx-auto rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
            <Camera className="w-5 h-5 text-ivory" />
          </div>
          <span className="text-[10px] uppercase tracking-[0.28em] text-ivory/75 block font-sans">
            Cinigama Studios
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-light tracking-wide">
            Crew Schedule Portal
          </h1>
        </div>

        {/* Login Form Body */}
        <div className="p-6 sm:p-8 bg-[#FDF8F8] space-y-6">
          <div className="text-center space-y-1.5">
            <p className="text-xs sm:text-sm text-warmgray font-light leading-relaxed">
              Enter your registered mobile number to view your assigned event schedules and assembly details.
            </p>
          </div>

          <form action={formAction} className="space-y-5">
            <input type="hidden" name="redirectTo" value={redirectTo} />

            <div className="space-y-2">
              <label
                htmlFor="crew-phone"
                className="block text-[11px] uppercase tracking-[0.2em] font-semibold text-[#5A1A22]"
              >
                Registered Mobile Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#8C4A52] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="crew-phone"
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  placeholder="e.g. 98470 02416 or +91 97902 74019"
                  className="w-full pl-10 pr-4 py-3 bg-white border border-[#D8B4B8] text-charcoal placeholder:text-warmgray/45 text-sm focus:outline-none focus:border-[#5A1A22] font-mono transition-colors rounded-sm"
                />
              </div>
            </div>

            {state?.error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2 rounded-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{state.error}</span>
              </div>
            )}

            <SubmitButton />
          </form>

          <div className="pt-4 border-t border-[#EBD5D8] flex items-center justify-center gap-2 text-[11px] text-warmgray">
            <ShieldCheck className="w-3.5 h-3.5 text-[#5A1A22]" />
            <span>Direct access for verified Cinigama photographers &amp; admins</span>
          </div>
        </div>
      </div>
    </div>
  );
}

