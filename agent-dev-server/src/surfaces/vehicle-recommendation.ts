import type { ComponentContract } from '../../vendor/agentplace-a2ui/contract-schema.ts';
import { getVehicleSpec, smallestFittingVehicle, VEHICLE_CATALOG } from '../../../shared/vehicle-catalog.ts';
import { text } from '../util/fallback-props.ts';

const VEHICLE_IDS = VEHICLE_CATALOG.map((vehicle) => vehicle.id);

function isCount(value: unknown, allowZero: boolean): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    (allowZero ? value >= 0 : value >= 1)
  );
}

function validateProps(props: Record<string, unknown>): string[] {
  const problems: string[] = [];
  const vehicle = getVehicleSpec(props.vehicleId);
  if (!vehicle) {
    problems.push('Choose one of the listed vehicle categories.');
  }

  const passengerCount = props.passengerCount;
  const luggageCount = props.luggageCount;
  if (!isCount(passengerCount, false)) problems.push('passengerCount must be a positive whole number.');
  if (!isCount(luggageCount, true)) problems.push('luggageCount must be a non-negative whole number.');

  if (isCount(passengerCount, false) && isCount(luggageCount, true)) {
    const recommended = smallestFittingVehicle(passengerCount, luggageCount);
    if (!recommended) {
      problems.push('No listed single vehicle fits both stated counts; do not render a recommendation card.');
    } else if (vehicle && vehicle.id !== recommended.id) {
      problems.push(`The smallest category fitting both counts is ${recommended.name}.`);
    }
  }

  const compactLabelPairs = [
    ['passengerLabel', 'mobilePassengerLabel'],
    ['luggageLabel', 'mobileLuggageLabel'],
    ['passengerCapacityLabel', 'compactCapacityLabel'],
    ['luggageCapacityLabel', 'compactCapacityLabel'],
  ];
  for (const [fullKey, compactKey] of compactLabelPairs) {
    const full = props[fullKey];
    const compact = props[compactKey];
    if (
      typeof full === 'string' &&
      typeof compact === 'string' &&
      full.trim().toLowerCase() === compact.trim().toLowerCase()
    ) {
      problems.push(`${fullKey} must use the full wording rather than reusing ${compactKey}.`);
    }
  }

  const specialRequirements =
    typeof props.specialRequirements === 'string' ? props.specialRequirements.trim() : '';
  const hasMaterialException =
    specialRequirements.length > 0 &&
    !/^(none|no special requirements|n\/a|not applicable)$/i.test(specialRequirements);
  if (
    typeof props.explanation === 'string' &&
    props.explanation.trim().length > 140 &&
    !hasMaterialException
  ) {
    problems.push('Keep an ordinary-fit explanation to 140 characters or fewer; expand only for a material exception.');
  }

  for (const key of [
    'explanation',
    'provisionalLabel',
    'passengerLabel',
    'mobilePassengerLabel',
    'luggageLabel',
    'mobileLuggageLabel',
    'compactCapacityLabel',
    'passengerCapacityLabel',
    'luggageCapacityLabel',
    'reviewLabel',
    'vehiclePhotoAlt',
    'recommendationAnnouncement',
  ]) {
    if (typeof props[key] !== 'string' || props[key].trim().length === 0) {
      problems.push(`${key} must be nonempty text.`);
    }
  }
  return problems;
}

