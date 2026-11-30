"use client";

import { useEffect, useMemo, useState } from "react";
import {
  clearCrewSession,
  confirmCrewEvent,
  createCrewEventWithSameCrew,
  fetchCrewEvents,
  getSavedCrewSession,
  loginCrewByMobile,
} from "@/lib/api/crew";
import {
  CrewConfirmationPayload,
  CrewEvent,
  CrewProfile,
} from "@/types/crew";
import CrewLogin from "@/components/crew/CrewLogin";
import CrewEventList, { CreateEventInput } from "@/components/crew/CrewEventList";
import CrewEventDetail from "@/components/crew/CrewEventDetail";
import Footer from "@/components/Footer";

export default function CrewManagementPage() {
  const [initializing, setInitializing] = useState(true);
  const [profile, setProfile] = useState<CrewProfile | null>(null);
  const [events, setEvents] = useState<CrewEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Restore existing session on mount
  useEffect(() => {
    let mounted = true;
    const restore = async () => {
      const saved = getSavedCrewSession();
      if (saved?.mobile) {
        try {
          const assigned = await fetchCrewEvents(saved.mobile);
          if (mounted) {
            setProfile(saved);
            setEvents(assigned);
          }
        } catch {
          // ignore and show login
        }
      }
      if (mounted) setInitializing(false);
    };
    restore();
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogin = async (mobile: string) => {
    try {
      setLoginLoading(true);
      setLoginError(null);
      const { profile: loggedInProfile, events: assignedEvents } =
        await loginCrewByMobile(mobile);
      setProfile(loggedInProfile);
      setEvents(assignedEvents);
      setSelectedEventId(null);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unable to sign in. Please try again.";
      setLoginError(message);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    clearCrewSession();
    setProfile(null);
    setEvents([]);
    setSelectedEventId(null);
  };

  const handleConfirmEvent = async (
    eventId: string,
    payload: CrewConfirmationPayload
  ) => {
    if (!profile) return;
    const { confirmed_at } = await confirmCrewEvent(
      profile.mobile,
      eventId,
      payload
    );
    setEvents((prev) =>
      prev.map((evt) =>
        evt.id === eventId
          ? {
              ...evt,
              confirmed: true,
              confirmed_at,
              crew_note: payload.crew_note,
            }
          : evt
      )
    );
  };

  const handleCreateEvent = async (input: CreateEventInput) => {
    if (!profile) return;
    const created = await createCrewEventWithSameCrew(profile.mobile, input);
    setEvents((prev) => [created, ...prev]);
  };

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || null,
    [events, selectedEventId]
  );

  if (initializing) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-bronze border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs uppercase font-sans tracking-[0.25em] text-bronze font-semibold">
            Loading Crew Portal...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      {!profile ? (
        <CrewLogin
          onLogin={handleLogin}
          isLoading={loginLoading}
          error={loginError}
        />
      ) : selectedEvent ? (
        <CrewEventDetail
          event={selectedEvent}
          crewProfile={profile}
          onBack={() => setSelectedEventId(null)}
          onConfirm={handleConfirmEvent}
        />
      ) : (
        <CrewEventList
          profile={profile}
          events={events}
          onSelectEvent={(evt) => {
            setSelectedEventId(evt.id);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onLogout={handleLogout}
          onCreateEvent={handleCreateEvent}
        />
      )}

      <Footer />
    </div>
  );
}

