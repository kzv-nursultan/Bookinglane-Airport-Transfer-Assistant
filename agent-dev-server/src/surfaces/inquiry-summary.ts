import type { ComponentContract } from '../../vendor/agentplace-a2ui/contract-schema.ts';
import type { A2uiComponentNode } from '../../vendor/agentplace-a2ui/types.ts';
import { getVehicleSpec, smallestFittingVehicle, VEHICLE_CATALOG } from '../../../shared/vehicle-catalog.ts';
import { text } from '../util/fallback-props.ts';
import { isRecord } from '../util/type-guards.ts';

const VEHICLE_IDS = VEHICLE_CATALOG.map((vehicle) => vehicle.id);
const OPTIONAL_TEXT_PROPS = [
  'pickupLocation',
  'destination',
  'pickupDate',
  'pickupTime',
  'flightNumber',
  'specialRequirements',
] as const;
const LABEL_KEYS = [
  'title',
  'tripHeading',
  'pickupLabel',
  'destinationLabel',
  'dateLabel',
  'timeLabel',
  'flightNumberLabel',
  'passengersHeading',
  'passengerLabel',
  'suitcaseLabel',
  'specialRequirementsLabel',
  'vehicleHeading',
  'vehiclePhotoAlt',
  'vehicleLabel',
  'capacityHeading',
  'passengerCapacityLabel',
  'luggageCapacityLabel',
  'missingValueLabel',
  'neededStatusLabel',
  'flightRequestedStatusLabel',
  'flightMissingNote',
  'specialRequirementsUnmentionedLabel',
  'specialRequirementsUnmentionedStatusLabel',
  'specialRequirementsNoneLabel',
  'specialRequirementsNoneStatusLabel',
  'provisionalStatusLabel',
  'disclaimer',
] as const;

type LabelKey = (typeof LABEL_KEYS)[number];

const LABEL_DESCRIPTIONS: Partial<Record<LabelKey, string>> = {
  tripHeading:
    'Localized section heading for pickup, destination, date, time, and flight number, such as “Trip details”.',
  vehicleHeading:
    'Localized section heading for the provisional vehicle recommendation, such as “Recommended vehicle”.',
  vehiclePhotoAlt:
    'Localized alternative text for the representative photo of the recommended vehicle category, such as “Representative Premium SUV vehicle”; never imply an actual Bookinglane fleet vehicle.',
  specialRequirementsUnmentionedLabel:
    'Visitor-visible value meaning not mentioned yet, localized as “Not mentioned” in English. Do not repeat the field label.',
  specialRequirementsUnmentionedStatusLabel:
    'Status meaning the visitor has not stated an answer yet, localized as “Not stated” in English; do not imply an explicit none.',
  specialRequirementsNoneLabel:
    'Visitor-visible value for an explicit no-requirements answer, localized as “None” in English. Use only when the visitor explicitly said none.',
  specialRequirementsNoneStatusLabel:
    'Status confirming the visitor explicitly said there are none, localized as “You said none” in English.',
  capacityHeading:
    'Short localized heading for the vehicle limits, such as “Published maximums”.',
  passengerCapacityLabel:
    'Localized concise label for the vehicle’s passenger maximum, such as “Maximum passengers”.',
  luggageCapacityLabel:
    'Localized concise label for the vehicle’s suitcase maximum, such as “Maximum suitcases”.',
};

function isCount(value: unknown, allowZero: boolean): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    (allowZero ? value >= 0 : value >= 1)
  );
}

function buildNodes(props: Record<string, unknown>, previewOnly: boolean): A2uiComponentNode[] {
  return [{ id: 'root', component: 'InquirySummaryContent', previewOnly, ...props }];
}

