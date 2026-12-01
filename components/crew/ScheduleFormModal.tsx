"use client";

import { useState, useTransition } from "react";
import { X, Plus, Trash2, Save, Calendar, MapPin, Users, AlertCircle } from "lucide-react";
import { AssignedTeamMember, CrewMember, CrewSchedule, EventLocation } from "@/types/crew";
import { upsertScheduleAction } from "@/app/crew/actions";

interface ScheduleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  allCrew: CrewMember[];
  initialSchedule?: CrewSchedule | null;
  onSaved?: (schedule: CrewSchedule) => void;
}

export default function ScheduleFormModal({
  isOpen,
  onClose,
  allCrew,
  initialSchedule,
  onSaved,
}: ScheduleFormModalProps) {
  const isEditing = Boolean(initialSchedule);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [eventId, setEventId] = useState(initialSchedule?.eventId || "");
  const [scheduleCode, setScheduleCode] = useState(initialSchedule?.scheduleCode || "");
  const [couplesName, setCouplesName] = useState(initialSchedule?.couplesName || "");
  const [date, setDate] = useState(initialSchedule?.date || "");
  const [eventType, setEventType] = useState(initialSchedule?.eventType || "Wedding");
  const [eventTime, setEventTime] = useState(initialSchedule?.eventTime || "");
  const [assembleTime, setAssembleTime] = useState(initialSchedule?.assembleTime || "");

  const [locations, setLocations] = useState<EventLocation[]>(
    initialSchedule?.locations?.length
      ? initialSchedule.locations
      : [{ label: "Venue", venue: "", mapUrl: "" }]
  );

  const [assignedTeam, setAssignedTeam] = useState<AssignedTeamMember[]>(
    initialSchedule?.assignedTeam?.length
      ? initialSchedule.assignedTeam
      : [
          { roleLabel: "Traditional Photographer", crewId: "", name: "", phone: "" },
          { roleLabel: "Traditional Videographer", crewId: "", name: "", phone: "" },
          { roleLabel: "Candid Photographer", crewId: "", name: "", phone: "" },
          { roleLabel: "Team Coordinator", crewId: "", name: "", phone: "", note: "Call if any doubts" },
        ]
  );

  if (!isOpen) return null;

  const handleAddLocation = () => {
    setLocations((prev) => [...prev, { label: "Venue", venue: "", mapUrl: "" }]);
  };

  const handleRemoveLocation = (index: number) => {
    setLocations((prev) => prev.filter((_, i) => i !== index));
  };

  const handleLocationChange = (index: number, field: keyof EventLocation, value: string) => {
    setLocations((prev) =>
      prev.map((loc, i) => (i === index ? { ...loc, [field]: value } : loc))
    );
  };

  const handleAddTeamRow = () => {
    setAssignedTeam((prev) => [
      ...prev,
      { roleLabel: "Crew Member", crewId: "", name: "", phone: "" },
    ]);
  };

  const handleRemoveTeamRow = (index: number) => {
    setAssignedTeam((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSelectCrewMember = (index: number, crewId: string) => {
    const member = allCrew.find((c) => c.id === crewId);
    setAssignedTeam((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        if (!member) return { ...row, crewId: "", name: "", phone: "" };
        return {
          ...row,
          crewId: member.id,
          name: member.name,
          phone: member.displayPhone,
          roleLabel:
            row.roleLabel ||
            (member.category === "Admin" ? "Team Coordinator" : member.category),
        };
      })
    );
  };

  const handleTeamFieldChange = (
    index: number,
    field: keyof AssignedTeamMember,
    value: string
  ) => {
    setAssignedTeam((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await upsertScheduleAction({
        eventId,
        scheduleCode,
        couplesName,
        date,
        eventType,
        eventTime,
        assembleTime,
        locations,
        assignedTeam,
      });

      if (!res.success) {
        setError(res.error || "Failed to save schedule.");
        return;
      }

      if (res.schedule) {
        onSaved?.(res.schedule);
      }
      onClose();
    });
  };

  return (
    <div className="fixed inset-0 z-[120] bg-charcoal/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-3xl bg-[#FDF8F8] border border-[#D8B4B8] shadow-2xl rounded-sm overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-[#5A1A22] text-ivory px-6 py-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-[0.25em] text-ivory/75 block">
              Admin Schedule Manager
            </span>
            <h2 className="font-serif text-xl sm:text-2xl font-light">
              {isEditing ? `Edit Schedule (${initialSchedule?.scheduleCode})` : "Create New Event Schedule"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-ivory/80 hover:text-white hover:bg-white/10 rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 rounded-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Basic Event Details */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase tracking-[0.2em] font-semibold text-[#5A1A22] flex items-center gap-2 border-b border-[#EBD5D8] pb-2">
              <Calendar className="w-4 h-4" />
              <span>Event Details</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-charcoal/80 font-medium mb-1">
                  Event ID *
                </label>
                <input
                  type="text"
                  required
                  readOnly={isEditing}
                  placeholder="e.g. 52631"
                  value={eventId}
                  onChange={(e) => setEventId(e.target.value)}
                  className={`w-full px-3 py-2 bg-white border border-[#D8B4B8] text-sm font-mono focus:outline-none focus:border-[#5A1A22] rounded-sm ${
                    isEditing ? "bg-gray-100 text-warmgray cursor-not-allowed" : ""
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-charcoal/80 font-medium mb-1">
                  Schedule Code
                </label>
                <input
                  type="text"
                  placeholder="e.g. CG2631"
                  value={scheduleCode}
                  onChange={(e) => setScheduleCode(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#D8B4B8] text-sm font-mono focus:outline-none focus:border-[#5A1A22] rounded-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-charcoal/80 font-medium mb-1">
                  Type of Event *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Engagement / Wedding"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#D8B4B8] text-sm focus:outline-none focus:border-[#5A1A22] rounded-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-charcoal/80 font-medium mb-1">
                  Couples Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pravin & Kaviya"
                  value={couplesName}
                  onChange={(e) => setCouplesName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#D8B4B8] text-sm focus:outline-none focus:border-[#5A1A22] rounded-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-charcoal/80 font-medium mb-1">
                  Event Date *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DEC 06 2026"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#D8B4B8] text-sm focus:outline-none focus:border-[#5A1A22] rounded-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-charcoal/80 font-medium mb-1">
                  Event Time
                </label>
                <input
                  type="text"
                  placeholder="e.g. 9 AM to 1 PM"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#D8B4B8] text-sm focus:outline-none focus:border-[#5A1A22] rounded-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-charcoal/80 font-medium mb-1">
                  Assemble Time *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 8.30 am"
                  value={assembleTime}
                  onChange={(e) => setAssembleTime(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#D8B4B8] text-sm focus:outline-none focus:border-[#5A1A22] rounded-sm"
                />
              </div>
            </div>
          </div>

          {/* Locations */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#EBD5D8] pb-2">
              <h3 className="text-xs uppercase tracking-[0.2em] font-semibold text-[#5A1A22] flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>Locations &amp; Map Links</span>
              </h3>
              <button
                type="button"
                onClick={handleAddLocation}
                className="inline-flex items-center gap-1 text-xs text-[#5A1A22] font-medium hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Location</span>
              </button>
            </div>

            <div className="space-y-3">
              {locations.map((loc, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 bg-white border border-[#EBD5D8] rounded-sm items-center"
                >
                  <input
                    type="text"
                    placeholder="Label (e.g. Venue)"
                    value={loc.label}
                    onChange={(e) => handleLocationChange(idx, "label", e.target.value)}
                    className="sm:col-span-3 px-2.5 py-1.5 border border-[#D8B4B8] text-xs rounded-sm focus:outline-none focus:border-[#5A1A22]"
                  />
                  <input
                    type="text"
                    placeholder="Venue Name"
                    value={loc.venue}
                    onChange={(e) => handleLocationChange(idx, "venue", e.target.value)}
                    className="sm:col-span-4 px-2.5 py-1.5 border border-[#D8B4B8] text-xs rounded-sm focus:outline-none focus:border-[#5A1A22]"
                  />
                  <input
                    type="url"
                    placeholder="Google Maps URL"
                    value={loc.mapUrl}
                    onChange={(e) => handleLocationChange(idx, "mapUrl", e.target.value)}
                    className="sm:col-span-4 px-2.5 py-1.5 border border-[#D8B4B8] text-xs font-mono rounded-sm focus:outline-none focus:border-[#5A1A22]"
                  />
                  <div className="sm:col-span-1 flex justify-end">
                    {locations.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLocation(idx)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Assigned Team */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#EBD5D8] pb-2">
              <h3 className="text-xs uppercase tracking-[0.2em] font-semibold text-[#5A1A22] flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>Assigned Team</span>
              </h3>
              <button
                type="button"
                onClick={handleAddTeamRow}
                className="inline-flex items-center gap-1 text-xs text-[#5A1A22] font-medium hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Crew Role</span>
              </button>
            </div>

            <div className="space-y-3">
              {assignedTeam.map((member, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 bg-white border border-[#EBD5D8] rounded-sm items-center"
                >
                  <input
                    type="text"
                    placeholder="Role (e.g. Candid Photographer)"
                    value={member.roleLabel}
                    onChange={(e) => handleTeamFieldChange(idx, "roleLabel", e.target.value)}
                    className="sm:col-span-4 px-2.5 py-1.5 border border-[#D8B4B8] text-xs rounded-sm focus:outline-none focus:border-[#5A1A22]"
                  />

                  <select
                    value={member.crewId}
                    onChange={(e) => handleSelectCrewMember(idx, e.target.value)}
                    className="sm:col-span-4 px-2.5 py-1.5 border border-[#D8B4B8] text-xs rounded-sm bg-white focus:outline-none focus:border-[#5A1A22]"
                  >
                    <option value="">-- Select Photographer --</option>
                    {allCrew.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id} – {c.name}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    placeholder="Note (optional)"
                    value={member.note || ""}
                    onChange={(e) => handleTeamFieldChange(idx, "note", e.target.value)}
                    className="sm:col-span-3 px-2.5 py-1.5 border border-[#D8B4B8] text-xs rounded-sm focus:outline-none focus:border-[#5A1A22]"
                  />

                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveTeamRow(idx)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer Submit */}
          <div className="pt-4 border-t border-[#EBD5D8] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-[#D8B4B8] text-xs uppercase tracking-wider text-charcoal hover:bg-white rounded-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center space-x-2 px-6 py-2.5 bg-[#5A1A22] hover:bg-[#431118] text-ivory text-xs uppercase tracking-[0.2em] font-medium rounded-sm disabled:opacity-60 shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>{isPending ? "Saving..." : isEditing ? "Update Schedule" : "Save Schedule"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

