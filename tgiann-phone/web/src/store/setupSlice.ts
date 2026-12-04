import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type SetupStepId = "hello" | "appearance" | "account" | "number" | "passcode" | "tgiface" | "tgiAvatar" | "pet" | "wallpaper" | "preferences" | "finish";

export type AccountMode = "register" | "login";

/** "new": account made (or signed in) mid-setup, the wizard goes on. "restored": signed in to a finished account, straight to the welcome back screen. */
export type SetupAccount = "none" | "new" | "restored";

export interface SetupState {
  active: boolean;
  step: SetupStepId;
  /** 1 = push (forward), -1 = pop (back). */
  direction: 1 | -1;
  accountMode: AccountMode;
  /** Local part only; the domain comes from config. */
  email: string;
  password: string;
  /** Repeat password, register mode only. */
  passwordConfirm: string;
  account: SetupAccount;
  /** Reopened after the account step: the wizard starts at the number step. */
  resumed: boolean;
  /** Passcode picked in the wizard, sent with setupComplete. */
  pin: string | null;
}

const initialState: SetupState = {
  active: false,
  step: "hello",
  direction: 1,
  accountMode: "register",
  email: "",
  password: "",
  passwordConfirm: "",
  account: "none",
  resumed: false,
  pin: null,
};

const slice = createSlice({
  name: "setup",
  initialState,
  reducers: {
    startSetup: () => ({ ...initialState, active: true }),
    resumeSetup: (s) => {
      if (s.active && s.account !== "none") return;
      return { ...initialState, active: true, step: "number" as const, account: "new" as const, resumed: true };
    },
    finishSetup: () => initialState,
    goToStep: (s, a: PayloadAction<{ step: SetupStepId; direction: 1 | -1 }>) => {
      s.step = a.payload.step;
      s.direction = a.payload.direction;
    },
    setAccountMode: (s, a: PayloadAction<AccountMode>) => {
      if (s.accountMode !== a.payload) s.passwordConfirm = "";
      s.accountMode = a.payload;
    },
    setEmail: (s, a: PayloadAction<string>) => {
      s.email = a.payload;
    },
    setPassword: (s, a: PayloadAction<string>) => {
      s.password = a.payload;
    },
    setPasswordConfirm: (s, a: PayloadAction<string>) => {
      s.passwordConfirm = a.payload;
    },
    setSetupAccount: (s, a: PayloadAction<SetupAccount>) => {
      s.account = a.payload;
      s.password = "";
      s.passwordConfirm = "";
    },
    setSetupPin: (s, a: PayloadAction<string | null>) => {
      s.pin = a.payload;
    },
  },
});

export const { startSetup, resumeSetup, finishSetup, goToStep, setAccountMode, setEmail, setPassword, setPasswordConfirm, setSetupAccount, setSetupPin } = slice.actions;
export default slice.reducer;
