import { SunMoon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setTheme, type PhoneTheme } from "@/store/settingsSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { RadioMark } from "@/components/apps/settings/parts";
import { usePageNav } from "@/components/setup/stepContext";
import SetupPage from "@/components/setup/SetupPage";
import ThemePreview from "@/components/setup/steps/ThemePreview";

const THEMES: { id: PhoneTheme; label: string }[] = [
  { id: "dark", label: "UI_SETUP_THEME_DARK" },
  { id: "light", label: "UI_SETUP_THEME_LIGHT" },
];

export default function AppearanceStep() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const { next } = usePageNav();
  const theme = useAppSelector((s) => s.settings.theme);

  return (
    <SetupPage
      icon={SunMoon}
      iconBg="#5e5ce6"
      title={lang("UI_SETUP_THEME")}
      subtitle={lang("UI_SETUP_THEME_SUB")}
      primary={{ label: lang("UI_SETUP_CONTINUE"), onPress: next }}
    >
      <div role="radiogroup" className="flex justify-center gap-[calc(var(--u)*44)] pt-[calc(var(--u)*12)]">
        {THEMES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={theme === id}
            onClick={() => dispatch(setTheme(id))}
            className="group flex cursor-pointer flex-col items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*20)] p-[calc(var(--u)*4)] outline-none transition-transform duration-150 active:scale-96"
          >
            <span className="transition-opacity duration-150 group-hover:opacity-85">
              <ThemePreview theme={id} />
            </span>
            <span className="text-[calc(var(--u)*15)] leading-none font-medium" style={{ color: t.text }}>
              {lang(label)}
            </span>
            <span className="flex size-[calc(var(--u)*22)] items-center justify-center">
              <RadioMark selected={theme === id} />
            </span>
          </button>
        ))}
      </div>
    </SetupPage>
  );
}
