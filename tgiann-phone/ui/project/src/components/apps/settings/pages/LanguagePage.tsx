import { fetchNui } from "@/lib/nui";
import { useAppSelector } from "@/app/hooks";
import { Card, RadioRow } from "@/components/apps/settings/parts";

export default function LanguagePage() {
  const available = useAppSelector((s) => s.lang.available);
  const current = useAppSelector((s) => s.lang.current);

  const pick = (code: string) => {
    fetchNui("setupChangeLanguage", { lang: code }).catch(() => {});
    fetchNui("updateSettings", { language: code }).catch(() => {});
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <Card>
        {available.map((code, index) => (
          <RadioRow
            key={code}
            label={code.toUpperCase()}
            selected={current === code}
            onPress={() => pick(code)}
            divider={index < available.length - 1}
          />
        ))}
      </Card>
    </div>
  );
}
