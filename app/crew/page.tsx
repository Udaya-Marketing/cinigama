import type { Metadata } from "next";
import { getCrewSession } from "@/lib/crew-session";
import { getAllCrew, getSchedulesForCrew } from "@/lib/crew-store";
import CrewLogin from "@/components/crew/CrewLogin";
import CrewDashboard from "@/components/crew/CrewDashboard";
import Footer from "@/components/Footer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Crew Schedule Portal | Cinigama Studios",
  description: "Cinigama crew schedule management and event assignment portal.",
};

export default async function CrewPage() {
  const session = await getCrewSession();

  if (!session) {
    return (
      <>
        <CrewLogin redirectTo="/crew" />
        <Footer />
      </>
    );
  }

  const [schedules, allCrew] = await Promise.all([
    getSchedulesForCrew(session.matchingMembers),
    session.isAdmin ? getAllCrew() : Promise.resolve([]),
  ]);

  return (
    <>
      <CrewDashboard
        currentCrew={session.primaryCrew}
        matchingMembers={session.matchingMembers}
        isAdmin={session.isAdmin}
        schedules={schedules}
        allCrew={allCrew}
      />
      <Footer />
    </>
  );
}

