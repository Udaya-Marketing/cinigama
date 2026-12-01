export type CrewRole = "admin" | "crew";

export type CrewCategory =
  | "Admin"
  | "Candid Photographer"
  | "Candid Videographer"
  | "Traditional Photographer"
  | "Traditional Videographer"
  | "Extra";

export interface CrewMember {
  id: string;
  name: string;
  phone: string; // normalized 10-digit phone
  displayPhone: string;
  role: CrewRole;
  category: CrewCategory;
}

export interface EventLocation {
  label: string;
  venue: string;
  mapUrl: string;
}

export interface AssignedTeamMember {
  roleLabel: string;
  crewId: string;
  name: string;
  phone?: string;
  note?: string;
}

export interface CrewConfirmation {
  crewId: string;
  crewName: string;
  mode: "individual" | "team";
  confirmedAt: string;
}

export interface CrewSchedule {
  eventId: string;
  scheduleCode: string;
  couplesName: string;
  date: string;
  eventType: string;
  eventTime: string;
  assembleTime: string;
  locations: EventLocation[];
  assignedTeam: AssignedTeamMember[];
  confirmations: CrewConfirmation[];
  createdAt?: string;
  updatedAt?: string;
}

