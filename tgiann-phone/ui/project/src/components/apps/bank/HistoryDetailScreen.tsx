import { useStreamerHides } from "@/lib/streamer";
import { useMemo } from "react";
import { Settings } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setHistoryDetail } from "@/store/bankSlice";
import { useLang } from "@/hooks/useLang";
import { formatBankMoney, formatIban, maskIban } from "@/lib/bankFormat";
import { channelText, historyChannelName, historyText } from "@/lib/bankHistory";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import HistoryDetailRow from "@/components/apps/bank/HistoryDetailRow";
import { HISTORY_ROW } from "@/components/apps/bank/historyMeta";
import { CHANNEL_ICONS } from "@/components/apps/bank/channelIcons";
import { SettingsCard, SettingsGroup } from "@/components/apps/bank/settingsParts";
import { useSelectedAccount } from "@/components/apps/bank/useBank";
import { BANK } from "@/components/apps/bank/bankIcons";
import type { BankHistory } from "@/types/bank";

function toDate(timestamp: BankHistory["timestamp"]): Date {
  return typeof timestamp === "number" ? new Date(timestamp < 1e12 ? timestamp * 1000 : timestamp) : new Date(timestamp);
}

/** Receipt of one movement: amount hero, then who / which account / where, then fees, balance and the transaction number. */
export default function HistoryDetailScreen({ row }: { row: BankHistory }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const code = useAppSelector((s) => s.lang.current);
  const myCitizenId = useAppSelector((s) => s.bank.citizenid);
  const channels = useAppSelector((s) => s.bank.historyChannels);
  const account = useSelectedAccount();

  const meta = HISTORY_ROW[row.type] ?? HISTORY_ROW.outcome;
  const channelName = historyChannelName(row);
  const channel = channels[channelName];
  const ChannelIcon = CHANNEL_ICONS[channel?.icon ?? channelName] ?? Settings;
  const channelLabel = channelText(channel, channelName, code);
  const name = historyText(row, "name", code);
  const note = historyText(row, "note", code);
  const byPlayer = Boolean(row.actor) || channelName === "atm" || channelName === "transfer";
  const counterpart = row.targetName || (byPlayer ? "" : name);
  const streamerBank = useStreamerHides("bank");
  const showBalance = account?.hideBalance !== true && !streamerBank && typeof row.balance === "number";

  const dateText = useMemo(() => {
    const date = toDate(row.timestamp);
    if (Number.isNaN(date.getTime())) return "";
    const locale = code ?? undefined;
    const day = date.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const time = date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
    return `${day} · ${time}`;
  }, [row.timestamp, code]);

  return (
    <BankScreen title={lang("UI_BANK_DETAIL_TITLE")} onBack={() => dispatch(setHistoryDetail(null))}>
      {(onScroll) => (
        <div onScroll={onScroll} className="ph-scroll absolute inset-0 overflow-y-auto px-[calc(var(--u)*16)] pb-[calc(var(--u)*48)]" style={{ paddingTop: `calc(var(--u) * ${SUB_SCREEN_TOP + 12})` }}>
          <div className="flex flex-col items-center gap-[calc(var(--u)*8)] pb-[calc(var(--u)*24)] text-center">
            <span className="flex size-[calc(var(--u)*60)] items-center justify-center rounded-full" style={{ background: `${meta.color}1f`, color: meta.color }}>
              <meta.icon className="size-[calc(var(--u)*28)]" strokeWidth={2.2} />
            </span>
            <p className="mt-[calc(var(--u)*6)] text-[calc(var(--u)*14)] leading-none" style={{ color: BANK.text50 }}>
              {lang(meta.langKey)}
            </p>
            <p className="text-[calc(var(--u)*36)] leading-none font-bold tracking-[-0.02em] tabular-nums">
              <span style={{ color: meta.color }}>{meta.positive ? "+" : "-"}</span>
              <span className="text-white">{formatBankMoney(Math.abs(row.amount))}</span>
            </p>
            <p className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] first-letter:uppercase" style={{ color: BANK.text70 }}>
              {dateText}
            </p>
          </div>

          <div className="flex flex-col gap-[calc(var(--u)*22)]">
            <SettingsGroup title={lang("UI_BANK_DETAIL_DETAILS")}>
              <SettingsCard>
                {account && <HistoryDetailRow label={lang("UI_BANK_DETAIL_ACCOUNT")} value={account.name || maskIban(account.iban)} sub={account.name ? maskIban(account.iban) : undefined} />}
                {(counterpart || row.targetIban) && (
                  <HistoryDetailRow
                    label={lang(meta.positive ? "UI_BANK_DETAIL_FROM" : "UI_BANK_DETAIL_TO")}
                    value={counterpart || maskIban(row.targetIban ?? "")}
                    sub={counterpart && row.targetIban ? maskIban(row.targetIban) : undefined}
                    copy={row.targetIban ? formatIban(row.targetIban) : undefined}
                  />
                )}
                {byPlayer && name && <HistoryDetailRow label={lang("UI_BANK_DETAIL_BY")} value={row.actor && row.actor === myCitizenId ? `${name} (${lang("UI_BANK_DETAIL_YOU")})` : name} />}
                <HistoryDetailRow
                  label={lang("UI_BANK_DETAIL_CHANNEL")}
                  divider={Boolean(note)}
                  value={
                    <span className="flex items-center justify-end gap-[calc(var(--u)*6)]">
                      <ChannelIcon className="size-[calc(var(--u)*14)] shrink-0" strokeWidth={2.2} style={{ color: channel?.color ?? BANK.text70 }} />
                      <span className="truncate">{channelName === "atm" && row.location ? `${channelLabel} · ${row.location}` : channelLabel}</span>
                    </span>
                  }
                />
                {note && <HistoryDetailRow label={lang("UI_BANK_DETAIL_NOTE")} value={note} multiline divider={false} />}
              </SettingsCard>
            </SettingsGroup>

            <SettingsGroup title={lang("UI_BANK_DETAIL_SUMMARY")}>
              <SettingsCard>
                {Boolean(row.fee) && <HistoryDetailRow label={lang("UI_BANK_DETAIL_FEE")} value={formatBankMoney(row.fee ?? 0)} />}
                {showBalance && <HistoryDetailRow label={lang("UI_BANK_DETAIL_BALANCE_AFTER")} value={formatBankMoney(row.balance ?? 0)} />}
                <HistoryDetailRow label={lang("UI_BANK_DETAIL_STATUS")} value={lang("UI_BANK_DETAIL_COMPLETED")} valueColor={BANK.green} />
                <HistoryDetailRow label={lang("UI_BANK_DETAIL_ID")} value={`#${row.id}`} copy={String(row.id)} divider={false} />
              </SettingsCard>
            </SettingsGroup>
          </div>
        </div>
      )}
    </BankScreen>
  );
}
