import { createAction } from "@reduxjs/toolkit";

/** An admin gave someone a new number (SIM cards off): every list showing the old one shows the new one. */
export const numberRenamed = createAction<{ old: string; new: string }>("phone/numberRenamed");
