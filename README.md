# Bookinglane Frontend Handoff

**Live demo:** [https://9tx8mocried4.run.agentplace.io](https://9tx8mocried4.run.agentplace.io)

## Project

Bookinglane is an independent frontend-engineering demonstration of a conversational airport-transfer assistant inspired by Bookinglane. It helps a traveler compare a provisional vehicle fit using passenger and luggage counts, gather trip details, and review a compact inquiry draft.

This is **not an official Bookinglane product**. The assistant has no live pricing, availability, reservation, payment, or inquiry-submission capability. A draft is for review only and is not sent or booked. Vehicle photos are representative and do not confirm the Bookinglane fleet. Customers should use Bookinglane’s official site for current options and actual bookings.

The demo uses the published FAQ capacities as provisional guidance: Premium Sedan (3 passengers / 3 carry-on suitcases), Premium SUV (6 / 5), and Sprinter Van (12 / 8). The fit is not a guarantee; luggage dimensions and actual vehicle configuration can affect fit.

## Technologies

- React 18 and TypeScript
- Agentplace A2UI surfaces and AG-UI event flow
- MobX and `mobx-react-lite` for synchronized client state
- Tailwind CSS 4 and the project’s CSS theme tokens
- `react-intl` for number and message formatting; Lucide React icons
- Bun-managed client/server packages, Node.js test scripts, and esbuild

The original client and server manifests and lockfiles are included unchanged. They describe the original Agentplace packages, not a newly invented standalone package.

## Frontend architecture and A2UI flow

A2UI lets the conversational agent describe a typed screen while the React client owns its actual rendering:

```text
Server component contracts
        ↓
RenderSurface emits A2UI surface events and AG-UI state events
        ↓
AguiClientConsumer routes surface events and state snapshots/deltas
        ↓
A2uiSurfaceStore + UiStateStore (MobX), coordinated through MessagesStore
        ↓
SurfaceRenderer resolves the A2UI tree and selects the registered React component
        ↓
VehicleRecommendation / InquirySummary
```

The server-side contracts define component props, validation, composition, and text fallbacks. The agent’s client registry maps the contract names to React components. `SurfaceRenderer` resolves the A2UI tree and supplies each component with the current surface context. `A2uiSurfaceStore` holds surfaces; `UiStateStore` mirrors synchronized form/UI data. The Agentplace A2UI walker, AG-UI implementation, transport, and other vendored runtime modules are intentionally not included in this excerpt.

## Custom components

### `VehicleRecommendation`

`agent-dev-client/src/app/agent/surfaces/VehicleRecommendation.tsx` renders a vehicle card only when the supplied counts fit the selected category and it is the smallest listed category that fits. It shows the provisional status, explanation, passenger and luggage counts, published capacities, representative photo, and an accessible inquiry-review action. Responsive container rules use compact labels on narrow cards and a wider image-and-details layout when space permits.

The same file exports `VehicleImage`, used by the inquiry summary. It loads the representative Agentplace-hosted photo and falls back to an inline vehicle silhouette if the photo fails. `vehicle-recommendation.css` provides the card’s motion styling; the global app styles provide theme colors, typography, and Tailwind tokens.

### `InquirySummary`

`agent-dev-client/src/app/agent/surfaces/InquirySummary.tsx` renders a read-only draft grouped into Trip, Passengers & luggage, and Vehicle. It uses current conversation-backed values, visibly marks required missing details, asks for a flight number only for an airport pickup, and distinguishes unmentioned special requirements from an explicit “none.” Its responsive layout adapts the trip and vehicle details to the available width. The component does not edit, submit, book, or take payment.

The shared catalog and types in `shared/vehicle-catalog.ts` are the source of vehicle IDs, capacities, names, and the smallest-fitting-category calculation. Matching contracts and tests are under `agent-dev-server/src/surfaces/`.

## Recommendation-to-inquiry interaction

When the visitor selects **Review inquiry**, the recommendation component dispatches the `reviewInquiry` action with the displayed vehicle, counts, capacities, fit explanation, and any known non-empty trip details. The surface renderer synchronizes the current UI state and starts a new conversational turn with the action name and context. The agent can then render the current inquiry draft in the same conversation. This is a display/review action only; it does not send the inquiry to Bookinglane or cause an external booking effect.

## Tests and verification

Relevant copied tests cover server contract validation/registration, A2UI layout/registry constraints, AG-UI event routing, MobX surface and UI-state behavior, rerendering, and mobile stage scrolling. There are no standalone React DOM tests for these two custom components in the excerpt.

The original package scripts are:

```sh
cd agent-dev-client && bun run test
cd agent-dev-server && bun run test
```

These commands are intended for the **full original Agentplace workspace**. They are not a promise that this curated excerpt can run them: the handoff excludes platform vendor code and the rest of the host application. In the original workspace, prior verification recorded 511/511 client tests, 16 relevant server tests, and a standard Agentplace build with 0 errors and 0 warnings. Those checks were not rerun against this extracted folder.

## Scope and limitations of this handoff

- Selected files retain their original relative paths and imports. The excerpt is for source review and is **not verified as an independently installable or runnable application**.
- Agentplace vendor libraries, the complete host application, server runtime/configuration, and unrelated platform files are omitted. Some imports therefore resolve only in the original workspace.
- The included manifests and lockfiles are the original project files; they do not supply the omitted platform source or make the excerpt self-contained.
- Representative vehicle photos use public Agentplace-hosted media URLs; a silhouette fallback is present if an image does not load.
- This handoff excludes environment files, credentials, `.agent/mcp.json`, private runtime configuration, build output, dependency directories, and conversation/runtime logs.

This package is intended to show the custom component work and the relevant integration context without copying the published application or the complete Agentplace platform.