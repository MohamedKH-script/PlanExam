"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"; // NEW: added useState
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import listPlugin from "@fullcalendar/list";
import type { EventContentArg, EventMountArg } from "@fullcalendar/core"; // NEW: added EventMountArg
import enGbLocale from "@fullcalendar/core/locales/en-gb";
import { Chip } from "@/components/ui/Chip";
import { SessionDialog } from "@/components/planning/SessionDialog"; // NEW
import type { SessionDTO } from "@/lib/plan";
import {
    addDays,
    formatDuration,
    summarizeSessions,
    timeRange,
    toCalendarEvents,
    weekBounds,
} from "@/lib/calendar";

const MOBILE_QUERY = "(max-width: 1023px)";

/** null on the server and during hydration, then true/false once the screen size is known. */
function useIsMobile(): boolean | null {
    return useSyncExternalStore<boolean | null>(
        (onChange) => {
            const query = window.matchMedia(MOBILE_QUERY);
            query.addEventListener("change", onChange);
            return () => query.removeEventListener("change", onChange);
        },
        () => window.matchMedia(MOBILE_QUERY).matches,
        () => null,
    );
}

/** Makes an event reachable with Tab and activatable with Enter or Space. */ // NEW (whole function)
function makeKeyboardActivatable(info: EventMountArg) {
    const el = info.el;
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            el.click();
        }
    });
}

function renderEventContent(eventInfo: EventContentArg) {
    const { event, timeText, view } = eventInfo;

    // 1. Month View: colored dot + start time + title
    if (view.type === "dayGridMonth") {
        return (
            <div className="flex w-full items-center gap-1.5 overflow-hidden px-1 py-0.5 text-xs">
                <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: event.backgroundColor || "var(--color-teal-deep)" }}
                />
                {timeText && (
                    <span className="shrink-0 font-medium text-ink-secondary tabular-nums">
                        {timeText}
                    </span>
                )}
                <span className="fc-event-title truncate font-semibold text-ink">
                    {event.title}
                </span>
            </div>
        );
    }

    // 2. Mobile List View
    if (view.type === "listWeek") {
        return <span className="fc-event-title font-semibold">{event.title}</span>;
    }

    // 3. Week TimeGrid View
    const durationMinutes =
        event.start && event.end
            ? Math.round((event.end.getTime() - event.start.getTime()) / 60000)
            : 120;

    const durationLabel = formatDuration(durationMinutes);

    if (durationMinutes <= 60) {
        return (
            <div className="flex h-full w-full items-center justify-center gap-1.5 px-1 text-center">
                <span className="fc-event-title truncate text-xs font-bold leading-none">
                    {event.title}
                </span>
                <span className="shrink-0 rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-medium leading-none ring-1 ring-black/10">
                    {durationLabel}
                </span>
            </div>
        );
    }

    return (
        <div className="flex h-full w-full flex-col items-center justify-center px-1.5 text-center">
            <span className="fc-event-title line-clamp-2 text-[13px] font-bold leading-tight tracking-tight">
                {event.title}
            </span>
            {timeText && (
                <span className="mt-1.5 inline-flex items-center rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] font-medium leading-none tracking-wide tabular-nums ring-1 ring-black/10">
                    {timeText.replace("-", "–")} · {durationLabel}
                </span>
            )}
        </div>
    );
}

type Props = {
    sessions: SessionDTO[];
    /** Current time as an ISO string, passed from the server so both sides agree on "today". */
    now: string;
};

