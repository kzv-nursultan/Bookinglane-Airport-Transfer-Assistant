/**
 * This agent's own screens. Each entry is a `ComponentContract` that `RenderSurface` offers
 * beside the platform's builtin components; the platform derives the schema, validation and text
 * fallback from it. A contract named like a builtin replaces that builtin.
 *
 * To add a screen, write its contract in its own file in this folder, import it here and register
 * it under its `component` name. Register the React component under the same name in
 * `agent-dev-client/src/app/agent/surfaces/index.ts`, plus one for each child node name of your own
 * that the contract's `compose` emits; platform nodes such as `Column` need none. `purpose` and each
 * `PropSpec.description` are read by the model as written.
 */
import type { ComponentContract } from '../../vendor/agentplace-a2ui/contract-schema.ts';
import { INQUIRY_SUMMARY } from './inquiry-summary.ts';
import { VEHICLE_RECOMMENDATION } from './vehicle-recommendation.ts';

export const AGENT_SURFACE_CONTRACTS: Record<string, ComponentContract> = {
  [INQUIRY_SUMMARY.component]: INQUIRY_SUMMARY,
  [VEHICLE_RECOMMENDATION.component]: VEHICLE_RECOMMENDATION,
};
