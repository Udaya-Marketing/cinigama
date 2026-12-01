"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Phone,
  CheckCircle2,
  Edit3,
  MessageCircle,
  Users,
  User,
  ExternalLink,
  Printer,
  X,
  Lock,
  ScrollText,
} from "lucide-react";
import { CrewMember, CrewSchedule } from "@/types/crew";
import { confirmScheduleAction } from "@/app/crew/actions";
import ScheduleFormModal from "./ScheduleFormModal";

const WHATSAPP_CONFIRM_NUMBER = "917904518754";

interface CrewEventDetailProps {
  schedule: CrewSchedule;
  currentCrew: CrewMember;
  matchingMembers: CrewMember[];
  isAdmin: boolean;
  allCrew: CrewMember[];
}

export default function CrewEventDetail({
  schedule,
  currentCrew,
  matchingMembers,
  isAdmin,
  allCrew,
}: CrewEventDetailProps) {
  const router = useRouter();
  const memberIds = new Set(matchingMembers.map((m) => m.id));
  const existingConfirmation = schedule.confirmations?.find((c) =>
    memberIds.has(c.crewId)
  );

  const [isConfirmed, setIsConfirmed] = useState(Boolean(existingConfirmation));
  const [confirmedMode, setConfirmedMode] = useState<"individual" | "team">(
    existingConfirmation?.mode || "individual"
  );
  const [showConfirmModal, setShowConfirmModal] = useState(!existingConfirmation);
  const [selectedMode, setSelectedMode] = useState<"individual" | "team">("individual");
  const [hasScrolledTerms, setHasScrolledTerms] = useState(Boolean(existingConfirmation));
  const [agreedToTerms, setAgreedToTerms] = useState(Boolean(existingConfirmation));
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const termsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showConfirmModal || hasScrolledTerms) return;
    const el = termsRef.current;
    if (el && el.scrollHeight <= el.clientHeight + 4) {
      setHasScrolledTerms(true);
    }
  }, [showConfirmModal, hasScrolledTerms]);

  const handleTermsScroll = () => {
    const el = termsRef.current;
    if (!el || hasScrolledTerms) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 10) {
      setHasScrolledTerms(true);
    }
  };

  const buildWhatsAppUrl = (mode: "individual" | "team") => {
    const modeLabel = mode === "team" ? "Team" : "Individual";
    const message = [
      `*Cinigama Crew Confirmation (${modeLabel})*`,
      `Schedule: ${schedule.scheduleCode} (Event ID: ${schedule.eventId})`,
      `Couple: ${schedule.couplesName}`,
      `Event Date: ${schedule.date}`,
      `Assemble Time: ${schedule.assembleTime}`,
      `Crew: ${currentCrew.id} - ${currentCrew.name}`,
      `Status: Confirmed Event Date & Assemble Time (${modeLabel})`,
      `Terms: Agreed to work as a subcontractor for this event for Cinigama Studio under all terms & conditions.`,
    ].join("\n");

    return `https://wa.me/${WHATSAPP_CONFIRM_NUMBER}?text=${encodeURIComponent(message)}`;
  };

  const handleConfirmAndSendWhatsApp = () => {
    if (!hasScrolledTerms || !agreedToTerms) return;

    const whatsappUrl = buildWhatsAppUrl(selectedMode);
    // Open WhatsApp immediately in user gesture to avoid popup blockers
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");

    startTransition(async () => {
      const res = await confirmScheduleAction(schedule.eventId, selectedMode);
      if (res.success) {
        setIsConfirmed(true);
        setConfirmedMode(selectedMode);
        setShowConfirmModal(false);
        router.refresh();
      }
    });
  };

  return (
    <div className="min-h-screen bg-ivory pt-28 sm:pt-36 pb-24 px-3 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Navigation & Utility Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            href="/crew"
            className="inline-flex items-center space-x-2 text-xs uppercase tracking-[0.18em] text-[#5A1A22] font-semibold hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Assigned Events</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            {isConfirmed ? (
              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-green-50 border border-green-300 text-green-800 text-xs font-medium rounded-sm hover:bg-green-100 transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                <span>
                  Confirmed ({confirmedMode === "team" ? "Team" : "Individual"})
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                className="inline-flex items-center space-x-1.5 px-4 py-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs uppercase tracking-wider font-semibold rounded-sm shadow-sm transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Confirm via WhatsApp</span>
              </button>
            )}

            {isConfirmed && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-white border border-[#D8B4B8] text-charcoal text-xs uppercase tracking-wider hover:bg-[#FDF8F8] rounded-sm transition-colors"
              >
                <Printer className="w-3.5 h-3.5 text-[#5A1A22]" />
                <span className="hidden sm:inline">Print</span>
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => setIsEditOpen(true)}
                className="inline-flex items-center space-x-1.5 px-4 py-2 bg-[#5A1A22] hover:bg-[#431118] text-ivory text-xs uppercase tracking-wider font-medium rounded-sm transition-colors shadow-sm"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Schedule</span>
              </button>
            )}
          </div>
        </div>

        {/* Locked State Until Confirmed (unless Admin) */}
        {!isConfirmed ? (
          <div className="bg-[#FDF4F5] p-8 sm:p-12 border-2 border-[#C48B93] shadow-md rounded-sm text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#5A1A22]/10 border border-[#5A1A22]/30 flex items-center justify-center text-[#5A1A22]">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-2 max-w-md mx-auto">
              <span className="text-[10px] uppercase tracking-[0.25em] text-[#5A1A22] font-semibold block">
                Confirmation Required
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl text-charcoal font-light">
                {schedule.scheduleCode} — {schedule.couplesName}
              </h2>
              <p className="text-xs sm:text-sm text-warmgray font-light leading-relaxed">
                Please review all subcontractor terms &amp; conditions and confirm your event date &amp; assemble time to unlock the full event schedule, venue map QR codes, and team details.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowConfirmModal(true)}
              className="inline-flex items-center space-x-2 px-6 py-3 bg-[#5A1A22] hover:bg-[#431118] text-ivory text-xs uppercase tracking-[0.2em] font-medium rounded-sm shadow-sm transition-colors"
            >
              <ScrollText className="w-4 h-4" />
              <span>Review Terms &amp; Confirm Schedule</span>
            </button>
          </div>
        ) : (
          /* Reference-Style Schedule Sheet (Only visible after confirmation) */
          <div className="bg-[#FDF4F5] p-4 sm:p-8 border border-[#E6C7CA] shadow-md rounded-sm">
            {/* Top Title matching reference */}
            <div className="text-center mb-5 space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold text-[#5A1A22] tracking-wide">
                {schedule.scheduleCode} Event Schedule Details ({schedule.date})
              </h1>
              <p className="text-xs font-mono text-[#7C3B43]">
                Event ID: {schedule.eventId}
              </p>
            </div>

            {/* Main Bordered Table */}
            <div className="border-2 border-[#7C3B43] bg-[#FBF0F1] text-charcoal text-xs sm:text-sm overflow-hidden">
              {/* Maroon Banner Row */}
              <div className="bg-[#5A1A22] text-ivory text-center py-2.5 px-4 font-semibold tracking-wide">
                Hai Team, This is our upcoming event details
              </div>

              {/* Event Details Rows */}
              <div className="divide-y divide-[#C48B93]">
                <div className="grid grid-cols-12">
                  <div className="col-span-4 sm:col-span-3 p-3 sm:p-3.5 font-semibold text-charcoal border-r border-[#C48B93] bg-[#F8E7E9]">
                    Couple Name
                  </div>
                  <div className="col-span-8 sm:col-span-9 p-3 sm:p-3.5 font-medium">
                    {schedule.couplesName}
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 sm:col-span-3 p-3 sm:p-3.5 font-semibold text-charcoal border-r border-[#C48B93] bg-[#F8E7E9]">
                    Type of Event
                  </div>
                  <div className="col-span-8 sm:col-span-9 p-3 sm:p-3.5">
                    {schedule.eventType}
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 sm:col-span-3 p-3 sm:p-3.5 font-semibold text-charcoal border-r border-[#C48B93] bg-[#F8E7E9]">
                    Event Date
                  </div>
                  <div className="col-span-8 sm:col-span-9 p-3 sm:p-3.5 font-medium">
                    {schedule.date}
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 sm:col-span-3 p-3 sm:p-3.5 font-semibold text-charcoal border-r border-[#C48B93] bg-[#F8E7E9]">
                    Event Time
                  </div>
                  <div className="col-span-8 sm:col-span-9 p-3 sm:p-3.5">
                    {schedule.eventTime || "—"}
                  </div>
                </div>

                <div className="grid grid-cols-12">
                  <div className="col-span-4 sm:col-span-3 p-3 sm:p-3.5 font-semibold text-charcoal border-r border-[#C48B93] bg-[#F8E7E9]">
                    Assemble Time
                  </div>
                  <div className="col-span-8 sm:col-span-9 p-3 sm:p-3.5 font-semibold text-[#5A1A22]">
                    {schedule.assembleTime}
                  </div>
                </div>

                {/* Location Row with QR Codes & Map Links */}
                <div className="grid grid-cols-12">
                  <div className="col-span-4 sm:col-span-3 p-3 sm:p-3.5 font-semibold text-charcoal border-r border-[#C48B93] bg-[#F8E7E9]">
                    Location
                  </div>
                  <div className="col-span-8 sm:col-span-9 p-3 sm:p-4">
                    <div className="flex flex-wrap gap-6">
                      {schedule.locations.map((loc, idx) => (
                        <div key={idx} className="flex flex-col items-start space-y-2">
                          {/* {loc.mapUrl && (
                            <a
                              href={loc.mapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block p-1.5 bg-white border border-[#D8B4B8] rounded-sm shadow-2xs hover:border-[#5A1A22] transition-colors"
                              title={`Open ${loc.venue} in Google Maps`}
                            >
                              <img
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(
                                  loc.mapUrl
                                )}`}
                                alt={`QR Code for ${loc.venue}`}
                                width={112}
                                height={112}
                                className="w-24 h-24 sm:w-28 sm:h-28 object-contain"
                              />
                            </a>
                          )} */}
                          <div className="space-y-0.5">
                            <span className="font-semibold text-charcoal block">
                              {idx + 1}. {loc.label} - {loc.venue}
                            </span>
                            {loc.mapUrl && (
                              <a
                                href={loc.mapUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-[#5A1A22] hover:underline font-medium"
                              >
                                <MapPin className="w-3 h-3" />
                                <span>Open Google Maps</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* OUR TEAM Maroon Divider */}
              <div className="bg-[#5A1A22] text-ivory text-center py-2.5 px-4 font-semibold tracking-widest uppercase">
                OUR TEAM
              </div>

              {/* Assigned Team Rows */}
              <div className="divide-y divide-[#C48B93]">
                {schedule.assignedTeam.map((member, idx) => {
                  const isSelf = memberIds.has(member.crewId);
                  const isCoordinator = member.roleLabel.toLowerCase().includes("coordinator");
                  return (
                    <div
                      key={idx}
                      className={`grid grid-cols-12 ${isSelf ? "bg-[#F4DDE0]" : ""}`}
                    >
                      <div className="col-span-4 sm:col-span-3 p-3 sm:p-3.5 font-semibold text-charcoal border-r border-[#C48B93] bg-[#F8E7E9]">
                        {member.roleLabel}
                      </div>
                      <div className="col-span-8 sm:col-span-9 p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs text-[#5A1A22] font-semibold mr-1.5">
                            {member.crewId}
                          </span>
                          <span className="font-medium text-charcoal">
                            – {member.name}
                          </span>
                          {member.note && (
                            <span className="text-warmgray italic ml-1.5">
                              ({member.note})
                            </span>
                          )}
                          {isSelf && (
                            <span className="ml-2 inline-block px-1.5 py-0.5 bg-[#5A1A22] text-ivory text-[9px] uppercase tracking-wider rounded-sm">
                              You
                            </span>
                          )}
                        </div>

                        {isCoordinator && member.phone && (
                          <a
                            href={`tel:${member.phone.replace(/\s+/g, "")}`}
                            className="inline-flex items-center gap-1 text-xs font-mono text-[#5A1A22] hover:underline"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{member.phone}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Schedule Confirmation Modal (Terms & Conditions + Date & Assemble Time + Team/Individual -> WhatsApp) */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-[130] bg-charcoal/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-lg bg-[#FDF8F8] border-2 border-[#5A1A22] shadow-2xl rounded-sm overflow-hidden flex flex-col max-h-[92vh]">
            {/* Header */}
            <div className="bg-[#5A1A22] text-ivory px-6 py-4 flex items-center justify-between flex-shrink-0">
              <div>
                <span className="text-[10px] uppercase tracking-[0.25em] text-ivory/75 block">
                  Schedule Confirmation
                </span>
                <h3 className="font-serif text-xl font-light">
                  Terms &amp; Event Confirmation
                </h3>
              </div>
              {isConfirmed && (
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="p-1 text-ivory/80 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
              {/* Event Date & Assemble Time Summary */}
              <div className="p-3.5 bg-white border border-[#D8B4B8] rounded-sm space-y-1.5 text-xs sm:text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-warmgray flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#5A1A22]" />
                    Event Date:
                  </span>
                  <span className="font-semibold text-charcoal">{schedule.date}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-warmgray flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#5A1A22]" />
                    Assemble Time:
                  </span>
                  <span className="font-semibold text-[#5A1A22]">
                    {schedule.assembleTime}
                  </span>
                </div>
              </div>

              {/* Team / Individual Selection */}
              <div className="space-y-1.5">
                <label className="block text-[11px] uppercase tracking-[0.18em] font-semibold text-[#5A1A22]">
                  Confirming With Crew As:
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedMode("individual")}
                    className={`flex items-center justify-center gap-2 py-2.5 px-4 border text-xs uppercase tracking-wider font-medium rounded-sm transition-all ${selectedMode === "individual"
                      ? "bg-[#5A1A22] text-ivory border-[#5A1A22] shadow-sm"
                      : "bg-white text-charcoal border-[#D8B4B8] hover:border-[#5A1A22]"
                      }`}
                  >
                    <User className="w-4 h-4" />
                    <span>Individual</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMode("team")}
                    className={`flex items-center justify-center gap-2 py-2.5 px-4 border text-xs uppercase tracking-wider font-medium rounded-sm transition-all ${selectedMode === "team"
                      ? "bg-[#5A1A22] text-ivory border-[#5A1A22] shadow-sm"
                      : "bg-white text-charcoal border-[#D8B4B8] hover:border-[#5A1A22]"
                      }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>Team</span>
                  </button>
                </div>
              </div>

              {/* Scrollable Subcontractor Terms & Conditions */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[#5A1A22]">
                    Subcontractor Terms &amp; Conditions
                  </span>
                  <span
                    className={`text-[10px] font-medium ${hasScrolledTerms ? "text-green-700" : "text-amber-700"
                      }`}
                  >
                    {hasScrolledTerms ? "✓ Fully Reviewed" : "Read fully the Terms & Conditions to enable"}
                  </span>
                </div>

                <div
                  ref={termsRef}
                  onScroll={handleTermsScroll}
                  className="h-44 overflow-y-auto p-3.5 bg-white border border-[#D8B4B8] rounded-sm text-xs text-charcoal/85 space-y-2.5 leading-relaxed"
                >
                  <p className="font-semibold text-[#5A1A22]">
                    Cinigama Studio — Subcontractor Engagement Terms
                  </p>
                  <p>
                    1. <strong>Independent Subcontractor Status:</strong> You are engaged strictly as an independent subcontractor for this specific event ({schedule.scheduleCode}) on behalf of Cinigama Studio and not as a permanent employee.
                  </p>
                  <p>
                    2. <strong>Punctuality &amp; Assemble Time:</strong> You must report at the designated venue by the exact Assemble Time ({schedule.assembleTime}) on {schedule.date}, dressed in neat, professional attire suitable for a luxury wedding/event.
                  </p>
                  <p>
                    3. <strong>Equipment &amp; Backup Responsibility:</strong> You are responsible for bringing well-maintained, charged cameras/gear, sufficient memory cards, and backup batteries required for your assigned role.
                  </p>
                  <p>
                    4. <strong>Data Safety &amp; Raw File Handover:</strong> All raw photographs, video footage, and audio captured during this assignment are the exclusive property of Cinigama Studio. All cards/files must be backed up and handed over promptly as instructed by the Team Coordinator without retaining unauthorized copies.
                  </p>
                  <p>
                    5. <strong>Confidentiality &amp; Social Media Embargo:</strong> You shall not publish, share, watermark, or post any behind-the-scenes clips, client photos, or event details on personal social media without prior written approval from Cinigama Studio.
                  </p>
                  <p>
                    6. <strong>Contact Privacy &amp; Team Representation:</strong> Nobody should share their personal phone number or any other studio&apos;s number. Everyone must maintain themselves strictly as a member of Cinigama Studio&apos;s team. In case anyone asks for a contact number, you must only share the official Cinigama Studio number or the assigned Team Coordinator&apos;s number. Directly soliciting clients or distributing personal business cards is strictly prohibited.
                  </p>
                  <p>
                    7. <strong>Cancellation &amp; 10-Day Prior Notice:</strong> If you wish to cancel or withdraw from the event, you must inform Cinigama Studio at least 10 days prior to the event date. If you fail to inform 10 days in advance, you must take full responsibility for any issues or legal issues that occur because of your absence. You can only leave after getting proper permission from a Cinigama Studio Admin with written approval, email, or SMS.
                  </p>
                  <p>
                    8. <strong>Coordinator Instructions:</strong> Follow the on-site schedule, shot list, and directions from the assigned Team Coordinator. Any delays or emergencies must be communicated immediately.
                  </p>
                </div>
              </div>

              {/* Subcontractor Agreement Checkbox */}
              <label
                className={`flex items-start space-x-2.5 p-3 border rounded-sm text-xs transition-colors ${hasScrolledTerms
                  ? "bg-white border-[#C48B93] cursor-pointer"
                  : "bg-gray-100 border-gray-200 opacity-60 cursor-not-allowed"
                  }`}
              >
                <input
                  type="checkbox"
                  disabled={!hasScrolledTerms}
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#5A1A22] cursor-pointer disabled:cursor-not-allowed"
                />
                <span className="text-charcoal font-medium leading-snug">
                  You agreed to be as a subcontractor for this event for Cinigama Studio under all the above terms and conditions.
                </span>
              </label>

              <p className="text-[11px] text-warmgray font-light leading-relaxed">
                Confirming will send a WhatsApp confirmation message to{" "}
                <span className="font-mono font-semibold text-charcoal">
                  +91 79045 18754
                </span>{" "}
                and unlock the full schedule.
              </p>

              {/* Confirm Button */}
              <button
                type="button"
                disabled={!hasScrolledTerms || !agreedToTerms || isPending}
                onClick={handleConfirmAndSendWhatsApp}
                className="w-full inline-flex items-center justify-center space-x-2 py-3.5 bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs uppercase tracking-[0.18em] font-semibold rounded-sm shadow-md transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <MessageCircle className="w-4 h-4" />
                <span>
                  {isPending
                    ? "Confirming..."
                    : "Confirm & Send WhatsApp"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Edit Schedule Modal */}
      {isAdmin && (
        <ScheduleFormModal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          allCrew={allCrew}
          initialSchedule={schedule}
          onSaved={() => router.refresh()}
        />
      )}
    </div>
  );
}
