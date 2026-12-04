import { FaIcon } from "@/components/ui/FaIcon";
import { DEMO_ACTION_GROUPS } from "@/demo/demoActions";

const GREEN = "#32d17f";

/** Demo panel tab: screens that need a game event (setup, store, calls, admin panel...) on one click. */
export default function DemoTryList() {
  return (
    <div className="flex flex-col gap-[1.8vh]">
      {DEMO_ACTION_GROUPS.map((group) => (
        <section key={group.title} className="flex flex-col gap-[0.8vh]">
          <p className="px-[0.4vh] text-[1.15vh] font-semibold tracking-[0.06em] text-white/45 uppercase">{group.title}</p>
          <div className="flex flex-col gap-[0.6vh]">
            {group.actions.map((action) => (
              <button
                key={action.id}
                type="button"
                onClick={action.run}
                className="flex cursor-pointer items-center gap-[1.2vh] rounded-[1.4vh] bg-white/[0.04] px-[1.2vh] py-[1vh] text-left transition hover:bg-white/[0.09] active:scale-98"
              >
                <span className="flex size-[3.6vh] shrink-0 items-center justify-center rounded-[1vh] bg-white/[0.07]" style={{ color: GREEN }}>
                  <FaIcon icon={action.icon} className="size-[1.6vh]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[1.4vh] leading-[1.9vh] font-semibold text-white">{action.title}</span>
                  <span className="block truncate text-[1.2vh] leading-[1.6vh] text-white/55">{action.text}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
