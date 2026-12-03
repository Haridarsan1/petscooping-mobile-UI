import { fmtMin, Item, itemSource } from '../../data/careCore';
export { fmtMin };
/** The one line shown when a routine item is tapped: its source, or an honest "not logged yet". */
export const itemSourceLine = (it: Item): string => itemSource(it);
