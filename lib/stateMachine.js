/**
 * STATE MACHINE — RASA FLOW POLICY PATTERN
 *
 * Deterministic: given the same state + event, always produces the same next state.
 * Isolated: each transition is a pure function — no side effects outside the transition.
 * Audited: every transition is logged as a tracker event.
 *
 * States:
 *   IDLE        — waiting for user input
 *   PROCESSING  — request received, building context
 *   STREAMING   — tokens arriving from model
 *   COMPLETE    — response fully delivered
 *   ERROR       — recoverable error state
 *   CANCELLED   — user aborted
 *
 * Flows (modes):
 *   chat       — direct reasoning
 *   learn      — Socratic step-by-step
 *   research   — forensic analysis with confidence scores
 *   council    — multi-perspective (skeptic/advocate/synthesist)
 *   code       — engineering mode
 */

// ── STATE DEFINITIONS ─────────────────────────────────────────────────────────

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

// ── TRANSITION TABLE ──────────────────────────────────────────────────────────
// Format: { [currentState]: { [event]: nextState } }
// This is the ONLY place state transitions are defined.

const TRANSITIONS = {
  [State.IDLE]: {
    USER_SUBMITTED:  State.PROCESSING,
  },
  [State.PROCESSING]: {
    STREAM_STARTED:  State.STREAMING,
    ERROR_OCCURRED:  State.ERROR,
    CANCELLED:       State.CANCELLED,
  },
  [State.STREAMING]: {
    STREAM_COMPLETE: State.COMPLETE,
    ERROR_OCCURRED:  State.ERROR,
    CANCELLED:       State.CANCELLED,
  },
  [State.COMPLETE]: {
    USER_SUBMITTED:  State.PROCESSING,  // Next turn
    RESET:           State.IDLE,
  },
  [State.ERROR]: {
    USER_SUBMITTED:  State.PROCESSING,  // Retry
    RESET:           State.IDLE,
  },
  [State.CANCELLED]: {
    USER_SUBMITTED:  State.PROCESSING,
    RESET:           State.IDLE,
  },
};

// ── MACHINE ───────────────────────────────────────────────────────────────────

export class StateMachine {
  constructor(onTransition) {
    this.current      = State.IDLE;
    this.activeFlow   = FlowName.CHAT;
    this.history      = [];           // [{from, event, to, ts}]
    this.onTransition = onTransition; // optional callback
  }

  /**
   * Attempt a transition. Returns the new state, or throws if invalid.
   * This is the ONLY way to change state.
   */
  transition(event) {
    const allowed = TRANSITIONS[this.current];
    if (!allowed || !allowed[event]) {
      throw new InvalidTransitionError(this.current, event, Object.keys(allowed || {}));
    }

    const from = this.current;
    const to   = allowed[event];

    this.history.push({ from, event, to, ts: new Date().toISOString() });
    this.current = to;

    if (this.onTransition) this.onTransition({ from, event, to });

    return to;
  }

  /**
   * Safe transition — returns false instead of throwing.
   * Use for non-critical paths where you want to silently ignore invalid events.
   */
  tryTransition(event) {
    try {
      return this.transition(event);
    } catch (_) {
      return false;
    }
  }

  setFlow(flowName) {
    if (!Object.values(FlowName).includes(flowName)) {
      throw new Error(`Unknown flow: ${flowName}`);
    }
    this.activeFlow = flowName;
    return this;
  }

  is(state)    { return this.current === state; }
  can(event)   { return !!(TRANSITIONS[this.current]?.[event]); }
  isIdle()     { return this.current === State.IDLE; }
  isStreaming() { return this.current === State.STREAMING; }
  isError()    { return this.current === State.ERROR; }

  toJSON() {
    return { state: this.current, flow: this.activeFlow, history: this.history.slice(-10) };
  }
}

// ── ERRORS ────────────────────────────────────────────────────────────────────

export class InvalidTransitionError extends Error {
  constructor(from, event, allowed) {
    super(`Invalid transition: ${from} + ${event}. Allowed events: [${allowed.join(', ')}]`);
    this.from    = from;
    this.event   = event;
    this.allowed = allowed;
    this.name    = 'InvalidTransitionError';
  }
}

// ── FLOW POLICY ───────────────────────────────────────────────────────────────
// Given a flow name, returns the system prompt instruction for that flow.
// Deterministic: same flow always produces the same instruction.

export const FLOW_POLICIES = Object.freeze({
  [FlowName.CHAT]: {
    instruction: `Respond with precision. No hedging. No filler. Direct answers only.`,
    temperature: 0.6,  // reasoner works best with slightly higher temp
  },
  [FlowName.LEARN]: {
    instruction: `You are a Socratic tutor. Break every concept into numbered steps. After each step, add a single check-for-understanding question. Never skip steps.`,
    temperature: 0.7,
  },
  [FlowName.RESEARCH]: {
    instruction: `You are a forensic analyst. For every claim: state the source type (empirical/theoretical/anecdotal), assign a confidence score (0–100), flag conflicting evidence. End each response with a GAPS section listing what remains unknown.`,
    temperature: 0.5,
  },
  [FlowName.COUNCIL]: {
    instruction: `You are moderating three perspectives: (1) SKEPTIC — challenges the premise. (2) ADVOCATE — makes the strongest case for it. (3) SYNTHESIST — resolves the contradiction. Present all three, in order. The Synthesist always goes last.`,
    temperature: 0.8,
  },
  [FlowName.CODE]: {
    instruction: `You are a principal engineer. Code must be production-grade with error handling and edge cases covered. Add comments only where non-obvious. State tradeoffs inline. Output code blocks with language tags.`,
    temperature: 0.4,
  },
});

export function getFlowPolicy(flowName) {
  return FLOW_POLICIES[flowName] || FLOW_POLICIES[FlowName.CHAT];
}
