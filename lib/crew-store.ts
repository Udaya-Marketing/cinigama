import fs from "fs/promises";
import path from "path";
import { CrewConfirmation, CrewMember, CrewSchedule } from "@/types/crew";

const CREW_FILE = path.join(process.cwd(), "data", "crew.json");
const SCHEDULES_FILE = path.join(process.cwd(), "data", "schedules.json");

export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) {
    return digits.slice(-10);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits.slice(-10);
}

export async function getAllCrew(): Promise<CrewMember[]> {
  const raw = await fs.readFile(CREW_FILE, "utf-8");
  return JSON.parse(raw) as CrewMember[];
}

export async function findCrewByPhone(rawPhone: string): Promise<CrewMember[]> {
  const normalized = normalizePhone(rawPhone);
  if (normalized.length !== 10) return [];
  const all = await getAllCrew();
  return all.filter((member) => normalizePhone(member.phone) === normalized);
}

export async function getCrewById(crewId: string): Promise<CrewMember | null> {
  const all = await getAllCrew();
  return all.find((member) => member.id === crewId) || null;
}

export async function getAllSchedules(): Promise<CrewSchedule[]> {
  try {
    const raw = await fs.readFile(SCHEDULES_FILE, "utf-8");
    const parsed = JSON.parse(raw) as CrewSchedule[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function getScheduleByEventId(eventId: string): Promise<CrewSchedule | null> {
  const schedules = await getAllSchedules();
  return (
    schedules.find(
      (s) =>
        s.eventId.toLowerCase() === eventId.trim().toLowerCase() ||
        s.scheduleCode.toLowerCase() === eventId.trim().toLowerCase()
    ) || null
  );
}

export async function getSchedulesForCrew(crewMembers: CrewMember[]): Promise<CrewSchedule[]> {
  const schedules = await getAllSchedules();
  const isAdmin = crewMembers.some((m) => m.role === "admin");
  if (isAdmin) {
    return schedules;
  }

  const crewIds = new Set(crewMembers.map((m) => m.id));
  const crewPhones = new Set(crewMembers.map((m) => normalizePhone(m.phone)));

  return schedules.filter((schedule) =>
    schedule.assignedTeam.some(
      (member) =>
        crewIds.has(member.crewId) ||
        (member.phone ? crewPhones.has(normalizePhone(member.phone)) : false)
    )
  );
}

export async function saveSchedule(schedule: CrewSchedule): Promise<CrewSchedule> {
  const schedules = await getAllSchedules();
  const now = new Date().toISOString();
  const existingIndex = schedules.findIndex(
    (s) => s.eventId.toLowerCase() === schedule.eventId.trim().toLowerCase()
  );

  let saved: CrewSchedule;
  if (existingIndex >= 0) {
    saved = {
      ...schedules[existingIndex],
      ...schedule,
      confirmations: schedules[existingIndex].confirmations || [],
      updatedAt: now,
    };
    schedules[existingIndex] = saved;
  } else {
    saved = {
      ...schedule,
      confirmations: schedule.confirmations || [],
      createdAt: now,
      updatedAt: now,
    };
    schedules.unshift(saved);
  }

  await fs.writeFile(SCHEDULES_FILE, JSON.stringify(schedules, null, 2), "utf-8");
  return saved;
}

export async function recordScheduleConfirmation(
  eventId: string,
  confirmation: CrewConfirmation
): Promise<CrewSchedule | null> {
  const schedules = await getAllSchedules();
  const idx = schedules.findIndex(
    (s) => s.eventId.toLowerCase() === eventId.trim().toLowerCase()
  );
  if (idx === -1) return null;

  const existing = schedules[idx].confirmations || [];
  const filtered = existing.filter((c) => c.crewId !== confirmation.crewId);
  filtered.push(confirmation);

  schedules[idx] = {
    ...schedules[idx],
    confirmations: filtered,
    updatedAt: new Date().toISOString(),
  };

  await fs.writeFile(SCHEDULES_FILE, JSON.stringify(schedules, null, 2), "utf-8");
  return schedules[idx];
}

