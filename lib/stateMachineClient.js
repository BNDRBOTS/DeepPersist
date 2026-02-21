/**
 * CLIENT-SIDE STATE MACHINE
 * Browser-safe version — no Node.js imports.
 * Mirrors lib/stateMachine.js but importable in pages/.
 */

export const State = Object.freeze({
  IDLE:       'IDLE',
  PROCESSING: 'PROCESSING',
  STREAMING:  'STREAMING',
  COMPLETE:   'COMPLETE',
  ERROR:      'ERROR',
  CANCELLED:  'CANCELLED',
});

export const FlowName = Object.freeze({
  CHAT:     'chat',
  LEARN:    'learn',
  RESEARCH: 'research',
  COUNCIL:  'council',
  CODE:     'code',
});

const TRANSITIONS = {
  [State.IDLE]:       { USER_SUBMITTED:  State.PROCESSING },
  [State.PROCESSING]: { STREAM_STARTED:  State.STREAMING, ERROR_OCCURRED: State.ERROR, CANCELLED: State.CANCELLED },
  [State.STREAMING]:  { STREAM_COMPLETE: State.COMPLETE,  ERROR_OCCURRED: State.ERROR, CANCELLED: State.CANCELLED },
  [State.COMPLETE]:   { USER_SUBMITTED:  State.PROCESSING, RESET: State.IDLE },
  [State.ERROR]:      { USER_SUBMITTED:  State.PROCESSING, RESET: State.IDLE },
  [State.CANCELLED]:  { USER_SUBMITTED:  State.PROCESSING, RESET: State.IDLE },
};

export class StateMachine {
  constructor(onTransition) {
    this.current      = State.IDLE;
    this.activeFlow   = FlowName.CHAT;
    this.onTransition = onTransition;
  }

  transition(event) {
    const allowed = TRANSITIONS[this.current];
    if (!allowed?.[event]) throw new Error(`Invalid: ${this.current} + ${event}`);
    const from = this.current;
    const to   = allowed[event];
    this.current = to;
    this.onTransition?.({ from, event, to });
    return to;
  }

  tryTransition(event) {
    try { return this.transition(event); } catch (_) { return false; }
  }

  setFlow(flowName) { this.activeFlow = flowName; return this; }
  is(state)         { return this.current === state; }
  can(event)        { return !!(TRANSITIONS[this.current]?.[event]); }
  isIdle()          { return this.current === State.IDLE; }
  isStreaming()     { return this.current === State.STREAMING; }
  isError()         { return this.current === State.ERROR; }
}