export const VEHICLE_RECOMMENDATION: ComponentContract = {
  component: 'VehicleRecommendation',
  purpose:
    'Shows one provisional airport-transfer vehicle fit using the published passenger and luggage limits and the uploaded representative photo for that category. ' +
    'Treat each photo as representative, never as a confirmed Bookinglane fleet vehicle. Use only when both current counts fit; the renderer supplies the canonical category and capacities and switches to compact labels on narrow mobile layouts. ' +
    'Reuse the same surface identity when a continuing trip changes, and pass its latest conversation-backed counts. ' +
    'For no fit or missing counts, answer honestly without forcing a category. The card is a complete answer: when it appears with TextBlock, surrounding prose must not name the vehicle, repeat either count or any capacity, or restate its fit explanation; use at most one short action sentence such as “Review the draft or tell me what to change,” or omit the prose. The review action only asks the assistant to display the existing inquiry draft; it never submits or books.',
  props: {
    vehicleId: {
      type: 'string',
      required: true,
      enum: [...VEHICLE_IDS],
      description: 'Stable identity of the smallest listed category that fits both current counts.',
    },
    passengerCount: {
      type: 'number',
      required: true,
      description: 'The visitor’s latest passenger count from the conversation; never copy an older value.',
    },
    luggageCount: {
      type: 'number',
      required: true,
      description: 'The visitor’s latest suitcase count from the conversation; never copy an older value.',
    },
    explanation: {
      type: 'string',
      required: true,
      description: 'For an ordinary fit, use a concise customer-friendly explanation, usually one or two short sentences, for example: “Suitable for 4 guests and 3 suitcases. Final fit depends on luggage size.” Avoid repeating the visible capacity figures. Retain a longer explanation only when an actual exception needs it, such as unusual luggage or no listed fit.',
    },
    provisionalLabel: {
      type: 'string',
      required: true,
      description: 'Short visible status label in the committed language identifying this as provisional.',
    },
    passengerLabel: {
      type: 'string',
      required: true,
      description: 'Full visible passenger-count label for wider layouts, in the committed language; in English use “Passengers” (reserve “Guests” for the compact mobile label).',
    },
    mobilePassengerLabel: {
      type: 'string',
      required: true,
      description: 'Compact passenger-count label for narrow mobile layouts; in English use “Guests”.',
    },
    luggageLabel: {
      type: 'string',
      required: true,
      description: 'Full visible luggage-count label for wider layouts, in the committed language.',
    },
    mobileLuggageLabel: {
      type: 'string',
      required: true,
      description: 'Compact luggage-count label for narrow mobile layouts; in English use “Bags”.',
    },
    compactCapacityLabel: {
      type: 'string',
      required: true,
      description: 'Short localized label used before a capacity number on narrow layouts, such as “Max.”.',
    },
    passengerCapacityLabel: {
      type: 'string',
      required: true,
      description: 'Localized label for the published passenger maximum, such as “Maximum passengers”.',
    },
    luggageCapacityLabel: {
      type: 'string',
      required: true,
      description: 'Localized label for the published luggage maximum; distinguish carry-on suitcases for Premium Sedan.',
    },
    reviewLabel: {
      type: 'string',
      required: true,
      description: 'Visible and accessible inquiry-review action label in the committed language, such as “Review inquiry”.',
    },
    vehiclePhotoAlt: {
      type: 'string',
      required: true,
      stream: 'settled',
      description: 'Localized descriptive alternative text for the uploaded representative vehicle photo, such as “Representative Premium SUV vehicle.” Do not call it an illustration or imply it depicts the business’s actual fleet.',
    },
    recommendationAnnouncement: {
      type: 'string',
      stream: 'settled',
      description: 'A concise complete live-region announcement including the current category and both counts; update only when the recommendation or counts change.',
    },
    pickupLocation: {
      type: 'string',
      description: 'Current pickup location when known; pass it only as conversation context for reviewing the inquiry.',
    },
    destination: {
      type: 'string',
      description: 'Current destination when known; pass it only as conversation context for reviewing the inquiry.',
    },
    pickupDate: {
      type: 'string',
      description: 'Current pickup date when known, formatted in the committed language.',
    },
    pickupTime: {
      type: 'string',
      description: 'Current pickup time when known, formatted in the committed language.',
    },
    flightNumber: {
      type: 'string',
      description: 'Current airport pickup flight number when known.',
    },
    specialRequirements: {
      type: 'string',
      description: 'Current special requirements when supplied; do not replace an earlier value with an empty one.',
    },
  },
  actions: {
    reviewInquiry: {
      context: {
        vehicleId: {
          type: 'string',
          required: true,
          enum: [...VEHICLE_IDS],
          description: 'The recommended category identity shown on the card.',
        },
        passengerCount: {
          type: 'number',
          required: true,
          description: 'The current passenger count shown on the card.',
        },
        luggageCount: {
          type: 'number',
          required: true,
          description: 'The current luggage count shown on the card.',
        },
        passengerCapacity: {
          type: 'number',
          required: true,
          description: 'The published passenger capacity for the displayed category.',
        },
        luggageCapacity: {
          type: 'number',
          required: true,
          description: 'The published luggage capacity for the displayed category.',
        },
        explanation: {
          type: 'string',
          required: true,
          description: 'The provisional fit explanation currently shown.',
        },
        pickupLocation: { type: 'string', description: 'Known pickup location.' },
        destination: { type: 'string', description: 'Known destination.' },
        pickupDate: { type: 'string', description: 'Known pickup date.' },
        pickupTime: { type: 'string', description: 'Known pickup time.' },
        flightNumber: { type: 'string', description: 'Known flight number.' },
        specialRequirements: { type: 'string', description: 'Known special requirements.' },
      },
    },
  },
  validateProps,
  fallbackTemplate: (props) => {
    const vehicle = getVehicleSpec(props.vehicleId);
    if (!vehicle) return '';
    const passengerCount = typeof props.passengerCount === 'number' ? props.passengerCount : '';
    const luggageCount = typeof props.luggageCount === 'number' ? props.luggageCount : '';
    return [
      `${vehicle.name} — ${text(props, 'provisionalLabel')}`,
      `${text(props, 'passengerLabel')}: ${passengerCount}; ${text(props, 'passengerCapacityLabel')}: ${vehicle.passengerCapacity}`,
      `${text(props, 'luggageLabel')}: ${luggageCount}; ${text(props, 'luggageCapacityLabel')}: ${vehicle.luggageCapacity}`,
      text(props, 'explanation'),
    ]
      .filter(Boolean)
      .join('\n\n');
  },
};
