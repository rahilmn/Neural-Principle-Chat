import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Activity } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Bell,
  Phone,
  Mail,
  Video,
  FileText,
  CheckSquare,
  StickyNote,
  X,
} from "lucide-react";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  addDays,
  subDays,
  isSameDay,
  isSameMonth,
  isToday,
  startOfDay,
  endOfDay,
  setHours,
} from "date-fns";

type ViewMode = "month" | "week" | "day";

interface Reminder {
  id: number;
  activityId: number;
  reminderAt: string;
  status: string;
}

const TYPE_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  call: {
    bg: "bg-blue-100 dark:bg-blue-900/40",
    text: "text-blue-700 dark:text-blue-300",
    dot: "bg-blue-500",
  },
  email: {
    bg: "bg-green-100 dark:bg-green-900/40",
    text: "text-green-700 dark:text-green-300",
    dot: "bg-green-500",
  },
  meeting: {
    bg: "bg-purple-100 dark:bg-purple-900/40",
    text: "text-purple-700 dark:text-purple-300",
    dot: "bg-purple-500",
  },
  task: {
    bg: "bg-orange-100 dark:bg-orange-900/40",
    text: "text-orange-700 dark:text-orange-300",
    dot: "bg-orange-500",
  },
  note: {
    bg: "bg-gray-100 dark:bg-gray-800/60",
    text: "text-gray-700 dark:text-gray-300",
    dot: "bg-gray-500",
  },
};

function getTypeColor(type: string) {
  return TYPE_COLORS[type] || TYPE_COLORS.note;
}

function ActivityIcon({ type, className }: { type: string; className?: string }) {
  const cls = className || "h-3.5 w-3.5";
  switch (type) {
    case "call":
      return <Phone className={cls} />;
    case "email":
      return <Mail className={cls} />;
    case "meeting":
      return <Video className={cls} />;
    case "task":
      return <CheckSquare className={cls} />;
    case "note":
      return <StickyNote className={cls} />;
    default:
      return <FileText className={cls} />;
  }
}

function getDateRange(currentDate: Date, view: ViewMode) {
  if (view === "month") {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const start = startOfWeek(monthStart, { weekStartsOn: 1 });
    const end = endOfWeek(monthEnd, { weekStartsOn: 1 });
    return { start, end };
  } else if (view === "week") {
    const start = startOfWeek(currentDate, { weekStartsOn: 1 });
    const end = endOfWeek(currentDate, { weekStartsOn: 1 });
    return { start, end };
  } else {
    return { start: startOfDay(currentDate), end: endOfDay(currentDate) };
  }
}

function getActivityDate(activity: Activity): Date | null {
  const dateStr = activity.scheduledAt || activity.dueDate || activity.createdAt;
  return dateStr ? new Date(dateStr) : null;
}

function getActivitiesForDay(activities: Activity[], day: Date): Activity[] {
  return activities.filter((a) => {
    const d = getActivityDate(a);
    return d && isSameDay(d, day);
  });
}

