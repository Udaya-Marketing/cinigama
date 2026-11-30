import {
  CrewConfirmationPayload,
  CrewEvent,
  CrewMember,
  CrewProfile,
} from "@/types/crew";
import { fetchEventWithDetails } from "@/lib/api/events";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "https://api.cinigama.in";

const CREW_SESSION_KEY = "cinigama_crew_session";
const CREW_CONFIRMATIONS_PREFIX = "cinigama_crew_confirmations_";
const CREW_CUSTOM_EVENTS_KEY = "cinigama_crew_custom_events";

function normalizeMobile(mobile: string): string {
  return mobile.replace(/\D/g, "").slice(-10);
}

const KNOWN_CREW_PROFILES: Record<string, CrewProfile> = {
  "9677758128": {
    mobile: "+91 96777 58128",
    name: "Kavin",
    primary_role: "Event Manager",
  },
  "9944758128": {
    mobile: "+91 99447 58128",
    name: "CP Camera Man",
    primary_role: "Candid Photography Camera Man",
  },
};

const EVENT_52635_CREW: CrewMember[] = [
  {
    id: "crew-52635-kavin",
    name: "Kavin",
    mobile: "+91 96777 58128",
    role: "Event Manager",
    isLead: true,
  },
  {
    id: "crew-52635-cp",
    name: "CP Camera Man",
    mobile: "+91 99447 58128",
    role: "Candid Photography Camera Man",
  },
];

function getStoredConfirmations(
  mobile: string
): Record<string, { confirmed_at: string; crew_note?: string }> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(
      `${CREW_CONFIRMATIONS_PREFIX}${normalizeMobile(mobile)}`
    );
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStoredConfirmation(
  mobile: string,
  eventId: string,
  confirmedAt: string,
  crewNote?: string
): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getStoredConfirmations(mobile);
    existing[eventId] = { confirmed_at: confirmedAt, crew_note: crewNote };
    localStorage.setItem(
      `${CREW_CONFIRMATIONS_PREFIX}${normalizeMobile(mobile)}`,
      JSON.stringify(existing)
    );
  } catch {
    // ignore storage quota errors
  }
}

export function getSavedCrewSession(): CrewProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CREW_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearCrewSession(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(CREW_SESSION_KEY);
  } catch {
    // ignore
  }
}

interface CrewEventSeed {
  id: string;
  defaultName: string;
  defaultDate: string;
  assembleTime: string;
  assembleLocation: string;
  defaultVenue: string;
  defaultCity: string;
  defaultNotes: string;
}

async function buildCrewEventFromSeed(
  seed: CrewEventSeed,
  cleanMobile: string
): Promise<CrewEvent> {
  const stored = getStoredConfirmations(cleanMobile);
  const saved = stored[seed.id];

  const isEventManager = cleanMobile === "9677758128";
  const myRole = isEventManager
    ? "Event Manager"
    : "Candid Photography Camera Man";

  // Hydrate real event details from https://api.cinigama.in/api/v1/events/{id}/details if available
  let eventName = seed.defaultName;
  let eventDate = seed.defaultDate;
  let callSheetNotes = seed.defaultNotes;
  let venue = seed.defaultVenue;
  const city = seed.defaultCity;

  try {
    const details = await fetchEventWithDetails(seed.id, 1, 1);
    if (details?.event) {
      eventName = details.event.name || eventName;
      eventDate = details.event.event_date || details.event.date || eventDate;
      if (details.event.description) {
        callSheetNotes = details.event.description;
      }
      if (details.event.location) {
        venue = details.event.location;
      }
    }
  } catch {
    // Keep defaults if offline or event not on backend
  }

  return {
    id: seed.id,
    name: eventName,
    event_date: eventDate,
    assemble_time: seed.assembleTime,
    assemble_location: seed.assembleLocation,
    venue,
    city,
    assignment_type: "team",
    my_role: myRole,
    crew_members: EVENT_52635_CREW,
    call_sheet_notes: callSheetNotes,
    dress_code: "All-Black Smart Casual / Ethnic Formal (No logos)",
    equipment_checklist: isEventManager
      ? [
          "Event Call Sheet & Timeline Schedule",
          "Crew Attendance & Coordination Sheet",
          "Walkie-Talkie / Fully Charged Phone & Power Bank",
          "Cinigama Event Manager ID Badge",
        ]
      : [
          "Dual Full-Frame Camera Bodies + 35mm / 85mm Primes",
          "Charged Batteries (Min 4) & Dual SD/CFexpress Cards",
          "On-Camera Flash & Wireless Trigger",
          "Cinigama Crew ID Badge",
        ],
    coordinator_name: "Kavin (Event Manager)",
    coordinator_phone: "+91 96777 58128",
    confirmed: Boolean(saved),
    confirmed_at: saved?.confirmed_at,
    crew_note: saved?.crew_note,
  };
}