function validateProps(props: Record<string, unknown>): string[] {
  const problems: string[] = [];
  const labels = props.labels;
  if (!isRecord(labels)) {
    problems.push('labels must be an object with the inquiry summary wording.');
  } else {
    for (const key of LABEL_KEYS) {
      if (typeof labels[key] !== 'string' || !labels[key].trim()) {
        problems.push(`labels.${key} must be nonempty text in the current language.`);
      }
    }

    const normalizedLabel = (key: LabelKey) =>
      typeof labels[key] === 'string' ? labels[key].trim().toLowerCase() : '';
    const labelPairs: [LabelKey, LabelKey][] = [
      ['specialRequirementsUnmentionedLabel', 'specialRequirementsLabel'],
      ['specialRequirementsNoneLabel', 'specialRequirementsLabel'],
      ['specialRequirementsUnmentionedLabel', 'specialRequirementsNoneLabel'],
      ['specialRequirementsUnmentionedStatusLabel', 'specialRequirementsNoneStatusLabel'],
    ];
    if (labelPairs.some(([left, right]) => normalizedLabel(left) && normalizedLabel(left) === normalizedLabel(right))) {
      problems.push('Special-requirements labels must distinguish the field, unmentioned state, and explicit-none state.');
    }
  }

  for (const key of OPTIONAL_TEXT_PROPS) {
    if (props[key] !== undefined && typeof props[key] !== 'string') {
      problems.push(`${key} must be text when supplied.`);
    }
  }
  if (typeof props.airportPickup !== 'boolean') {
    problems.push('airportPickup must state whether pickup is at an airport.');
  }

  if (!isCount(props.passengerCount, false)) {
    problems.push('passengerCount must be a positive whole number.');
  }
  if (!isCount(props.luggageCount, true)) {
    problems.push('luggageCount must be a non-negative whole number.');
  }

  const vehicle = getVehicleSpec(props.vehicleId);
  if (!vehicle) {
    problems.push('Choose one of the listed vehicle categories.');
  }
  if (isCount(props.passengerCount, false) && isCount(props.luggageCount, true)) {
    const recommended = smallestFittingVehicle(props.passengerCount, props.luggageCount);
    if (!recommended) {
      problems.push('No listed single vehicle fits both stated counts.');
    } else if (vehicle && vehicle.id !== recommended.id) {
      problems.push(`The current provisional category is ${recommended.name}.`);
    }
  }

  if (typeof props.explanation !== 'string' || !props.explanation.trim()) {
    problems.push('explanation must briefly describe the current provisional fit.');
  }

  const specialStatus = props.specialRequirementsStatus;
  if (!['unmentioned', 'none', 'provided'].includes(String(specialStatus))) {
    problems.push('specialRequirementsStatus must distinguish unmentioned, none, or provided.');
  } else if (specialStatus === 'provided') {
    if (typeof props.specialRequirements !== 'string' || !props.specialRequirements.trim()) {
      problems.push('Provide the stated special requirements when their status is provided.');
    }
  } else if (typeof props.specialRequirements === 'string' && props.specialRequirements.trim()) {
    problems.push('Only include specialRequirements text when its status is provided.');
  }

  return problems;
}

function summaryFallback(props: Record<string, unknown>): string {
  const labels = isRecord(props.labels) ? props.labels : {};
  const label = (key: string) => text(labels, key);
  const requiredValue = (key: string, labelKey: string) => {
    const value = text(props, key).trim();
    return `- ${label(labelKey)}: ${value || label('missingValueLabel')}`;
  };
  const trip = [
    `### ${label('tripHeading')}`,
    requiredValue('pickupLocation', 'pickupLabel'),
    requiredValue('destination', 'destinationLabel'),
    requiredValue('pickupDate', 'dateLabel'),
    requiredValue('pickupTime', 'timeLabel'),
  ];
  if (props.airportPickup === true) {
    const flight = text(props, 'flightNumber').trim();
    trip.push(`- ${label('flightNumberLabel')}: ${flight || label('missingValueLabel')}`);
    if (!flight) trip.push(`  ${label('flightMissingNote')}`);
  }

  const specialStatus = text(props, 'specialRequirementsStatus');
  const specialValue =
    specialStatus === 'provided'
      ? text(props, 'specialRequirements')
      : specialStatus === 'none'
        ? label('specialRequirementsNoneLabel')
        : label('specialRequirementsUnmentionedLabel');
  const people = [
    `### ${label('passengersHeading')}`,
    `- ${label('passengerLabel')}: ${isCount(props.passengerCount, false) ? props.passengerCount : ''}`,
    `- ${label('suitcaseLabel')}: ${isCount(props.luggageCount, true) ? props.luggageCount : ''}`,
    `- ${label('specialRequirementsLabel')}: ${specialValue}`,
  ];

  const vehicle = getVehicleSpec(props.vehicleId);
  const vehicleLines = [
    `### ${label('vehicleHeading')}`,
    `- ${label('vehicleLabel')}: ${vehicle?.name ?? ''} — ${label('provisionalStatusLabel')}`,
    vehicle ? `#### ${label('capacityHeading')}` : '',
    vehicle ? `- ${label('passengerCapacityLabel')}: ${vehicle.passengerCapacity}` : '',
    vehicle ? `- ${label('luggageCapacityLabel')}: ${vehicle.luggageCapacity}` : '',
    text(props, 'explanation'),
  ];

  return [`## ${label('title')}`, ...trip, ...people, ...vehicleLines, label('disclaimer')]
    .filter(Boolean)
    .join('\n\n');
}

