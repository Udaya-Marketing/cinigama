"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  findCrewByPhone,
  normalizePhone,
  recordScheduleConfirmation,
  saveSchedule,
} from "@/lib/crew-store";
import { CREW_SESSION_COOKIE, getCrewSession } from "@/lib/crew-session";
import { CrewSchedule } from "@/types/crew";

export interface LoginActionState {
  error?: string;
}

export async function loginWithPhoneAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const rawPhone = String(formData.get("phone") || "").trim();
  const redirectTo = String(formData.get("redirectTo") || "/crew").trim();

  if (!rawPhone) {
    return { error: "Please enter your registered mobile number." };
  }

  const normalized = normalizePhone(rawPhone);
  if (normalized.length !== 10) {
    return { error: "Please enter a valid 10-digit mobile number." };
  }

  const matches = await findCrewByPhone(normalized);
  if (matches.length === 0) {
    return {
      error: "This mobile number is not registered in the Cinigama crew directory.",
    };
  }

  // Prefer admin profile if multiple share the same number, otherwise first match
  const primary = matches.find((m) => m.role === "admin") || matches[0];

  cookies().set(
    CREW_SESSION_COOKIE,
    JSON.stringify({ crewId: primary.id, phone: primary.phone }),
    {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    }
  );

  const safeRedirect = redirectTo.startsWith("/crew") ? redirectTo : "/crew";
  revalidatePath("/crew");
  redirect(safeRedirect);
}

export async function logoutAction() {
  cookies().delete(CREW_SESSION_COOKIE);
  revalidatePath("/crew");
  redirect("/crew");
}

export async function confirmScheduleAction(
  eventId: string,
  mode: "individual" | "team"
): Promise<{ success: boolean; error?: string }> {
  const session = await getCrewSession();
  if (!session) {
    return { success: false, error: "Not authenticated" };
  }

  const updated = await recordScheduleConfirmation(eventId, {
    crewId: session.primaryCrew.id,
    crewName: session.primaryCrew.name,
    mode,
    confirmedAt: new Date().toISOString(),
  });

  if (!updated) {
    return { success: false, error: "Event schedule not found" };
  }

  revalidatePath("/crew");
  revalidatePath(`/crew/${eventId}`);
  return { success: true };
}

export async function upsertScheduleAction(
  payload: Omit<CrewSchedule, "confirmations" | "createdAt" | "updatedAt">
): Promise<{ success: boolean; error?: string; schedule?: CrewSchedule }> {
  const session = await getCrewSession();
  if (!session || !session.isAdmin) {
    return { success: false, error: "Only Admins can create or edit schedules." };
  }

  if (!payload.eventId?.trim() || !payload.couplesName?.trim() || !payload.date?.trim()) {
    return {
      success: false,
      error: "Event ID, Couple Name, and Event Date are required.",
    };
  }

  const saved = await saveSchedule({
    ...payload,
    eventId: payload.eventId.trim(),
    scheduleCode: payload.scheduleCode.trim() || `CG${payload.eventId.trim()}`,
    couplesName: payload.couplesName.trim(),
    date: payload.date.trim(),
    eventType: payload.eventType.trim() || "Wedding",
    eventTime: payload.eventTime.trim(),
    assembleTime: payload.assembleTime.trim(),
    locations: payload.locations.filter((l) => l.venue.trim() || l.mapUrl.trim()),
    assignedTeam: payload.assignedTeam.filter((t) => t.name.trim()),
    confirmations: [],
  });

  revalidatePath("/crew");
  revalidatePath(`/crew/${saved.eventId}`);
  return { success: true, schedule: saved };
}

