"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  User,
  CheckCircle2,
  Phone,
  ClipboardList,
  Shirt,
  ShieldCheck,
  Sparkles,
  CheckSquare,
  Square,
  FileText,
  MessageCircle,
  ChevronDown,
} from "lucide-react";
import {
  CrewConfirmationPayload,
  CrewEvent,
  CrewProfile,
} from "@/types/crew";

const WHATSAPP_CONFIRMATION_NUMBER = "917904518754";

const CREW_TERMS_AND_CONDITIONS = [
  {
    title: "1. Punctuality & Assemble Time",
    body: "All crew members must report at the designated assemble location strictly on or before the confirmed assemble time. Late arrivals without prior approval from the Event Manager may result in reassignment or fee deduction.",
  },
  {
    title: "2. Dress Code & Professional Appearance",
    body: "Crew members must adhere to the event dress code (All-Black Smart Casual / Ethnic Formal without visible brand logos) and wear their Cinigama Crew ID Badge throughout the event.",
  },
  {
    title: "3. Equipment Readiness & Redundancy",
    body: "Each photographer/cinematographer is responsible for bringing fully charged batteries, dual-slot formatted memory cards, backup camera bodies, and required lenses/triggers as listed in the gear checklist.",
  },
  {
    title: "4. Media Safety & Raw Data Handover",
    body: "Dual-card recording must be enabled at all times. Memory cards must not be formatted until raw footage/photos are securely backed up and verified by the Event Manager or studio data desk.",
  },
  {
    title: "5. Client & Guest Etiquette",
    body: "Maintain calm, respectful, and discreet conduct around the couple, elders, priests, and guests. Crew members must not consume alcohol or smoke while on duty.",
  },
  {
    title: "6. Confidentiality & Social Media Policy",
    body: "No behind-the-scenes clips, client portraits, or event footage may be posted on personal social media or shared with third parties without written approval from Cinigama Studios.",
  },
  {
    title: "7. Team Coordination & Emergency Changes",
    body: "In case of any unavoidable emergency, inform the Event Manager immediately at least 24 hours prior. Team members must coordinate closely with the lead throughout all rituals.",
  },
];

interface CrewEventDetailProps {
  event: CrewEvent;
  crewProfile?: CrewProfile;
  onBack: () => void;
  onConfirm: (eventId: string, payload: CrewConfirmationPayload) => Promise<void>;
}

function formatFullDate(isoOrRaw: string): string {
  try {
    const parsed = new Date(isoOrRaw);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
  } catch {
    // fallback
  }
  return isoOrRaw;
}

function formatTimestamp(iso?: string): string {
  if (!iso) return "";
  try {
    const parsed = new Date(iso);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  } catch {
    // fallback
  }
  return iso;
}