function getStoredCustomSeeds(): CrewEventSeed[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CREW_CUSTOM_EVENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function createCrewEventWithSameCrew(
  mobile: string,
  input: {
    name: string;
    event_date: string;
    assemble_time: string;
    assemble_location: string;
    venue: string;
    city: string;
    notes?: string;
  }
): Promise<CrewEvent> {
  const clean = normalizeMobile(mobile);
  const newSeed: CrewEventSeed = {
    id: `${Math.floor(52638 + Math.random() * 1000)}`,
    defaultName: input.name.trim(),
    defaultDate: input.event_date,
    assembleTime: input.assemble_time.trim(),
    assembleLocation: input.assemble_location.trim(),
    defaultVenue: input.venue.trim(),
    defaultCity: input.city.trim(),
    defaultNotes:
      input.notes?.trim() ||
      "Coordinate with Event Manager (Kavin) at the assemble point.",
  };

  if (typeof window !== "undefined") {
    try {
      const existing = getStoredCustomSeeds();
      localStorage.setItem(
        CREW_CUSTOM_EVENTS_KEY,
        JSON.stringify([newSeed, ...existing])
      );
    } catch {
      // ignore storage quota errors
    }
  }

  return buildCrewEventFromSeed(newSeed, clean);
}

async function buildAssignedEvents(mobile: string): Promise<CrewEvent[]> {
  const clean = normalizeMobile(mobile);
  const stored = getStoredConfirmations(clean);

  // If logging in as Kavin (9677758128) or CP Camera Man (9944758128), return all assigned events with the same crew
  if (clean === "9677758128" || clean === "9944758128") {
    const defaultSeeds: CrewEventSeed[] = [
      {
        id: "52635",
        defaultName: "Event #52635",
        defaultDate: new Date().toISOString(),
        assembleTime: "07:00 AM IST",
        assembleLocation: "Main Venue Entrance — Report to Event Manager (Kavin)",
        defaultVenue: "Main Event Venue",
        defaultCity: "India",
        defaultNotes:
          "Coordinate with the Event Manager at the main venue entrance at assemble time.",
      },
      {
        id: "52636",
        defaultName: "Grand Wedding Reception & Gala (#52636)",
        defaultDate: "2026-12-06T18:00:00Z",
        assembleTime: "04:30 PM IST",
        assembleLocation: "Grand Ballroom Lobby — Report to Event Manager (Kavin)",
        defaultVenue: "Sri Lakshmi Mahal",
        defaultCity: "Tamil Nadu, India",
        defaultNotes:
          "Evening reception & couple entry coverage. Assemble at 04:30 PM for stage lighting check and candid pre-event portraits.",
      },
      {
        id: "52637",
        defaultName: "Muhurtham & Temple Ceremony (#52637)",
        defaultDate: "2026-12-08T07:30:00Z",
        assembleTime: "06:00 AM IST",
        assembleLocation: "Temple Main Gopuram — Report to Event Manager (Kavin)",
        defaultVenue: "Vallipuram Sivan Temple",
        defaultCity: "Tamil Nadu, India",
        defaultNotes:
          "Morning Muhurtham coverage. Report by 06:00 AM for priest coordination, lighting check, and bridal arrival frames.",
      },
    ];

    const customSeeds = getStoredCustomSeeds();
    const allSeeds = [...customSeeds, ...defaultSeeds];
    return Promise.all(allSeeds.map((seed) => buildCrewEventFromSeed(seed, clean)));
  }

  const baseEvents: Omit<CrewEvent, "confirmed" | "confirmed_at" | "crew_note">[] = [
    {
      id: "evt-gokulnath-kavya-2026",
      name: "Gokulnath & Kavya Wedding",
      client_names: "Gokulnath & Kavya",
      event_date: "2026-12-04T09:00:00Z",
      assemble_time: "06:00 AM IST",
      assemble_location: "Main Gopuram Entrance, Vallipuram Sivan Temple",
      venue: "Vallipuram Sivan Temple & Sri Lakshmi Mahal",
      city: "Bommaikuttaimedu, Tamil Nadu",
      assignment_type: "team",
      my_role: "Lead Candid Photographer",
      crew_members: [
        {
          id: "cm-1",
          name: "You (Crew Lead)",
          mobile: `+91 ${clean}`,
          role: "Lead Candid Photographer",
          isLead: true,
        },
        {
          id: "cm-2",
          name: "Arjun Menon",
          mobile: "+91 98401 22310",
          role: "Senior Cinematographer",
        },
        {
          id: "cm-3",
          name: "Karthik Raja",
          mobile: "+91 98402 55891",
          role: "Traditional Photographer",
        },
        {
          id: "cm-4",
          name: "Vikram Nair",
          mobile: "+91 98403 77104",
          role: "Drone & Gimbal Operator",
        },
      ],
      call_sheet_notes:
        "Muhurtham begins at 07:30 AM. Please arrive by 06:00 AM for temple lighting setup, priest coordination, and bridal getting-ready portraits.",
      dress_code: "All-Black Smart Casual / Ethnic Formal (No logos)",
      equipment_checklist: [
        "Dual Full-Frame Bodies + 35mm / 85mm Primes",
        "Charged Batteries (Min 4) & Dual SD/CFexpress Cards",
        "On-Camera Flash & Wireless Trigger",
        "Cinigama Crew ID Badge",
      ],
      coordinator_name: "Praveen Kumar",
      coordinator_phone: "+91 99400 11223",
    },
    {
      id: "evt-diya-rohit-prewedding-2026",
      name: "Diya & Rohit Pre-Wedding Editorial",
      client_names: "Diya & Rohit",
      event_date: "2026-12-18T06:30:00Z",
      assemble_time: "05:45 AM IST",
      assemble_location: "North Gate Parking, Mahabalipuram Shore Temple",
      venue: "Mahabalipuram Heritage Coastline",
      city: "Chennai, Tamil Nadu",
      assignment_type: "individual",
      my_role: "Solo Editorial Photographer",
      crew_members: [
        {
          id: "cm-8",
          name: "You",
          mobile: `+91 ${clean}`,
          role: "Solo Editorial Photographer",
          isLead: true,
        },
      ],
      call_sheet_notes:
        "Individual sunrise editorial shoot. Meet the couple and stylist at North Gate at 05:45 AM to catch first light at 06:15 AM.",
      dress_code: "Comfortable Neutral/Dark Attire & Walking Shoes",
      equipment_checklist: [
        "Primary & Backup Camera Body",
        "35mm f/1.4 & 85mm f/1.4",
        "Collapsible 5-in-1 Reflector",
      ],
      coordinator_name: "Cinigama Studio Desk",
      coordinator_phone: "+91 90030 44556",
    },
  ];

  return baseEvents.map((evt) => {
    const saved = stored[evt.id];
    return {
      ...evt,
      confirmed: Boolean(saved),
      confirmed_at: saved?.confirmed_at,
      crew_note: saved?.crew_note,
    };
  });
}

/**
 * Login crew member with mobile number (no OTP required).
 */
export async function loginCrewByMobile(
  mobile: string
): Promise<{ profile: CrewProfile; events: CrewEvent[] }> {
  const clean = normalizeMobile(mobile);
  if (clean.length < 10) {
    throw new Error("Please enter a valid 10-digit mobile number.");
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/crew/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile: clean }),
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data?.profile) {
        const profile: CrewProfile = json.data.profile;
        const events: CrewEvent[] = json.data.events || [];
        if (typeof window !== "undefined") {
          localStorage.setItem(CREW_SESSION_KEY, JSON.stringify(profile));
        }
        return { profile, events };
      }
    }
  } catch {
    // Fallback to local crew portal session when backend crew endpoint is not active
  }

  const profile: CrewProfile = KNOWN_CREW_PROFILES[clean] || {
    mobile: `+91 ${clean}`,
    name: `Crew Member (${clean.slice(-4)})`,
    primary_role: "Production Crew",
  };

  if (typeof window !== "undefined") {
    localStorage.setItem(CREW_SESSION_KEY, JSON.stringify(profile));
  }

  const events = await buildAssignedEvents(clean);
  return { profile, events };
}

