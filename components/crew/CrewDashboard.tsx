"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Plus,
  Edit3,
  LogOut,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Shield,
  Camera,
} from "lucide-react";
import { CrewMember, CrewSchedule } from "@/types/crew";
import { logoutAction } from "@/app/crew/actions";
import ScheduleFormModal from "./ScheduleFormModal";

interface CrewDashboardProps {
  currentCrew: CrewMember;
  matchingMembers: CrewMember[];
  isAdmin: boolean;
  schedules: CrewSchedule[];
  allCrew: CrewMember[];
}

export default function CrewDashboard({
  currentCrew,
  matchingMembers,
  isAdmin,
  schedules,
  allCrew,
}: CrewDashboardProps) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<CrewSchedule | null>(null);

  const memberIds = new Set(matchingMembers.map((m) => m.id));

  const openCreateModal = () => {
    setEditingSchedule(null);
    setIsModalOpen(true);
  };

  const openEditModal = (e: React.MouseEvent, schedule: CrewSchedule) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingSchedule(schedule);
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-ivory pt-28 sm:pt-36 pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 space-y-8">
        {/* Top Crew Profile & Action Bar */}
        <div className="bg-[#5A1A22] text-ivory p-6 sm:p-8 rounded-sm shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[10px] font-mono uppercase tracking-widest">
                {isAdmin ? (
                  <>
                    <Shield className="w-3 h-3 text-amber-300" />
                    <span>Admin Access</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-3 h-3 text-ivory" />
                    <span>Crew View</span>
                  </>
                )}
              </span>
              <span className="font-mono text-xs text-ivory/80">
                {matchingMembers.map((m) => m.id).join(" / ")}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-light tracking-wide">
              Welcome, {currentCrew.name}
            </h1>
            <p className="text-ivory/75 text-xs sm:text-sm font-light">
              {currentCrew.category} • {currentCrew.displayPhone}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center space-x-2 px-5 py-2.5 bg-ivory text-[#5A1A22] hover:bg-[#F7ECEE] text-xs uppercase tracking-[0.18em] font-semibold rounded-sm transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Create Schedule</span>
              </button>
            )}

            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex items-center space-x-2 px-4 py-2.5 border border-white/30 text-ivory hover:bg-white/10 text-xs uppercase tracking-[0.18em] rounded-sm transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </form>
          </div>
        </div>

        {/* Assigned Events Heading */}
        <div className="flex items-center justify-between border-b border-[#D8B4B8] pb-4">
          <div>
            <span className="text-[10px] uppercase tracking-[0.25em] text-[#5A1A22] font-semibold block">
              {isAdmin ? "All Studio Schedules" : "Your Upcoming Assignments"}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-charcoal font-light">
              Assigned Events ({schedules.length})
            </h2>
          </div>
        </div>

        {/* Event List */}
        {schedules.length === 0 ? (
          <div className="bg-[#FDF8F8] border border-[#D8B4B8] p-12 text-center rounded-sm space-y-3">
            <Calendar className="w-10 h-10 text-[#5A1A22]/50 mx-auto" />
            <h3 className="font-serif text-2xl text-charcoal font-light">
              No Events Assigned Yet
            </h3>
            <p className="text-warmgray text-sm font-light max-w-md mx-auto">
              You currently have no upcoming event schedules assigned to your ID. Please check with the team coordinator if you expect an assignment.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {schedules.map((schedule) => {
              const isConfirmed = schedule.confirmations?.some((c) =>
                memberIds.has(c.crewId)
              );
              const primaryLocation = schedule.locations?.[0];

              return (
                <Link
                  key={schedule.eventId}
                  href={`/crew/${encodeURIComponent(schedule.eventId)}`}
                  className="group block bg-[#FDF8F8] border border-[#C48B93] hover:border-[#5A1A22] rounded-sm overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300"
                >
                  {/* Card Top Maroon Bar */}
                  <div className="bg-[#5A1A22] text-ivory px-5 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold tracking-wider">
                        {schedule.scheduleCode}
                      </span>
                      <span className="text-white/40">•</span>
                      <span className="font-mono text-[11px] text-ivory/80">
                        ID: {schedule.eventId}
                      </span>
                    </div>

                    {isConfirmed ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/20 border border-green-300/40 text-green-100 text-[10px] uppercase tracking-wider font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Confirmed</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-300/50 text-amber-100 text-[10px] uppercase tracking-wider font-medium">
                        <AlertCircle className="w-3 h-3" />
                        <span>Confirm Required</span>
                      </span>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-5 sm:p-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[10px] uppercase tracking-[0.22em] text-[#8C4A52] font-semibold block mb-1">
                          {schedule.eventType}
                        </span>
                        <h3 className="font-serif text-2xl text-charcoal font-normal group-hover:text-[#5A1A22] transition-colors">
                          {schedule.couplesName}
                        </h3>
                      </div>

                      {/* {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => openEditModal(e, schedule)}
                          className="p-2 bg-white border border-[#D8B4B8] text-[#5A1A22] hover:bg-[#5A1A22] hover:text-ivory rounded-sm transition-colors"
                          title="Edit Schedule"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )} */}
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs text-charcoal/80 pt-1">
                      <div className="flex items-center gap-2 bg-white px-3 py-2 border border-[#EBD5D8] rounded-sm">
                        <Calendar className="w-3.5 h-3.5 text-[#5A1A22] flex-shrink-0" />
                        <span className="font-medium">{schedule.date}</span>
                      </div>
                      <div className="flex items-center gap-2 bg-white px-3 py-2 border border-[#EBD5D8] rounded-sm">
                        <Clock className="w-3.5 h-3.5 text-[#5A1A22] flex-shrink-0" />
                        <span>Assemble: {schedule.assembleTime}</span>
                      </div>
                    </div>

                    {/* {isConfirmed || isAdmin ? (
                      primaryLocation && (
                        <div className="flex items-center gap-2 text-xs text-warmgray">
                          <MapPin className="w-3.5 h-3.5 text-[#5A1A22] flex-shrink-0" />
                          <span className="truncate">{primaryLocation.venue}</span>
                        </div>
                      )
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-warmgray italic">
                        <MapPin className="w-3.5 h-3.5 text-[#5A1A22]/60 flex-shrink-0" />
                        <span>Venue hidden until schedule is confirmed</span>
                      </div>
                    )} */}

                    <div className="pt-3 border-t border-[#EBD5D8] flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-warmgray">
                        <Users className="w-3.5 h-3.5 text-[#5A1A22]" />
                        <span>{schedule.assignedTeam.length} Team Members</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#5A1A22] font-semibold uppercase tracking-wider text-[11px] group-hover:translate-x-1 transition-transform">
                        <span>Open Schedule</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Admin Create / Edit Schedule Modal */}
      {isAdmin && (
        <ScheduleFormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          allCrew={allCrew}
          initialSchedule={editingSchedule}
          onSaved={() => router.refresh()}
        />
      )}
    </div>
  );
}

