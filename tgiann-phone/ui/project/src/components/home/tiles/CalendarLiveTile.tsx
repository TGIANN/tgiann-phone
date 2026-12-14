import { CalendarDateFace } from "@/components/notif/CalendarDateGlyph";
import { useCalendarLocale, useDayStart } from "@/components/home/widgets/calendarModel";

interface CalendarLiveTileProps {
  weekdayColor: string;
  dayColor: string;
}

/** Calendar app icon face showing today's weekday and date in the phone language; rolls over at midnight. The icon shell paints the background. */
export default function CalendarLiveTile({ weekdayColor, dayColor }: CalendarLiveTileProps) {
  const day = useDayStart();
  const { locale } = useCalendarLocale();
  return <CalendarDateFace ms={day} locale={locale} weekdayColor={weekdayColor} dayColor={dayColor} />;
}
