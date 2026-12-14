import type { AppDispatch, RootState } from "@/app/store";
import type { PhoneCallParticipantState, PhoneCallView } from "@/types/phone";
import { setCallMinimized, setCallState, showCameraNotice } from "@/store/activeCallSlice";
import { startVideo } from "@/lib/videoCall";
import { removeActivity, setActivityProgress, startActivity } from "@/store/pulseActivitySlice";
import { setRecordingSince } from "@/store/voiceSlice";
import { setFlightMode, setDoNotDisturb } from "@/store/settingsSlice";
import { flashSilent } from "@/lib/pulseSilent";
import { startTimer } from "@/components/apps/clock/clockActions";

const ME = "5551230142";

const mockCall = (status: PhoneCallView["status"]): PhoneCallView => ({
  id: 9001,
  status,
  me: ME,
  direction: "incoming",
  startedAt: Date.now(),
  participants: [
    { number: "5559871234", state: status === "active" ? "joined" : "ringing", muted: false, hold: false, speaker: false, video: false },
    { number: ME, state: status === "active" ? "joined" : "ringing", muted: false, hold: false, speaker: false, video: false },
  ],
});

const seat = (number: string, state: PhoneCallParticipantState) => ({ number, state, muted: false, hold: false, speaker: false, video: false });

/** Group call: two people talking, a third one being added. */
const mockGroupCall = (invitee: "ringing" | "declined" | "missed", mine: boolean): PhoneCallView => ({
  id: 9002,
  status: mine ? "ringing" : "active",
  owner: "5559871234",
  me: mine ? "5554440001" : ME,
  direction: "incoming",
  invite: mine ? { by: "5559871234", count: 2 } : undefined,
  startedAt: Date.now(),
  participants: [seat("5559871234", "joined"), seat(ME, "joined"), seat("5554440001", invitee)],
});

/** Video group call: the invitee answered and the others stream their cameras. */
const mockJoinedVideoCall = (): PhoneCallView => ({
  ...mockGroupCall("ringing", true),
  status: "active",
  invite: undefined,
  video: true,
  participants: [{ ...seat("5559871234", "joined"), video: true }, { ...seat(ME, "joined"), video: true }, seat("5554440001", "joined")],
});

/** Dev panel buttons for the TGI Pulse surfaces and status bar states. */
export const PULSE_DEV_ACTIONS: { label: string; run: (dispatch: AppDispatch, state: RootState) => void }[] = [
  {
    label: "Pulse: incoming call",
    run: (dispatch) => {
      dispatch(setCallState(mockCall("ringing")));
      dispatch(setCallMinimized(true));
    },
  },
  {
    label: "Pulse: minimized call",
    run: (dispatch) => {
      dispatch(setCallState(mockCall("active")));
      dispatch(setCallMinimized(true));
    },
  },
  { label: "Pulse: end call", run: (dispatch) => dispatch(setCallState(null)) },
  { label: "Call: group invite (incoming)", run: (dispatch) => dispatch(setCallState(mockGroupCall("ringing", true))) },
  { label: "Call: video invite (incoming)", run: (dispatch) => dispatch(setCallState({ ...mockGroupCall("ringing", true), video: true })) },
  {
    label: "Pulse: video invite",
    run: (dispatch) => {
      dispatch(setCallState({ ...mockGroupCall("ringing", true), video: true }));
      dispatch(setCallMinimized(true));
    },
  },
  {
    label: "Call: video invite answered",
    run: (dispatch) => {
      dispatch(setCallState(mockJoinedVideoCall()));
      dispatch(setCallMinimized(false));
      void startVideo().then((on) => {
        if (on) dispatch(showCameraNotice(Date.now()));
      });
    },
  },
  { label: "Call: group, adding someone", run: (dispatch) => dispatch(setCallState(mockGroupCall("ringing", false))) },
  { label: "Call: group, invite rang out", run: (dispatch) => dispatch(setCallState(mockGroupCall("missed", false))) },
  {
    label: "Pulse: voice memo",
    run: (dispatch) => {
      dispatch(setRecordingSince(Date.now()));
      dispatch(startActivity("voice", "voice"));
    },
  },
  {
    label: "Pulse: photo upload",
    run: (dispatch) => {
      const { payload } = dispatch(startActivity("photo", "camera"));
      dispatch(setActivityProgress({ id: payload.id, progress: 0.6 }));
    },
  },
  {
    label: "Pulse: clear activities",
    run: (dispatch, state) => {
      dispatch(setRecordingSince(null));
      state.pulseActivity.items.forEach((a) => dispatch(removeActivity(a.id)));
    },
  },
  { label: "Toggle flight", run: (dispatch, state) => dispatch(setFlightMode(!state.settings.flightMode)) },
  {
    label: "Toggle DND",
    run: (dispatch, state) => {
      dispatch(setDoNotDisturb(!state.settings.doNotDisturb));
      flashSilent(!state.settings.doNotDisturb);
    },
  },
  { label: "Pulse: running timer", run: () => startTimer(5 * 60) },
  { label: "Pulse: timer rings", run: () => startTimer(1) },
];
