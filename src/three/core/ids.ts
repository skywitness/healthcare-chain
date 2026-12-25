/**
 * Client-side copies of the segment / layer id lists. src/schemas/common.ts imports Zod at module level, so importing its
 * values would drag Zod into the browser bundle; only its types are used here, and the checks below fail the type-check
 * if the lists ever drift.
 */
import type { LayerId, SegmentId } from '../../schemas/common';

export const SEGMENT_IDS = [
  'research-tools',
  'drug-discovery',
  'biotech',
  'clinical-cro',
  'api-materials',
  'cdmo',
  'pharma',
  'generics-biosimilars',
  'medical-devices',
  'diagnostics-imaging',
  'distribution-pharmacy',
  'providers',
  'payers',
  'digital-health',
] as const satisfies readonly SegmentId[];

export const LAYER_IDS = ['explore', 'develop', 'medicines', 'devices', 'care'] as const satisfies readonly LayerId[];

/** Segment → layer (docs/SEGMENTS.md). */
export const SEGMENT_LAYER: Readonly<Record<SegmentId, LayerId>> = {
  'research-tools': 'explore',
  'drug-discovery': 'explore',
  'biotech': 'explore',
  'clinical-cro': 'develop',
  'api-materials': 'develop',
  'cdmo': 'develop',
  'pharma': 'medicines',
  'generics-biosimilars': 'medicines',
  'medical-devices': 'devices',
  'diagnostics-imaging': 'devices',
  'distribution-pharmacy': 'care',
  'providers': 'care',
  'payers': 'care',
  'digital-health': 'care',
};

type MissingSegment = Exclude<SegmentId, (typeof SEGMENT_IDS)[number]>;
type MissingLayer = Exclude<LayerId, (typeof LAYER_IDS)[number]>;
/** Compile-time completeness check (both must be `true`). */
export const IDS_COMPLETE: [MissingSegment] extends [never] ? ([MissingLayer] extends [never] ? true : never) : never = true;
