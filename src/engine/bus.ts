// A tiny event bus. Systems announce things; the interface, audio and scene canvas listen.
// Simulation and tests simply never subscribe.
export type BusEvent =
  | { type: 'sound'; id: string }
  | { type: 'cue'; id: string }
  | { type: 'dawn' }
  | { type: 'feature'; k: string }
  | { type: 'ending'; id: string }
  | { type: 'death'; cause: string }
  | { type: 'journal'; id: string }
  | { type: 'item'; id: string; n: number }
  | { type: 'toast'; text: string }
  | { type: 'home' }
  | { type: 'changed' };

type Fn = (e: BusEvent) => void;
const subs: Fn[] = [];
export const on = (fn: Fn): void => { subs.push(fn); };
export const emit = (e: BusEvent): void => { for (const f of subs) f(e); };
