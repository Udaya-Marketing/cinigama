import { cookies } from "next/headers";
import { findCrewByPhone, getCrewById } from "@/lib/crew-store";
import { CrewMember } from "@/types/crew";

export const CREW_SESSION_COOKIE = "cinigama_crew_session";

export interface CrewSession {
  primaryCrew: CrewMember;
  matchingMembers: CrewMember[];
  isAdmin: boolean;
}

export async function getCrewSession(): Promise<CrewSession | null> {
  const cookieStore = cookies();
  const raw = cookieStore.get(CREW_SESSION_COOKIE)?.value;
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as { crewId?: string; phone?: string };
    if (!parsed.crewId || !parsed.phone) return null;

    const primary = await getCrewById(parsed.crewId);
    if (!primary) return null;

    const matching = await findCrewByPhone(parsed.phone);
    const members = matching.length > 0 ? matching : [primary];

    return {
      primaryCrew: primary,
      matchingMembers: members,
      isAdmin: members.some((m) => m.role === "admin"),
    };
  } catch {
    return null;
  }
}