export function PlanCalendar({ sessions, now }: Props) {
    const calendarRef = useRef<FullCalendar>(null);
    const isMobile = useIsMobile();

    // NEW: which session is open in the panel (null = panel closed)
    const [selectedId, setSelectedId] = useState<string | null>(null);
    // NEW: looked up from the latest sessions, so it stays correct after a refresh
    const selected = sessions.find((s) => s.id === selectedId) ?? null;

    const events = useMemo(() => toCalendarEvents(sessions), [sessions]);
    const range = useMemo(() => timeRange(sessions), [sessions]);
    const bounds = useMemo(() => weekBounds(sessions), [sessions]);
    const summary = useMemo(() => summarizeSessions(sessions), [sessions]);

    // Keep navigation inside the weeks that have sessions.
    const validRange = useMemo(
        () => (bounds ? { start: bounds.first, end: addDays(bounds.last, 7) } : undefined),
        [bounds],
    );

    // Switch between the week grid and the list when the window crosses the breakpoint.
    useEffect(() => {
        const api = calendarRef.current?.getApi();
        if (!api || isMobile === null) return;
        if (isMobile && api.view.type !== "listWeek") api.changeView("listWeek");
        if (!isMobile && api.view.type === "listWeek") api.changeView("timeGridWeek");
    }, [isMobile]);

    if (!bounds || !validRange) return null;

    const today = now.slice(0, 10);
    const initialDate =
        today < bounds.first ? bounds.first : today >= validRange.end ? bounds.last : today;

    return (
        <div className="frosted-card flex flex-col gap-4 p-3 sm:p-6">
            <p className="text-sm text-ink-secondary">
                <span className="font-medium text-ink">
                    {summary.sessionCount} {summary.sessionCount === 1 ? "session" : "sessions"}
                </span>{" "}
                · {formatDuration(summary.totalMinutes)} of revision over {summary.dayCount}{" "}
                {summary.dayCount === 1 ? "day" : "days"}
            </p>

            <div className="planexam-cal">
                {isMobile === null ? (
                    <div className="h-96" aria-hidden="true" />
                ) : (
                    <FullCalendar
                        ref={calendarRef}
                        plugins={[dayGridPlugin, timeGridPlugin, listPlugin]}
                        initialView={isMobile ? "listWeek" : "timeGridWeek"}
                        initialDate={initialDate}
                        now={now}
                        timeZone="UTC"
                        locale={enGbLocale}
                        firstDay={1}
                        headerToolbar={
                            isMobile
                                ? { left: "prev,next", center: "title", right: "today" }
                                : { left: "prev,next today", center: "title", right: "timeGridWeek,dayGridMonth" }
                        }
                        buttonText={{ today: "Today", week: "Week", month: "Month" }}
                        validRange={validRange}
                        events={events}
                        eventContent={renderEventContent}
                        allDaySlot={false}
                        slotMinTime={range.min}
                        slotMaxTime={range.max}
                        slotDuration="01:00:00"
                        slotLabelFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
                        eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
                        views={{
                            timeGridWeek: { dayHeaderFormat: { weekday: "short", day: "numeric" } },
                            listWeek: {
                                listDayFormat: { weekday: "long", day: "numeric", month: "short" },
                                listDaySideFormat: false,
                            },
                        }}
                        nowIndicator
                        height="auto"
                        dayMaxEvents={3}
                        noEventsContent="No sessions this week"
                        eventClick={(info) => { // NEW: clicking a session remembers which one
                            info.jsEvent.preventDefault();
                            setSelectedId(info.event.id);
                        }}
                        eventDidMount={makeKeyboardActivatable} // NEW: keyboard access
                    />
                )}
            </div>

            <ul
                aria-label="Subjects in your plan"
                className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
            >
                {summary.subjects.map((s) => (
                    <li key={s.id} className="shrink-0">
                        <Chip>
                            <span
                                aria-hidden="true"
                                className="size-2.5 rounded-full border border-ink/15"
                                style={{ backgroundColor: s.color }}
                            />
                            {s.name} · {formatDuration(s.minutes)}
                        </Chip>
                    </li>
                ))}
            </ul>

            {/* NEW: the panel. It opens when `selected` is not null. */}
            <SessionDialog session={selected} onCloseAction={() => setSelectedId(null)} />
        </div>
    );
}