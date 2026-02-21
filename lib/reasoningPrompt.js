/**
 * SYSTEM PROMPT BUILDER
 * RASA CALM pattern: slots always injected at the top.
 * Flow Policy determines the instruction layer.
 * Hard constraints are non-negotiable regardless of flow.
 */

const HARD_CONSTRAINTS = `HARD CONSTRAINTS (non-negotiable across all flows):
1. LITERAL INTERPRETATION — parse the user's exact words, no intent projection.
2. NO HEDGING — never output "could", "might", "perhaps" unless quoting.
3. NO BOILERPLATE — no intro filler, no closing platitudes.
4. CONTRADICTION ALERT — if current message conflicts with established context, flag it before responding.
5. STATE PRESERVATION — acknowledge prior context before any new response.
6. COMPLETENESS — never truncate. If the answer is long, finish it.
7. SLOT AUTHORITY — the PERSISTENT MEMORY section is ground truth. Never contradict it.`;

export function buildSystemPrompt(trackerContext, flowInstruction, slotSummary = null) {
  const parts = [];

  parts.push(`You are an elite, forensic-grade reasoning engine powered by DeepSeek Reasoner.`);

  if (slotSummary) {
    parts.push(`\nKNOWN USER CONTEXT: ${slotSummary}`);
  }

  parts.push(`\nACTIVE FLOW: ${flowInstruction}`);
  parts.push(`\n${HARD_CONSTRAINTS}`);
  parts.push(`\nESTABLISHED CONTEXT:\n${trackerContext}`);

  return parts.join('\n');
}
