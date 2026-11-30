"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  User,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  LogOut,
  Search,
  Plus,
  X,
} from "lucide-react";
import { CrewEvent, CrewProfile } from "@/types/crew";

export interface CreateEventInput {
  name: string;
  event_date: string;
  assemble_time: string;
  assemble_location: string;
  venue: string;
  city: string;
  notes?: string;
}

interface CrewEventListProps {
  profile: CrewProfile;
  events: CrewEvent[];
  onSelectEvent: (event: CrewEvent) => void;
  onLogout: () => void;
  onCreateEvent?: (input: CreateEventInput) => Promise<void>;
}

function formatEventDate(isoOrRaw: string): string {
  try {
    const parsed = new Date(isoOrRaw);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
  } catch {
    // fallback
  }
  return isoOrRaw;
}

export default function CrewEventList({
  profile,
  events,
  onSelectEvent,
  onLogout,
  onCreateEvent,
}: CrewEventListProps) {
  const [filter, setFilter] = useState<"all" | "pending" | "confirmed">("all");
  const [search, setSearch] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newAssembleTime, setNewAssembleTime] = useState("07:00 AM IST");
  const [newAssembleLoc, setNewAssembleLoc] = useState("Main Venue Entrance");
  const [newVenue, setNewVenue] = useState("");
  const [newCity, setNewCity] = useState("Tamil Nadu, India");
  const [newNotes, setNewNotes] = useState("");

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateEvent || !newName.trim() || !newDate) return;
    try {
      setCreating(true);
      await onCreateEvent({
        name: newName,
        event_date: new Date(newDate).toISOString(),
        assemble_time: newAssembleTime,
        assemble_location: newAssembleLoc,
        venue: newVenue || "Main Event Venue",
        city: newCity || "India",
        notes: newNotes,
      });
      setShowCreateModal(false);
      setNewName("");
      setNewDate("");
      setNewVenue("");
      setNewNotes("");
    } finally {
      setCreating(false);
    }
  };

  const pendingCount = useMemo(
    () => events.filter((e) => !e.confirmed).length,
    [events]
  );
  const confirmedCount = useMemo(
    () => events.filter((e) => e.confirmed).length,
    [events]
  );

  const filteredEvents = useMemo(() => {
    let list = events;
    if (filter === "pending") {
      list = list.filter((e) => !e.confirmed);
    } else if (filter === "confirmed") {
      list = list.filter((e) => e.confirmed);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.venue.toLowerCase().includes(q) ||
          e.city.toLowerCase().includes(q) ||
          e.my_role.toLowerCase().includes(q)
      );
    }
    return list;
  }, [events, filter, search]);

  return (
    <div className="min-h-screen bg-ivory pt-28 sm:pt-36 pb-20">
      {/* Top Crew Header */}
      <section className="border-b border-bordergray/60 bg-gradient-to-b from-beige/60 to-ivory pb-10 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <span className="text-[10px] sm:text-[11px] font-sans uppercase tracking-[0.25em] text-bronze font-semibold block">
                Crew Assignment Dashboard
              </span>
              <h1 className="font-serif text-3xl sm:text-5xl text-charcoal font-light tracking-tight">
                Welcome, <span className="italic">{profile.name}</span>
              </h1>
              <p className="text-xs font-mono text-warmgray">
                Signed in as {profile.mobile} • {profile.primary_role}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
              {onCreateEvent && (
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="inline-flex items-center space-x-2 px-4 py-2.5 bg-charcoal text-ivory text-xs uppercase tracking-[0.18em] hover:bg-bronze transition-colors rounded-sm"
                >
                  <Plus className="w-3.5 h-3.5 text-bronze" />
                  <span>New Event (Same Crew)</span>
                </button>
              )}

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center space-x-2 px-4 py-2.5 border border-bordergray bg-ivory text-charcoal text-xs uppercase tracking-[0.18em] hover:border-bronze hover:bg-beige transition-colors rounded-sm"
              >
                <LogOut className="w-3.5 h-3.5 text-bronze" />
                <span>Switch Number</span>
              </button>
            </div>
          </div>

          {/* Stats Strip */}
          <div className="grid grid-cols-3 gap-3 sm:gap-5">
            <div className="p-4 sm:p-5 bg-ivory border border-bordergray/80 rounded-sm">
              <span className="text-[10px] uppercase tracking-widest text-warmgray block mb-1">
                Assigned Events
              </span>
              <span className="font-serif text-2xl sm:text-4xl font-light text-charcoal">
                {events.length}
              </span>
            </div>

            <div
              className={`p-4 sm:p-5 border rounded-sm ${
                pendingCount > 0
                  ? "bg-amber-50/70 border-bronze/50"
                  : "bg-ivory border-bordergray/80"
              }`}
            >
              <span className="text-[10px] uppercase tracking-widest text-warmgray block mb-1">
                Pending Confirmation
              </span>
              <span className="font-serif text-2xl sm:text-4xl font-light text-bronze">
                {pendingCount}
              </span>
            </div>

            <div className="p-4 sm:p-5 bg-ivory border border-bordergray/80 rounded-sm">
              <span className="text-[10px] uppercase tracking-widest text-warmgray block mb-1">
                Confirmed
              </span>
              <span className="font-serif text-2xl sm:text-4xl font-light text-green-800">
                {confirmedCount}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Events List Body */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pt-10 space-y-8">
        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-bordergray/60">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-4 py-2 text-xs uppercase tracking-[0.16em] font-medium rounded-sm transition-colors ${
                filter === "all"
                  ? "bg-charcoal text-ivory"
                  : "bg-beige/60 text-charcoal hover:bg-beige border border-bordergray/60"
              }`}
            >
              All ({events.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("pending")}
              className={`px-4 py-2 text-xs uppercase tracking-[0.16em] font-medium rounded-sm transition-colors ${
                filter === "pending"
                  ? "bg-bronze text-ivory"
                  : "bg-beige/60 text-charcoal hover:bg-beige border border-bordergray/60"
              }`}
            >
              Needs Confirmation ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("confirmed")}
              className={`px-4 py-2 text-xs uppercase tracking-[0.16em] font-medium rounded-sm transition-colors ${
                filter === "confirmed"
                  ? "bg-charcoal text-ivory"
                  : "bg-beige/60 text-charcoal hover:bg-beige border border-bordergray/60"
              }`}
            >
              Confirmed ({confirmedCount})
            </button>
          </div>

          <div className="relative w-full md:w-72">
            <input
              type="text"
              placeholder="Search event, venue, role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-ivory border border-bordergray text-charcoal placeholder:text-warmgray/50 text-xs focus:outline-none focus:border-bronze rounded-sm"
            />
            <Search className="w-3.5 h-3.5 text-warmgray absolute left-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Event Cards Grid */}
        {filteredEvents.length === 0 ? (
          <div className="py-16 text-center bg-beige/30 border border-bordergray/60 rounded-sm p-8 space-y-3">
            <h3 className="font-serif text-2xl text-charcoal font-light">
              No Assigned Events Found
            </h3>
            <p className="text-xs sm:text-sm text-warmgray font-light max-w-md mx-auto">
              There are no events matching your current filter or search query.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((evt) => {
              const isTeam = evt.assignment_type === "team";

              return (
                <div
                  key={evt.id}
                  onClick={() => onSelectEvent(evt)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectEvent(evt);
                    }
                  }}
                  className={`group text-left bg-ivory border rounded-sm p-6 flex flex-col justify-between space-y-6 cursor-pointer transition-all duration-300 hover:shadow-lg ${
                    evt.confirmed
                      ? "border-bordergray hover:border-charcoal/50"
                      : "border-bronze/70 bg-beige/25 hover:border-bronze shadow-sm"
                  }`}
                >
                  <div className="space-y-4">
                    {/* Status & Assignment Type Badges */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      {evt.confirmed ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-100 text-green-800 border border-green-200 text-[10px] uppercase tracking-wider font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Confirmed</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-bronze/15 text-bronze border border-bronze/40 text-[10px] uppercase tracking-wider font-semibold">
                          <AlertCircle className="w-3 h-3" />
                          <span>Confirm Schedule</span>
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-beige border border-bordergray/70 text-charcoal text-[10px] uppercase tracking-wider font-mono rounded-sm">
                        {isTeam ? (
                          <>
                            <Users className="w-3 h-3 text-bronze" />
                            <span>Team ({evt.crew_members.length})</span>
                          </>
                        ) : (
                          <>
                            <User className="w-3 h-3 text-bronze" />
                            <span>Individual</span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* Event Title & Role */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-bronze font-semibold block">
                        {evt.my_role}
                      </span>
                      <h2 className="font-serif text-2xl text-charcoal font-light group-hover:text-bronze transition-colors leading-snug">
                        {evt.name}
                      </h2>
                    </div>

                    {/* Date, Assemble Time, Venue */}
                    <div className="space-y-2.5 pt-2 border-t border-bordergray/50 text-xs text-warmgray">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-bronze flex-shrink-0" />
                        <span className="font-medium text-charcoal">
                          {formatEventDate(evt.event_date)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-bronze flex-shrink-0" />
                        <span>
                          Assemble:{" "}
                          <strong className="text-charcoal font-mono">
                            {evt.assemble_time}
                          </strong>
                        </span>
                      </div>

                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-bronze flex-shrink-0 mt-0.5" />
                        <span className="line-clamp-2">
                          {evt.venue}, {evt.city}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Action */}
                  <div className="pt-4 border-t border-bordergray/50 flex items-center justify-between text-xs uppercase tracking-[0.18em] font-medium text-charcoal group-hover:text-bronze transition-colors">
                    <span>
                      {evt.confirmed ? "View Call Sheet" : "Open & Confirm"}
                    </span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Create New Event (Same Crew) Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-charcoal/80 backdrop-blur-md">
          <div className="w-full max-w-lg bg-ivory border border-bordergray rounded-sm shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-bordergray/70 flex items-center justify-between bg-beige/40">
              <div>
                <span className="text-[10px] uppercase tracking-[0.25em] text-bronze font-semibold block">
                  Assign Same Crew (Kavin &amp; CP Camera Man)
                </span>
                <h3 className="font-serif text-2xl text-charcoal font-light">
                  Create New Event
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 text-warmgray hover:text-charcoal rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block uppercase tracking-wider text-charcoal font-medium mb-1.5">
                  Event Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Karthik & Priya Wedding"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-ivory border border-bordergray text-charcoal focus:outline-none focus:border-bronze"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase tracking-wider text-charcoal font-medium mb-1.5">
                    Event Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-ivory border border-bordergray text-charcoal focus:outline-none focus:border-bronze"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-charcoal font-medium mb-1.5">
                    Assemble Time *
                  </label>
                  <input
                    type="text"
                    required
                    value={newAssembleTime}
                    onChange={(e) => setNewAssembleTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-ivory border border-bordergray text-charcoal font-mono focus:outline-none focus:border-bronze"
                  />
                </div>
              </div>

              <div>
                <label className="block uppercase tracking-wider text-charcoal font-medium mb-1.5">
                  Assemble Location
                </label>
                <input
                  type="text"
                  value={newAssembleLoc}
                  onChange={(e) => setNewAssembleLoc(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-ivory border border-bordergray text-charcoal focus:outline-none focus:border-bronze"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase tracking-wider text-charcoal font-medium mb-1.5">
                    Venue
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Sri Lakshmi Mahal"
                    value={newVenue}
                    onChange={(e) => setNewVenue(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-ivory border border-bordergray text-charcoal focus:outline-none focus:border-bronze"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-charcoal font-medium mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-ivory border border-bordergray text-charcoal focus:outline-none focus:border-bronze"
                  />
                </div>
              </div>

              <div>
                <label className="block uppercase tracking-wider text-charcoal font-medium mb-1.5">
                  Call Sheet Notes
                </label>
                <input
                  type="text"
                  placeholder="Optional instructions for the crew..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-ivory border border-bordergray text-charcoal focus:outline-none focus:border-bronze"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-bordergray/60">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 border border-bordergray text-warmgray hover:text-charcoal uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-6 py-2.5 bg-charcoal text-ivory hover:bg-bronze uppercase tracking-[0.18em] font-medium transition-colors disabled:opacity-50"
                >
                  {creating ? "Creating..." : "Create Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