/**
 * Fetch all events assigned to the logged-in crew member.
 */
export async function fetchCrewEvents(mobile: string): Promise<CrewEvent[]> {
  const clean = normalizeMobile(mobile);

  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/crew/events?mobile=${encodeURIComponent(clean)}`,
      {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
      }
    );

    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        const stored = getStoredConfirmations(clean);
        return json.data.map((evt: CrewEvent) => ({
          ...evt,
          confirmed: evt.confirmed || Boolean(stored[evt.id]),
          confirmed_at: evt.confirmed_at || stored[evt.id]?.confirmed_at,
          crew_note: evt.crew_note || stored[evt.id]?.crew_note,
        }));
      }
    }
  } catch {
    // Fallback to local assigned events
  }

  return buildAssignedEvents(clean);
}

/**
 * Confirm event date, assemble time, and team/individual crew assignment.
 */
export async function confirmCrewEvent(
  mobile: string,
  eventId: string,
  payload: CrewConfirmationPayload
): Promise<{ confirmed_at: string }> {
  const clean = normalizeMobile(mobile);
  const nowIso = new Date().toISOString();

  // Persist immediately before network/WhatsApp redirect so state is never lost
  saveStoredConfirmation(clean, eventId, nowIso, payload.crew_note);

  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/crew/events/${encodeURIComponent(eventId)}/confirm`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile: clean,
          ...payload,
        }),
      }
    );

    if (res.ok) {
      const json = await res.json();
      const confirmedAt = json.data?.confirmed_at || nowIso;
      saveStoredConfirmation(clean, eventId, confirmedAt, payload.crew_note);
      return { confirmed_at: confirmedAt };
    }
  } catch {
    // Already persisted locally
  }

  return { confirmed_at: nowIso };
}
