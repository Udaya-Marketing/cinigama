export type CrewAssignmentType = "team" | "individual";

export interface CrewMember {
  id: string;
  name: string;
  mobile: string;
  role: string;
  isLead?: boolean;
}

export interface CrewProfile {
  mobile: string;
  name: string;
  primary_role: string;
}

export interface CrewEvent {
  id: string;
  name: string;
  client_names?: string;
  event_date: string;
  assemble_time: string;
  assemble_location: string;
  venue: string;
  city: string;
  assignment_type: CrewAssignmentType;
  my_role: string;
  crew_members: CrewMember[];
  call_sheet_notes?: string;
  dress_code?: string;
  equipment_checklist?: string[];
  coordinator_name?: string;
  coordinator_phone?: string;
  confirmed: boolean;
  confirmed_at?: string;
  crew_note?: string;
}

export interface CrewConfirmationPayload {
  confirmed_date: string;
  confirmed_assemble_time: string;
  assignment_type: CrewAssignmentType;
  crew_note?: string;
}