function getActivityHour(activity: Activity): number {
  const d = getActivityDate(activity) || new Date();
  return d.getHours();
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<ViewMode>("month");
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  const { start, end } = useMemo(
    () => getDateRange(currentDate, view),
    [currentDate, view]
  );

  const { data: activities = [], isLoading } = useQuery<Activity[]>({
    queryKey: [
      "/api/calendar/activities",
      `?start=${start.toISOString()}&end=${end.toISOString()}`,
    ],
  });

  const { data: reminders = [] } = useQuery<Reminder[]>({
    queryKey: ["/api/activity-reminders", "?status=pending"],
  });

  const dismissMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("PATCH", `/api/activity-reminders/${id}/dismiss`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/activity-reminders"] });
    },
  });

  const pendingReminderActivityIds = useMemo(
    () => new Set(reminders.map((r) => r.activityId)),
    [reminders]
  );

  const navigate = (direction: "prev" | "next") => {
    if (view === "month") {
      setCurrentDate((d) => (direction === "prev" ? subMonths(d, 1) : addMonths(d, 1)));
    } else if (view === "week") {
      setCurrentDate((d) => (direction === "prev" ? subWeeks(d, 1) : addWeeks(d, 1)));
    } else {
      setCurrentDate((d) => (direction === "prev" ? subDays(d, 1) : addDays(d, 1)));
    }
    setSelectedDay(null);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDay(null);
  };

  const headerLabel = useMemo(() => {
    if (view === "month") return format(currentDate, "MMMM yyyy");
    if (view === "week") {
      const ws = startOfWeek(currentDate, { weekStartsOn: 1 });
      const we = endOfWeek(currentDate, { weekStartsOn: 1 });
      return `${format(ws, "MMM d")} - ${format(we, "MMM d, yyyy")}`;
    }
    return format(currentDate, "EEEE, MMMM d, yyyy");
  }, [currentDate, view]);

  const calendarDays = useMemo(() => {
    if (view === "month") {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);
      const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
      const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
      return eachDayOfInterval({ start: calStart, end: calEnd });
    }
    if (view === "week") {
      const ws = startOfWeek(currentDate, { weekStartsOn: 1 });
      const we = endOfWeek(currentDate, { weekStartsOn: 1 });
      return eachDayOfInterval({ start: ws, end: we });
    }
    return [startOfDay(currentDate)];
  }, [currentDate, view]);

  const selectedDayActivities = useMemo(() => {
    if (!selectedDay) return [];
    return getActivitiesForDay(activities, selectedDay);
  }, [selectedDay, activities]);

  return (
    <div className="h-full overflow-auto flex flex-col" data-testid="page-calendar">
      <div className="flex items-center justify-between gap-2 p-4 border-b flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <Calendar className="h-5 w-5 text-muted-foreground" />
          <h1 className="text-2xl font-bold font-heading" data-testid="text-calendar-title">
            Calendar
          </h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => navigate("prev")}
              aria-label="Previous"
              data-testid="button-nav-prev"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              onClick={goToToday}
              data-testid="button-nav-today"
            >
              Today
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => navigate("next")}
              aria-label="Next"
              data-testid="button-nav-next"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
          <span
            className="text-sm font-medium min-w-[160px] text-center"
            data-testid="text-calendar-header"
          >
            {headerLabel}
          </span>
          <Tabs
            value={view}
            onValueChange={(v) => {
              setView(v as ViewMode);
              setSelectedDay(null);
            }}
          >
            <TabsList>
              <TabsTrigger value="month" data-testid="tab-view-month">
                Month
              </TabsTrigger>
              <TabsTrigger value="week" data-testid="tab-view-week">
                Week
              </TabsTrigger>
              <TabsTrigger value="day" data-testid="tab-view-day">
                Day
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-muted-foreground text-sm" data-testid="text-loading">
            Loading calendar...
          </div>
        </div>
      ) : (
        <div className="flex flex-1 overflow-hidden">
          <div className="flex-1 overflow-auto p-4">
            {view === "month" && (
              <MonthView
                days={calendarDays}
                currentDate={currentDate}
                activities={activities}
                selectedDay={selectedDay}
                onSelectDay={setSelectedDay}
                pendingReminderActivityIds={pendingReminderActivityIds}
              />
            )}
            {view === "week" && (
              <WeekView
                days={calendarDays}
                activities={activities}
                selectedDay={selectedDay}
                onSelectDay={setSelectedDay}
                pendingReminderActivityIds={pendingReminderActivityIds}
              />
            )}
            {view === "day" && (
              <DayView
                day={currentDate}
                activities={activities}
                pendingReminderActivityIds={pendingReminderActivityIds}
              />
            )}
          </div>

          {selectedDay && view !== "day" && (
            <div className="w-80 border-l overflow-auto flex-shrink-0">
              <div className="p-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2
                    className="text-sm font-semibold"
                    data-testid="text-selected-day"
                  >
                    {format(selectedDay, "EEEE, MMM d")}
                  </h2>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setSelectedDay(null)}
                    aria-label="Close day panel"
                    data-testid="button-close-panel"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
                {selectedDayActivities.length === 0 ? (
                  <p
                    className="text-xs text-muted-foreground"
                    data-testid="text-no-activities"
                  >
                    No activities for this day.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedDayActivities.map((a) => (
                      <ActivityItem
                        key={a.id}
                        activity={a}
                        hasReminder={pendingReminderActivityIds.has(a.id)}
                        reminders={reminders}
                        onDismiss={(id) => dismissMutation.mutate(id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MonthView({
  days,
  currentDate,
  activities,
  selectedDay,
  onSelectDay,
  pendingReminderActivityIds,
}: {
  days: Date[];
  currentDate: Date;
  activities: Activity[];
  selectedDay: Date | null;
  onSelectDay: (d: Date) => void;
  pendingReminderActivityIds: Set<number>;
}) {
  return (
    <div className="grid grid-cols-7 gap-px bg-border rounded-md overflow-hidden">
      {WEEKDAYS.map((wd) => (
        <div
          key={wd}
          className="bg-muted/50 px-2 py-1.5 text-xs font-medium text-muted-foreground text-center"
        >
          {wd}
        </div>
      ))}
      {days.map((day) => {
        const dayActivities = getActivitiesForDay(activities, day);
        const inMonth = isSameMonth(day, currentDate);
        const today = isToday(day);
        const selected = selectedDay && isSameDay(day, selectedDay);
        const hasReminder = dayActivities.some((a) =>
          pendingReminderActivityIds.has(a.id)
        );

        return (
          <button
            key={day.toISOString()}
            className={`
              relative bg-background p-1.5 min-h-[80px] text-left transition-colors
              cursor-pointer
              ${!inMonth ? "opacity-40" : ""}
              ${selected ? "ring-2 ring-primary ring-inset" : ""}
            `}
            onClick={() => onSelectDay(day)}
            data-testid={`button-day-${format(day, "yyyy-MM-dd")}`}
          >
            <div className="flex items-center justify-between gap-1">
              <span
                className={`
                  text-xs font-medium inline-flex items-center justify-center
                  ${today ? "bg-primary text-primary-foreground rounded-full w-6 h-6" : ""}
                `}
                data-testid={`text-day-number-${format(day, "yyyy-MM-dd")}`}
              >
                {format(day, "d")}
              </span>
              {hasReminder && (
                <Bell
                  className="h-3 w-3 text-amber-500"
                  data-testid={`icon-reminder-${format(day, "yyyy-MM-dd")}`}
                />
              )}
            </div>
            {dayActivities.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-0.5">
                {dayActivities.slice(0, 3).map((a) => {
                  const color = getTypeColor(a.activityType);
                  return (
                    <span
                      key={a.id}
                      className={`w-1.5 h-1.5 rounded-full ${color.dot}`}
                      data-testid={`dot-activity-${a.id}`}
                    />
                  );
                })}
                {dayActivities.length > 3 && (
                  <span className="text-[10px] text-muted-foreground leading-none">
                    +{dayActivities.length - 3}
                  </span>
                )}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

function WeekView({
  days,
  activities,
  selectedDay,
  onSelectDay,
  pendingReminderActivityIds,
}: {
  days: Date[];
  activities: Activity[];
  selectedDay: Date | null;
  onSelectDay: (d: Date) => void;
  pendingReminderActivityIds: Set<number>;
}) {
  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-[60px_repeat(7,1fr)] gap-px bg-border rounded-md overflow-hidden">
        <div className="bg-muted/50 p-1" />
        {days.map((day) => {
          const today = isToday(day);
          const selected = selectedDay && isSameDay(day, selectedDay);
          return (
            <button
              key={day.toISOString()}
              className={`
                bg-muted/50 p-2 text-center cursor-pointer
                ${selected ? "ring-2 ring-primary ring-inset" : ""}
              `}
              onClick={() => onSelectDay(day)}
              data-testid={`button-weekday-${format(day, "yyyy-MM-dd")}`}
            >
              <div className="text-xs text-muted-foreground">
                {format(day, "EEE")}
              </div>
              <div
                className={`
                  text-sm font-medium mt-0.5 inline-flex items-center justify-center
                  ${today ? "bg-primary text-primary-foreground rounded-full w-7 h-7" : ""}
                `}
              >
                {format(day, "d")}
              </div>
            </button>
          );
        })}

        {HOURS.map((hour) => (
          <WeekHourRow
            key={hour}
            hour={hour}
            days={days}
            activities={activities}
            pendingReminderActivityIds={pendingReminderActivityIds}
            onSelectDay={onSelectDay}
          />
        ))}
      </div>
    </div>
  );
}

function WeekHourRow({
  hour,
  days,
  activities,
  pendingReminderActivityIds,
  onSelectDay,
}: {
  hour: number;
  days: Date[];
  activities: Activity[];
  pendingReminderActivityIds: Set<number>;
  onSelectDay: (d: Date) => void;
}) {
  return (
    <>
      <div className="bg-background px-2 py-1 text-[10px] text-muted-foreground text-right border-t border-border">
        {format(setHours(new Date(), hour), "ha")}
      </div>
      {days.map((day) => {
        const dayActivities = getActivitiesForDay(activities, day).filter(
          (a) => getActivityHour(a) === hour
        );
        return (
          <div
            key={`${day.toISOString()}-${hour}`}
            className="bg-background border-t border-border min-h-[40px] p-0.5 cursor-pointer"
            onClick={() => onSelectDay(day)}
            data-testid={`cell-week-${format(day, "yyyy-MM-dd")}-${hour}`}
          >
            {dayActivities.map((a) => {
              const color = getTypeColor(a.activityType);
              return (
                <div
                  key={a.id}
                  className={`${color.bg} ${color.text} rounded px-1 py-0.5 text-[10px] truncate mb-0.5 flex items-center gap-0.5`}
                  data-testid={`event-week-${a.id}`}
                >
                  <ActivityIcon type={a.activityType} className="h-2.5 w-2.5 shrink-0" />
                  <span className="truncate">{a.subject}</span>
                  {pendingReminderActivityIds.has(a.id) && (
                    <Bell className="h-2.5 w-2.5 text-amber-500 shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </>
  );
}

function DayView({
  day,
  activities,
  pendingReminderActivityIds,
}: {
  day: Date;
  activities: Activity[];
  pendingReminderActivityIds: Set<number>;
}) {
  const dayActivities = getActivitiesForDay(activities, day);

  return (
    <div className="rounded-md border overflow-hidden">
      <div className="bg-muted/50 p-3 flex items-center gap-2">
        <span
          className={`
            text-lg font-semibold inline-flex items-center justify-center
            ${isToday(day) ? "bg-primary text-primary-foreground rounded-full w-9 h-9" : ""}
          `}
        >
          {format(day, "d")}
        </span>
        <span className="text-sm text-muted-foreground">
          {format(day, "EEEE, MMMM yyyy")}
        </span>
      </div>
      {HOURS.map((hour) => {
        const hourActivities = dayActivities.filter(
          (a) => getActivityHour(a) === hour
        );
        return (
          <div
            key={hour}
            className="flex border-t border-border min-h-[48px]"
            data-testid={`row-day-hour-${hour}`}
          >
            <div className="w-16 shrink-0 px-2 py-1 text-xs text-muted-foreground text-right flex items-start justify-end">
              {format(setHours(new Date(), hour), "h a")}
            </div>
            <div className="flex-1 p-1 space-y-1">
              {hourActivities.map((a) => {
                const color = getTypeColor(a.activityType);
                return (
                  <div
                    key={a.id}
                    className={`${color.bg} ${color.text} rounded px-2 py-1 text-xs flex items-center gap-1.5`}
                    data-testid={`event-day-${a.id}`}
                  >
                    <ActivityIcon type={a.activityType} className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-medium truncate">{a.subject}</span>
                    {pendingReminderActivityIds.has(a.id) && (
                      <Bell className="h-3 w-3 text-amber-500 shrink-0 ml-auto" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ActivityItem({
  activity,
  hasReminder,
  reminders,
  onDismiss,
}: {
  activity: Activity;
  hasReminder: boolean;
  reminders: Reminder[];
  onDismiss: (id: number) => void;
}) {
  const color = getTypeColor(activity.activityType);
  const reminder = reminders.find((r) => r.activityId === activity.id);
  const time = getActivityDate(activity)
    ? format(getActivityDate(activity)!, "h:mm a")
    : "";

  return (
    <Card data-testid={`card-calendar-activity-${activity.id}`}>
      <CardContent className="p-3">
        <div className="flex items-start gap-2">
          <div className={`mt-0.5 ${color.text}`}>
            <ActivityIcon type={activity.activityType} className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="text-sm font-medium truncate"
                data-testid={`text-activity-subject-${activity.id}`}
              >
                {activity.subject || "(No subject)"}
              </span>
              <Badge variant="secondary" className={`${color.bg} ${color.text}`}>
                {activity.activityType}
              </Badge>
            </div>
            {time && (
              <p className="text-xs text-muted-foreground mt-0.5">{time}</p>
            )}
            {activity.notes && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                {activity.notes}
              </p>
            )}
            {hasReminder && reminder && (
              <div className="flex items-center gap-1 mt-1.5">
                <Bell className="h-3 w-3 text-amber-500" />
                <span className="text-[10px] text-amber-600 dark:text-amber-400">
                  Reminder pending
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-5 w-5 ml-auto"
                  onClick={() => onDismiss(reminder.id)}
                  aria-label="Dismiss reminder"
                  data-testid={`button-dismiss-reminder-${reminder.id}`}
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
