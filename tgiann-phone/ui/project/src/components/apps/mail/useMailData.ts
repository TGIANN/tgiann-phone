import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useIsAppPreview } from "@/lib/appPreview";
import { mailListKey } from "@/store/mailSlice";
import type { MailBoot, MailFolder, MailListState } from "@/types/mail";
import { loadMailBoot, loadMailList } from "@/components/apps/mail/mailActions";

export const DEFAULT_MAX_ATTACHMENTS = 4;
export const DEFAULT_MAX_MESSAGE = 2000;

/** Boot payload (accounts, active address, limits), fetched once per open and after a stale mark. */
export function useMailBoot(): MailBoot | null {
  const dispatch = useAppDispatch();
  const preview = useIsAppPreview();
  const boot = useAppSelector((s) => s.mail.boot);
  const failed = useAppSelector((s) => s.mail.bootError);

  useEffect(() => {
    if (boot || failed || preview) return;
    loadMailBoot(dispatch);
  }, [boot, failed, preview, dispatch]);

  return boot;
}

export function useMailLimits() {
  const boot = useAppSelector((s) => s.mail.boot);
  return {
    maxAttachments: boot?.maxAttachments ?? DEFAULT_MAX_ATTACHMENTS,
    maxMessage: boot?.maxMessageLength ?? DEFAULT_MAX_MESSAGE,
    trash: boot?.deleteToTrash !== false,
    canAddAccount: boot?.allowExtraAccounts !== false && (boot?.accounts.filter((a) => !a.primary).length ?? 0) < (boot?.maxExtraAccounts ?? 5),
  };
}

/** Pages of one folder (and search query) of an address; loads the first page when missing or stale. */
export function useMailList(address: string | null, folder: MailFolder, query: string): { list: MailListState | undefined; loadMore: () => void; retry: () => void } {
  const dispatch = useAppDispatch();
  const preview = useIsAppPreview();
  const key = address ? mailListKey(address, folder, query) : "";
  const list = useAppSelector((s) => (key ? s.mail.lists[key] : undefined));
  const needsLoad = !list || list.stale;

  useEffect(() => {
    if (!address || preview || !needsLoad) return;
    loadMailList(dispatch, { address, folder, query, offset: 0 });
  }, [address, folder, query, preview, needsLoad, dispatch]);

  const loadMore = () => {
    if (!address || !list?.hasMore || list.status === "loading") return;
    loadMailList(dispatch, { address, folder, query, offset: list.items.length });
  };
  const retry = () => {
    if (address) loadMailList(dispatch, { address, folder, query, offset: 0 });
  };
  return { list, loadMore, retry };
}
