import { LOCK_WIDGETS } from "@/lib/lockWidgets";
import { LOCK_WIDGET_VIEWS } from "@/components/lock/widgets/lockWidgetRegistry";

/** The inline widget beside the date, or nothing. */
export default function InlineLockWidget({ id }: { id: string | null }) {
  const View = id && LOCK_WIDGETS[id]?.inline ? LOCK_WIDGET_VIEWS[id] : undefined;
  if (!View) return null;
  return <View size="inline" />;
}
