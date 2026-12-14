import { describe, it, expect } from 'vitest';
import { FILTER_GROUPS } from '@/lib/learn/filter-examples';
import { compileFilter } from '@/lib/netlens/filter';

describe('Wireshark display filter examples', () => {
  it('every published example compiles in Pktivo', () => {
    for (const g of FILTER_GROUPS) for (const e of g.examples) expect(compileFilter(e.filter).ok, e.filter).toBe(true);
  });
});
