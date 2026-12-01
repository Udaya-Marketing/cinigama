import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CalendarX2 } from "lucide-react";
import { getCrewSession } from "@/lib/crew-session";
import { getAllCrew, getScheduleByEventId } from "@/lib/crew-store";
import CrewLogin from "@/components/crew/CrewLogin";
import CrewEventDetail from "@/components/crew/CrewEventDetail";
import Footer from "@/components/Footer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Event Schedule Details | Cinigama Crew",
  description: "View assigned event schedule, assemble time, venue map, and team details.",
};

interface CrewEventPageProps {
  params: {
    eventId: string;
  };
}

export default async function CrewEventPage({ params }: CrewEventPageProps) {
  const eventId = decodeURIComponent(params.eventId || "");
  const session = await getCrewSession();

  if (!session) {
    return (
      <>
        <CrewLogin redirectTo={`/crew/${encodeURIComponent(eventId)}`} />
        <Footer />
      </>
    );
  }

  const [schedule, allCrew] = await Promise.all([
    getScheduleByEventId(eventId),
    session.isAdmin ? getAllCrew() : Promise.resolve([]),
  ]);

  if (!schedule) {
    return (
      <>
        <div className="min-h-[80vh] bg-ivory pt-36 pb-24 px-4 flex items-center justify-center">
          <div className="max-w-md w-full bg-[#FDF8F8] border border-[#D8B4B8] p-8 text-center rounded-sm space-y-5 shadow-md">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#5A1A22]/10 text-[#5A1A22] flex items-center justify-center">
              <CalendarX2 className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h1 className="font-serif text-3xl text-charcoal font-light">
                Schedule Not Found
              </h1>
              <p className="text-xs sm:text-sm text-warmgray font-light">
                No event schedule was found for ID <span className="font-mono text-charcoal">{eventId}</span>.
              </p>
            </div>
            <Link
              href="/crew"
              className="inline-flex items-center space-x-2 px-5 py-2.5 bg-[#5A1A22] text-ivory text-xs uppercase tracking-widest font-medium hover:bg-[#431118] transition-colors rounded-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Crew Portal</span>
            </Link>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  const sanitizedSchedule = session.isAdmin
    ? schedule
    : {
        ...schedule,
        assignedTeam: schedule.assignedTeam.map((member) => {
          const isCoordinator = member.roleLabel.toLowerCase().includes("coordinator");
          if (isCoordinator) return member;
          const { phone: _phone, ...rest } = member;
          return rest;
        }),
      };

  return (
    <>
      <CrewEventDetail
        schedule={sanitizedSchedule}
        currentCrew={session.primaryCrew}
        matchingMembers={session.matchingMembers}
        isAdmin={session.isAdmin}
        allCrew={allCrew}
      />
      <Footer />
    </>
  );
}

