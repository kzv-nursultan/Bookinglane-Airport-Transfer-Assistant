# Bookinglane — AI-Powered Airport Transfer Assistant

A conversational airport-transfer demo that helps travelers explore a suitable vehicle category, provide trip details, and review an inquiry draft.

**[Live demo](https://9tx8mocried4.run.agentplace.io)**

> **Independent portfolio project.** This is not an official Bookinglane product or booking service. Recommendations are provisional; no live prices, availability, reservations, payments, or inquiry submissions are provided.

## Video Walkthrough

Watch a short demonstration of Bookinglane's conversational
flow, vehicle recommendation UI, inquiry summary,
and responsive layouts.

[Watch the video walkthrough](https://drive.google.com/file/d/14sZqFEZuqT1e5tMWvBAS18XQ9buacqZb/view?usp=sharing)

## Overview

This project demonstrates how a conversational AI experience can render structured, interactive React interfaces instead of relying exclusively on chat messages. The agent can present a vehicle recommendation based on passenger and luggage counts and then guide a traveler toward reviewing an inquiry summary.

The published demo runs on **Agentplace**. This repository is a **curated source-code excerpt for review**, not a standalone runnable copy of the deployed application.

## Demo and screenshots

**[Open the live Bookinglane demo](https://9tx8mocried4.run.agentplace.io)**

![Vehicle recommendation card](images/vehicle-recommendation.png)
![Inquiry summary](images/inquiry-summary.png)
![Mobile layout](images/mobile-layout.png)

## Key frontend features

- **Vehicle recommendations:** Displays a recommendation only when the passenger and luggage counts fit the selected category and it is the smallest listed category that fits.
- **Responsive React surfaces:** Uses compact content for narrow containers and a wider image-and-details layout when space allows.
- **Inquiry review:** A **Review inquiry** action sends the current recommendation context back into the conversation so the agent can display an inquiry draft.
- **Conversation-backed summary:** Organizes current details into _Trip_, _Passengers & luggage_, and _Vehicle_, highlighting missing required information.
- **Context-sensitive details:** Requests a flight number for airport pickup, and distinguishes unspecified special requirements from an explicit “none.”
- **Image fallback:** Uses representative vehicle photos with an inline vehicle-silhouette fallback if a photo cannot be loaded.
- **Typed component contracts:** Keeps vehicle rules and IDs in shared TypeScript definitions, with server-side A2UI component contracts and validation.

### Vehicle categories

The demo uses published FAQ capacities as provisional guidance; actual vehicle configuration and luggage dimensions can affect suitability.

| Category      | Passengers | Carry-on suitcases |
| ------------- | ---------: | -----------------: |
| Premium Sedan |          3 |                  3 |
| Premium SUV   |          6 |                  5 |
| Sprinter Van  |         12 |                  8 |

Vehicle photographs are illustrative and do not confirm the official fleet.

## Tech stack

| Area            | Technologies                                                 |
| --------------- | ------------------------------------------------------------ |
| UI              | React 18, TypeScript                                         |
| Styling         | Tailwind CSS 4, CSS theme tokens, responsive container rules |
| Agent-driven UI | Agentplace A2UI surfaces, AG-UI events                       |
| Client state    | MobX, `mobx-react-lite`                                      |
| UI utilities    | `react-intl`, Lucide React                                   |
| Tooling         | Bun, Node.js test scripts, esbuild                           |

## Architecture

The agent describes a **typed A2UI surface**; the React client is responsible for rendering it. Agentplace provides the surrounding conversation and transport runtime.

```text
Server-side surface contracts
              |
              v
RenderSurface / A2UI and AG-UI events
              |
              v
       AguiClientConsumer
              |
              v
          MessagesStore
              |
              v
 A2uiSurfaceStore + UiStateStore (MobX)
              |
              v
         SurfaceRenderer
              |
              v
VehicleRecommendation / InquirySummary
```

- **Server contracts** define allowed props, validation rules, composition, and text fallbacks.
- **Client registry and renderer** resolve the A2UI component names to React components.
- **MobX stores** maintain the surfaced component tree and synchronized UI/form state.
- **Conversation action**: selecting **Review inquiry** dispatches `reviewInquiry` with the displayed vehicle details, passenger and luggage counts, fit explanation, and known trip fields. The conversational agent can then show an updated inquiry summary.

This action is for review only: it does **not** create a booking or transmit an inquiry to Bookinglane.

## Code walkthrough

| File                                                                 | Responsibility                                                             |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `shared/vehicle-catalog.ts`                                          | Vehicle IDs, types, capacities, names, and smallest-fitting-category logic |
| `agent-dev-client/src/app/agent/surfaces/VehicleRecommendation.tsx`  | Recommendation card and reusable `VehicleImage` fallback                   |
| `agent-dev-client/src/app/agent/surfaces/InquirySummary.tsx`         | Read-only inquiry draft built from conversation-backed values              |
| `agent-dev-client/src/app/agent/surfaces/vehicle-recommendation.css` | Surface-specific motion styling                                            |
| `agent-dev-client/src/app/agent/surfaces/index.ts`                   | Client surface registration                                                |
| `agent-dev-server/src/surfaces/`                                     | Surface contracts and tests                                                |
| `agent-dev-client/src/app/lib/a2ui/`                                 | Registry, surface renderer, and surrounding A2UI integration context       |
| `agent-dev-client/src/app/lib/state/`                                | MobX surface and UI-state stores                                           |
| `agent-dev-client/src/app/lib/messaging/`                            | AG-UI event consumption and message coordination                           |

The extracted files preserve their original relative paths and import structure so the integration can be reviewed in context.

## Tests and verification

The included test files cover surface contract validation and registration, layout and registry constraints, AG-UI event routing, MobX state synchronization, rerendering, and mobile stage scrolling.

In the **full original Agentplace workspace**, the recorded verification included:

- **511/511 client tests** passing
- **16 relevant server tests** passing
- A standard build check with **0 errors and 0 warnings**

Original workspace commands:

```bash
cd agent-dev-client && bun run test
cd agent-dev-server && bun run test
```

These results and commands apply to the **original workspace**, not to an independent build of this excerpt. The two custom screens do not have standalone React DOM test files in the handoff.

## Repository scope and limitations

This repository is designed for **source review**. It does not include the complete Agentplace host application, vendored A2UI/AG-UI implementation, conversation runtime, or private runtime configuration. Consequently, some imports rely on omitted host code, and the excerpt has **not been verified as independently installable or runnable**. The included original package manifests and lockfiles do not change that limitation.

The demo also has no live pricing, availability checks, reservation functionality, payment processing, or inquiry submission. Photos are representative and hosted on public Agentplace media URLs; the UI has a silhouette fallback.

Sensitive environment files, credentials, private configuration, logs, build artifacts, and dependency directories were excluded from the handoff.

---

**Try the [live demo](https://9tx8mocried4.run.agentplace.io)** to see the components in their intended conversational environment.
