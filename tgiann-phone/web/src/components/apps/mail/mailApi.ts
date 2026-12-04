import { fetchNui } from "@/lib/nui";
import type { Mail, MailBoot, MailFolder, MailListResult, MailResult } from "@/types/mail";
import { MOCK_MAIL } from "@/dev/mockMail";

const OK = { ok: true };

/** Mail NUI callbacks (shared contract with the Lua bridge); browser mode answers from the stateful mock. */
export const mailApi = {
  boot: () => fetchNui<MailBoot>("mailBoot", {}, { mockData: MOCK_MAIL?.boot(), mockDelay: 150 }),
  list: (p: { address: string; folder: MailFolder; offset: number; query?: string }) => fetchNui<MailListResult>("mailList", p, { mockData: MOCK_MAIL?.list(p), mockDelay: 250 }),
  get: (address: string, id: number) => fetchNui<Mail | null>("mailGet", { address, id }, { mockData: MOCK_MAIL?.get(address, id) ?? null, mockDelay: 150 }),
  send: (p: { from: string; to: string; subject: string; message: string; attachments?: string[]; replyTo?: number }) =>
    fetchNui<MailResult>("mailSend", p, { mockData: MOCK_MAIL?.send(p), mockDelay: 400 }),
  remove: (address: string, ids: number[]) => fetchNui<{ ok?: boolean }>("mailDelete", { address, ids }, { mockData: MOCK_MAIL?.remove(address, ids) ?? OK, mockDelay: 150 }),
  restore: (address: string, ids: number[]) => fetchNui<{ ok?: boolean }>("mailRestore", { address, ids }, { mockData: MOCK_MAIL?.restore(address, ids) ?? OK, mockDelay: 150 }),
  markRead: (address: string, ids: number[], read: boolean) => fetchNui<{ ok?: boolean }>("mailMarkRead", { address, ids, read }, { mockData: MOCK_MAIL?.markRead(address, ids, read) ?? OK, mockDelay: 100 }),
  action: (address: string, id: number, index: number) => fetchNui<{ ok?: boolean }>("mailAction", { address, id, index }, { mockData: OK, mockDelay: 300 }),
  create: (address: string, password: string) => fetchNui<MailResult>("mailAccountCreate", { address, password }, { mockData: MOCK_MAIL?.account("create", address, password), mockDelay: 400 }),
  login: (address: string, password: string) => fetchNui<MailResult>("mailAccountLogin", { address, password }, { mockData: MOCK_MAIL?.account("login", address, password), mockDelay: 400 }),
  logout: (address: string) => fetchNui<MailResult>("mailAccountLogout", { address }, { mockData: MOCK_MAIL?.account("logout", address), mockDelay: 200 }),
  setActive: (address: string) => fetchNui<MailResult>("mailSetActive", { address }, { mockData: MOCK_MAIL?.account("active", address), mockDelay: 100 }),
};
