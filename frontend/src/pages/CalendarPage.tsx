import RecruiterCalendar from "@/components/RecruiterCalendar";

const CalendarPage = () => (
  <div className="space-y-4">
    <header>
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Calendar</h1>
      <p className="mt-1 text-sm text-slate-600">View maid and applicant interviews, and manage calendar events.</p>
    </header>
    <RecruiterCalendar size="large" />
  </div>
);

export default CalendarPage;