export const INQUIRY_SUMMARY: ComponentContract = {
  component: 'InquirySummary',
  purpose:
    'Presents the current conversation-backed airport-transfer inquiry as one compact, responsive, read-only draft grouped into Trip details, Passengers & luggage, and Recommended vehicle. Use those clear section headings in the visitor-facing labels and a representative photo alt for the recommended vehicle category. Do not imply the photo shows a confirmed Bookinglane fleet vehicle. Show missing pickup, destination, date, time, and airport-pickup flight number explicitly instead of inventing them. Distinguish unmentioned special requirements from an explicit none. The component has no edit, submit, booking, or payment action; correct details through the conversation and use the built-in Form only for missing inputs when useful.',
  props: {
    labels: {
      type: 'object',
      required: true,
      description:
        'Short visitor-facing labels and the independent-demo/not-sent disclaimer, all in the committed session language.',
      items: Object.fromEntries(
        LABEL_KEYS.map((key) => [
          key,
          {
            type: 'string' as const,
            required: true,
            description: LABEL_DESCRIPTIONS[key] ?? `Localized visible wording for ${key}.`,
          },
        ]),
      ),
    },
    pickupLocation: {
      type: 'string',
      stream: 'grow',
      description: 'Latest pickup location from the conversation; omit or leave empty when unknown.',
    },
    destination: {
      type: 'string',
      stream: 'grow',
      description: 'Latest destination from the conversation; omit or leave empty when unknown.',
    },
    pickupDate: {
      type: 'string',
      stream: 'grow',
      description: 'Latest pickup date; omit or leave empty when unknown.',
    },
    pickupTime: {
      type: 'string',
      stream: 'grow',
      description: 'Latest pickup time; omit or leave empty when unknown.',
    },
    airportPickup: {
      type: 'boolean',
      required: true,
      description:
        'True only when the pickup location is an airport. A destination airport alone does not make a flight number relevant.',
    },
    flightNumber: {
      type: 'string',
      stream: 'grow',
      description: 'Known flight number for an airport pickup; omit or leave empty when unknown.',
    },
    passengerCount: {
      type: 'number',
      required: true,
      description: 'Latest passenger count from the same conversation as the inquiry.',
    },
    luggageCount: {
      type: 'number',
      required: true,
      description: 'Latest suitcase count from the same conversation as the inquiry.',
    },
    specialRequirementsStatus: {
      type: 'string',
      required: true,
      enum: ['unmentioned', 'none', 'provided'],
      description:
        'Use unmentioned unless the visitor has answered. In that state, label it clearly as “Not mentioned” and status “Not stated”; use none only after an explicit statement that there are no special requirements, labeled “None” and “You said none”; use provided when a requirement was stated.',
    },
    specialRequirements: {
      type: 'string',
      stream: 'grow',
      description: 'The visitor-stated special requirements; supply only when status is provided.',
    },
    vehicleId: {
      type: 'string',
      required: true,
      enum: VEHICLE_IDS,
      description: 'The current provisional category already selected for these passenger and luggage counts.',
    },
    explanation: {
      type: 'string',
      required: true,
      stream: 'grow',
      description: 'A concise reason for the provisional fit; do not restate the full trip or invent availability.',
    },
  },
  compose: (props) => buildNodes(props, false),
  composePartial: (partialProps) => ({
    nodes: Object.keys(partialProps).length > 0 ? buildNodes(partialProps, true) : [],
  }),
  validateProps,
  fallbackTemplate: summaryFallback,
};