export default function CrewEventDetail({
  event,
  crewProfile,
  onBack,
  onConfirm,
}: CrewEventDetailProps) {
  const isTeam = event.assignment_type === "team";

  // First-time confirmation checkboxes
  const [dateConfirmed, setDateConfirmed] = useState(false);
  const [timeConfirmed, setTimeConfirmed] = useState(false);
  const [modeConfirmed, setModeConfirmed] = useState(false);
  const [hasReadTerms, setHasReadTerms] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [crewNote, setCrewNote] = useState(event.crew_note || "");
  const [submitting, setSubmitting] = useState(false);

  const termsRef = useRef<HTMLDivElement | null>(null);

  // Interactive gear checklist state
  const [checkedGear, setCheckedGear] = useState<Record<number, boolean>>({});

  // Check if terms container fits without scrolling
  useEffect(() => {
    if (event.confirmed) return;
    const el = termsRef.current;
    if (el && el.scrollHeight <= el.clientHeight + 12) {
      setHasReadTerms(true);
    }
  }, [event.confirmed]);

  const handleTermsScroll = () => {
    const el = termsRef.current;
    if (!el || hasReadTerms) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 16) {
      setHasReadTerms(true);
    }
  };

  const allConfirmedChecked =
    dateConfirmed && timeConfirmed && modeConfirmed && hasReadTerms && termsAccepted;

  const buildWhatsAppConfirmationUrl = () => {
    const crewSummary = isTeam
      ? `Team (${event.crew_members.map((m) => `${m.name} - ${m.role}`).join(", ")})`
      : `Individual (${event.my_role})`;

    const lines = [
      `*CINIGAMA CREW CONFIRMATION*`,
      ``,
      `*Crew Member:* ${crewProfile?.name || "Crew"} (${crewProfile?.mobile || ""})`,
      `*Role:* ${event.my_role}`,
      `*Event:* ${event.name} (ID: ${event.id})`,
      `*Event Date:* ${formatFullDate(event.event_date)}`,
      `*Assemble Time:* ${event.assemble_time}`,
      `*Assemble Point:* ${event.assemble_location}`,
      `*Assignment:* ${crewSummary}`,
      `*Terms & Conditions:* Read & Accepted`,
    ];

    if (crewNote.trim()) {
      lines.push(`*Note:* ${crewNote.trim()}`);
    }

    return `https://wa.me/${WHATSAPP_CONFIRMATION_NUMBER}?text=${encodeURIComponent(
      lines.join("\n")
    )}`;
  };

  const handleConfirmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allConfirmedChecked) return;

    const whatsappUrl = buildWhatsAppConfirmationUrl();

    try {
      setSubmitting(true);
      const confirmPromise = onConfirm(event.id, {
        confirmed_date: event.event_date,
        confirmed_assemble_time: event.assemble_time,
        assignment_type: event.assignment_type,
        crew_note: crewNote.trim() || undefined,
      });

      // Open WhatsApp synchronously on user click so browsers treat it as a direct gesture
      const win = window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      if (!win || win.closed || typeof win.closed === "undefined") {
        window.location.href = whatsappUrl;
      }

      await confirmPromise;
    } finally {
      setSubmitting(false);
    }
  };

  const toggleGearItem = (idx: number) => {
    setCheckedGear((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="min-h-screen bg-ivory pt-28 sm:pt-36 pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-8">
        {/* Back Link */}
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center space-x-2 text-xs uppercase tracking-[0.2em] text-warmgray hover:text-charcoal transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-bronze" />
          <span>Back to Assigned Events</span>
        </button>

        {/* Event Title Header */}
        <div className="border-b border-bordergray/70 pb-8 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[10px] sm:text-[11px] font-sans uppercase tracking-[0.25em] text-bronze font-semibold">
              {event.my_role}
            </span>
            <span className="text-warmgray/40">•</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-beige border border-bordergray text-charcoal text-[10px] uppercase tracking-wider font-mono rounded-sm">
              {isTeam ? (
                <>
                  <Users className="w-3 h-3 text-bronze" />
                  <span>Team Assignment ({event.crew_members.length} Crew)</span>
                </>
              ) : (
                <>
                  <User className="w-3 h-3 text-bronze" />
                  <span>Individual Assignment</span>
                </>
              )}
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl text-charcoal font-light tracking-tight leading-[1.1]">
            {event.name}
          </h1>

          <div className="flex flex-wrap gap-4 text-xs text-warmgray pt-1">
            <div className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-bronze" />
              <span className="text-charcoal font-medium">
                {formatFullDate(event.event_date)}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-bronze" />
              <span className="text-charcoal font-mono font-medium">
                Assemble: {event.assemble_time}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-bronze" />
              <span>
                {event.venue}, {event.city}
              </span>
            </div>
          </div>
        </div>

        {/* FIRST-TIME CONFIRMATION GATE (shown if not yet confirmed) */}
        {!event.confirmed ? (
          <form
            onSubmit={handleConfirmSubmit}
            className="bg-beige/45 border-2 border-bronze/60 rounded-sm p-6 sm:p-10 space-y-8 shadow-md animate-in fade-in duration-300"
          >
            <div className="space-y-2 border-b border-bordergray/60 pb-5">
              <div className="flex items-center space-x-2 text-bronze">
                <Sparkles className="w-4 h-4" />
                <span className="text-[10px] uppercase tracking-[0.25em] font-semibold">
                  First-Time Event Confirmation Required
                </span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl text-charcoal font-light">
                Confirm Your Date, Assemble Time & Crew Mode
              </h2>
              <p className="text-xs sm:text-sm text-warmgray font-light leading-relaxed">
                Before accessing the full call sheet, please verify the event date,
                assemble time,{" "}
                {isTeam
                  ? "your assigned team crew roster,"
                  : "your individual assignment,"}{" "}
                and read all Terms &amp; Conditions below.
              </p>
            </div>

            {/* 1. Event Date & Assemble Time Confirmation Boxes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label
                className={`p-5 border rounded-sm cursor-pointer transition-all flex items-start space-x-3.5 ${
                  dateConfirmed
                    ? "bg-ivory border-bronze shadow-sm"
                    : "bg-ivory/70 border-bordergray hover:border-bronze/60"
                }`}
              >
                <input
                  type="checkbox"
                  checked={dateConfirmed}
                  onChange={(e) => setDateConfirmed(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-bronze cursor-pointer"
                />
                <div className="space-y-1">
                  <span className="text-[10px] uppercase tracking-widest text-bronze font-semibold block">
                    1. Event Date
                  </span>
                  <span className="font-serif text-xl text-charcoal block">
                    {formatFullDate(event.event_date)}
                  </span>
                  <span className="text-xs text-warmgray font-light block">
                    I confirm my availability for this event date.
                  </span>
                </div>
              </label>

              <label
                className={`p-5 border rounded-sm cursor-pointer transition-all flex items-start space-x-3.5 ${
                  timeConfirmed
                    ? "bg-ivory border-bronze shadow-sm"
                    : "bg-ivory/70 border-bordergray hover:border-bronze/60"
                }`}
              >
                <input
                  type="checkbox"
                  checked={timeConfirmed}
                  onChange={(e) => setTimeConfirmed(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-bronze cursor-pointer"
                />
                <div className="space-y-1">
                  <span className="text-[10px] uppercase tracking-widest text-bronze font-semibold block">
                    2. Assemble Time & Point
                  </span>
                  <span className="font-mono text-lg font-semibold text-charcoal block">
                    {event.assemble_time}
                  </span>
                  <span className="text-xs text-warmgray font-light block">
                    {event.assemble_location}
                  </span>
                </div>
              </label>
            </div>

            {/* 2. Team or Individual Crew Confirmation */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.2em] font-semibold text-charcoal flex items-center gap-2">
                  {isTeam ? (
                    <Users className="w-4 h-4 text-bronze" />
                  ) : (
                    <User className="w-4 h-4 text-bronze" />
                  )}
                  <span>
                    3. {isTeam ? "Assigned Team Crew Roster" : "Individual Assignment"}
                  </span>
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-bronze">
                  {isTeam ? `${event.crew_members.length} Members` : "Solo Crew"}
                </span>
              </div>

              {isTeam ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {event.crew_members.map((member) => (
                    <div
                      key={member.id}
                      className="p-3.5 bg-ivory border border-bordergray/80 rounded-sm flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-charcoal">
                            {member.name}
                          </span>
                          {member.isLead && (
                            <span className="px-1.5 py-0.5 bg-bronze/15 text-bronze text-[9px] uppercase tracking-wider font-semibold rounded">
                              Lead
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-warmgray block">
                          {member.role}
                        </span>
                      </div>
                      <a
                        href={`tel:${member.mobile.replace(/\s+/g, "")}`}
                        onClick={(e) => e.stopPropagation()}
                        className="p-2 text-bronze hover:bg-beige rounded-full transition-colors"
                        title={`Call ${member.name}`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 bg-ivory border border-bordergray/80 rounded-sm text-xs sm:text-sm text-warmgray font-light">
                  This is an <strong className="text-charcoal font-medium">Individual Assignment</strong> ({event.my_role}). You will report directly at the assemble location without additional team crew.
                </div>
              )}

              <label
                className={`p-4 border rounded-sm cursor-pointer transition-all flex items-start space-x-3 ${
                  modeConfirmed
                    ? "bg-ivory border-bronze shadow-sm"
                    : "bg-ivory/70 border-bordergray hover:border-bronze/60"
                }`}
              >
                <input
                  type="checkbox"
                  checked={modeConfirmed}
                  onChange={(e) => setModeConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-bronze cursor-pointer"
                />
                <span className="text-xs sm:text-sm text-charcoal font-light">
                  {isTeam
                    ? `I confirm assembling with the team (${event.crew_members.length} crew members) on ${formatFullDate(event.event_date)} at ${event.assemble_time}.`
                    : `I confirm this individual assignment on ${formatFullDate(event.event_date)} at ${event.assemble_time}.`}
                </span>
              </label>
            </div>

            {/* 3. Terms & Conditions (Must scroll & read all before confirming) */}
            <div className="space-y-3 pt-2 border-t border-bordergray/60">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.2em] font-semibold text-charcoal flex items-center gap-2">
                  <FileText className="w-4 h-4 text-bronze" />
                  <span>4. Terms &amp; Conditions</span>
                </span>
                {hasReadTerms ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>All Read</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-bronze">
                    <ChevronDown className="w-3 h-3 animate-bounce" />
                    <span>Scroll to read all</span>
                  </span>
                )}
              </div>

              <div
                ref={termsRef}
                onScroll={handleTermsScroll}
                className="max-h-52 overflow-y-auto bg-ivory border border-bordergray p-4 sm:p-5 rounded-sm space-y-4 text-xs text-warmgray leading-relaxed"
              >
                {CREW_TERMS_AND_CONDITIONS.map((term) => (
                  <div key={term.title} className="space-y-1">
                    <h4 className="font-semibold text-charcoal text-xs">
                      {term.title}
                    </h4>
                    <p className="font-light">{term.body}</p>
                  </div>
                ))}
              </div>

              <label
                className={`p-4 border rounded-sm transition-all flex items-start space-x-3 ${
                  !hasReadTerms
                    ? "bg-beige/30 border-bordergray/50 opacity-60 cursor-not-allowed"
                    : termsAccepted
                    ? "bg-ivory border-bronze shadow-sm cursor-pointer"
                    : "bg-ivory/70 border-bordergray hover:border-bronze/60 cursor-pointer"
                }`}
              >
                <input
                  type="checkbox"
                  disabled={!hasReadTerms}
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-bronze cursor-pointer disabled:cursor-not-allowed"
                />
                <span className="text-xs sm:text-sm text-charcoal font-light">
                  {hasReadTerms
                    ? "I have read and agree to all Cinigama Crew Terms & Conditions."
                    : "Please scroll through and read all Terms & Conditions above to enable this checkbox."}
                </span>
              </label>
            </div>

            {/* Optional Note */}
            <div>
              <label
                htmlFor="crew-note"
                className="block text-[10px] uppercase tracking-[0.2em] text-warmgray font-medium mb-2"
              >
                Optional Crew Note (Travel / Gear)
              </label>
              <input
                id="crew-note"
                type="text"
                placeholder="e.g. Bringing extra gimbal & 70-200mm lens"
                value={crewNote}
                onChange={(e) => setCrewNote(e.target.value)}
                className="w-full px-4 py-2.5 bg-ivory border border-bordergray text-charcoal text-xs focus:outline-none focus:border-bronze rounded-sm"
              />
            </div>

            {/* Confirm Button (Sends confirmation to WhatsApp 7904518754) */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <span className="text-[11px] text-warmgray font-light flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5 text-bronze" />
                <span>
                  Confirming will also send your confirmation to WhatsApp (+91 79045 18754).
                </span>
              </span>

              <button
                type="submit"
                disabled={!allConfirmedChecked || submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-8 py-4 bg-charcoal text-ivory text-xs uppercase tracking-[0.2em] font-medium hover:bg-bronze transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-md"
              >
                <ShieldCheck className="w-4 h-4 text-bronze" />
                <span>
                  {submitting
                    ? "Confirming..."
                    : "Confirm & Send to WhatsApp"}
                </span>
              </button>
            </div>
          </form>
        ) : (
          /* CONFIRMED EVENT CALL SHEET VIEW */
          <div className="space-y-8 animate-in fade-in duration-500">
            {/* Confirmed Banner */}
            <div className="p-5 bg-green-50/80 border border-green-200 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center space-x-3">
                <CheckCircle2 className="w-6 h-6 text-green-700 flex-shrink-0" />
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-green-800 font-semibold block">
                    Attendance &amp; Schedule Confirmed
                  </span>
                  <p className="text-xs sm:text-sm text-charcoal">
                    Confirmed for {formatFullDate(event.event_date)} at{" "}
                    <strong className="font-mono">{event.assemble_time}</strong>{" "}
                    ({isTeam ? "Team Crew" : "Individual"}).
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {event.confirmed_at && (
                  <span className="text-[11px] font-mono text-warmgray">
                    Confirmed: {formatTimestamp(event.confirmed_at)}
                  </span>
                )}
                <a
                  href={buildWhatsAppConfirmationUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-charcoal text-ivory text-[10px] uppercase tracking-wider hover:bg-bronze transition-colors rounded-sm"
                >
                  <MessageCircle className="w-3 h-3 text-bronze" />
                  <span>Send to WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Assemble & Venue Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 bg-beige/40 border border-bordergray rounded-sm space-y-4">
                <span className="text-[10px] uppercase tracking-[0.25em] text-bronze font-semibold block">
                  Reporting &amp; Assemble Details
                </span>
                <div className="space-y-3 text-xs sm:text-sm">
                  <div>
                    <span className="text-warmgray block text-[11px] uppercase tracking-wider">
                      Assemble Time
                    </span>
                    <span className="font-mono text-base font-semibold text-charcoal">
                      {event.assemble_time}
                    </span>
                  </div>
                  <div>
                    <span className="text-warmgray block text-[11px] uppercase tracking-wider">
                      Reporting Point
                    </span>
                    <span className="text-charcoal font-light">
                      {event.assemble_location}
                    </span>
                  </div>
                  {event.dress_code && (
                    <div className="pt-2 border-t border-bordergray/50 flex items-start gap-2">
                      <Shirt className="w-4 h-4 text-bronze mt-0.5 flex-shrink-0" />
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-warmgray block">
                          Dress Code
                        </span>
                        <span className="text-charcoal text-xs">
                          {event.dress_code}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Coordinator & Notes */}
              <div className="p-6 bg-ivory border border-bordergray rounded-sm space-y-4">
                <span className="text-[10px] uppercase tracking-[0.25em] text-bronze font-semibold block">
                  Call Sheet &amp; Coordinator
                </span>
                {event.call_sheet_notes && (
                  <p className="text-xs sm:text-sm text-warmgray font-light leading-relaxed">
                    {event.call_sheet_notes}
                  </p>
                )}
                {event.coordinator_name && (
                  <div className="pt-3 border-t border-bordergray/50 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-warmgray block">
                        Event Coordinator
                      </span>
                      <span className="text-sm font-medium text-charcoal">
                        {event.coordinator_name}
                      </span>
                    </div>
                    {event.coordinator_phone && (
                      <a
                        href={`tel:${event.coordinator_phone.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-charcoal text-ivory text-xs uppercase tracking-wider hover:bg-bronze transition-colors rounded-sm"
                      >
                        <Phone className="w-3.5 h-3.5 text-bronze" />
                        <span>Call</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Crew Roster (Team vs Individual) */}
            <div className="p-6 bg-ivory border border-bordergray rounded-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-[0.25em] text-bronze font-semibold flex items-center gap-2">
                  {isTeam ? (
                    <Users className="w-4 h-4" />
                  ) : (
                    <User className="w-4 h-4" />
                  )}
                  <span>
                    {isTeam ? "Assigned Team Roster" : "Individual Assignment"}
                  </span>
                </span>
                <span className="text-xs font-mono text-warmgray">
                  {isTeam
                    ? `${event.crew_members.length} Crew Members`
                    : "Solo Coverage"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {event.crew_members.map((member) => (
                  <div
                    key={member.id}
                    className="p-4 bg-beige/30 border border-bordergray/70 rounded-sm flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-charcoal">
                          {member.name}
                        </span>
                        {member.isLead && (
                          <span className="px-1.5 py-0.5 bg-bronze/15 text-bronze text-[9px] uppercase tracking-wider font-semibold rounded">
                            Lead
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-warmgray block">
                        {member.role}
                      </span>
                      <span className="text-[11px] font-mono text-warmgray/80">
                        {member.mobile}
                      </span>
                    </div>
                    <a
                      href={`tel:${member.mobile.replace(/\s+/g, "")}`}
                      className="p-2.5 border border-bordergray bg-ivory text-bronze hover:bg-bronze hover:text-ivory transition-colors rounded-full"
                      aria-label={`Call ${member.name}`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            </div>

            {/* Equipment Checklist */}
            {event.equipment_checklist && event.equipment_checklist.length > 0 && (
              <div className="p-6 bg-beige/30 border border-bordergray rounded-sm space-y-4">
                <div className="flex items-center gap-2 text-bronze">
                  <ClipboardList className="w-4 h-4" />
                  <span className="text-[10px] uppercase tracking-[0.25em] font-semibold">
                    Personal Gear Checklist
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {event.equipment_checklist.map((gear, idx) => {
                    const checked = Boolean(checkedGear[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleGearItem(idx)}
                        className={`p-3 border rounded-sm text-left text-xs flex items-center gap-2.5 transition-colors ${
                          checked
                            ? "bg-ivory border-bronze/50 text-warmgray line-through"
                            : "bg-ivory border-bordergray/80 text-charcoal hover:border-bronze"
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-bronze flex-shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-warmgray flex-shrink-0" />
                        )}
                        <span>{gear}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
