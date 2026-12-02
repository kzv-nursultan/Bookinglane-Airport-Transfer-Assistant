import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { INQUIRY_SUMMARY } from './inquiry-summary.ts';

const labels = {
  title: 'Inquiry draft',
  tripHeading: 'Trip details',
  pickupLabel: 'Pickup',
  destinationLabel: 'Destination',
  dateLabel: 'Pickup date',
  timeLabel: 'Pickup time',
  flightNumberLabel: 'Flight number',
  passengersHeading: 'Passengers & luggage',
  passengerLabel: 'Passengers',
  suitcaseLabel: 'Suitcases',
  specialRequirementsLabel: 'Special requirements',
  vehicleHeading: 'Recommended vehicle',
  vehiclePhotoAlt: 'Representative Premium SUV vehicle',
  vehicleLabel: 'Recommended vehicle',
  capacityHeading: 'Maximum capacity',
  passengerCapacityLabel: 'Maximum passengers',
  luggageCapacityLabel: 'Maximum suitcases',
  missingValueLabel: 'Not provided',
  neededStatusLabel: 'Needed',
  flightRequestedStatusLabel: 'Requested',
  flightMissingNote: 'If you do not know it, you can continue without it.',
  specialRequirementsUnmentionedLabel: 'Not mentioned',
  specialRequirementsUnmentionedStatusLabel: 'Not stated',
  specialRequirementsNoneLabel: 'None',
  specialRequirementsNoneStatusLabel: 'You said none',
  provisionalStatusLabel: 'Provisional fit',
  disclaimer: 'Independent demonstration — this draft is not sent or booked.',
};

const inquiryProps = {
  labels,
  pickupLocation: 'San Francisco International Airport',
  destination: 'Fairmont San Francisco',
  pickupDate: 'June 18, 2027',
  pickupTime: '6:30 PM',
  airportPickup: true,
  flightNumber: 'UA 935',
  passengerCount: 4,
  luggageCount: 3,
  specialRequirementsStatus: 'none',
  vehicleId: 'premium-suv',
  explanation: 'A provisional fit for the stated counts; luggage dimensions may affect actual fit.',
};

describe('inquiry summary contract', () => {
  it('accepts a complete conversation-backed draft with an explicit absence of special requirements', () => {
    assert.deepEqual(INQUIRY_SUMMARY.validateProps?.(inquiryProps), []);
  });

  it('permits missing trip values so the renderer can label them without inventing details', () => {
    const problems = INQUIRY_SUMMARY.validateProps?.({
      ...inquiryProps,
      pickupLocation: '',
      destination: undefined,
      pickupDate: '',
      pickupTime: undefined,
      flightNumber: '',
      specialRequirementsStatus: 'unmentioned',
    });
    assert.deepEqual(problems, []);

    const fallback = INQUIRY_SUMMARY.fallbackTemplate?.({
      ...inquiryProps,
      pickupLocation: '',
      destination: '',
      pickupDate: '',
      pickupTime: '',
      flightNumber: '',
      specialRequirementsStatus: 'unmentioned',
    });
    assert.match(fallback ?? '', /### Trip details/);
    assert.match(fallback ?? '', /### Recommended vehicle/);
    assert.match(fallback ?? '', /Pickup: Not provided/);
    assert.match(fallback ?? '', /Flight number: Not provided/);
    assert.match(fallback ?? '', /Special requirements: Not mentioned/);
    assert.doesNotMatch(fallback ?? '', /Not mentioned\s*[—–-]\s*Not stated/);
    assert.match(fallback ?? '', /Maximum passengers: 6/);
    assert.match(fallback ?? '', /Maximum suitcases: 5/);
    assert.match(fallback ?? '', /not sent or booked/i);
  });

  it('rejects an incorrect vehicle for the current counts', () => {
    const problems = INQUIRY_SUMMARY.validateProps?.({ ...inquiryProps, vehicleId: 'premium-sedan' });
    assert.ok(problems?.some((problem) => problem.includes('current provisional category')));
  });

  it('requires an explicit none state rather than text that could conflate absence with an unanswered question', () => {
    const problems = INQUIRY_SUMMARY.validateProps?.({
      ...inquiryProps,
      specialRequirementsStatus: 'none',
      specialRequirements: 'Oversized stroller',
    });
    assert.ok(problems?.some((problem) => problem.includes('Only include specialRequirements text')));
  });

  it('rejects state labels that repeat the requirements field label', () => {
    const problems = INQUIRY_SUMMARY.validateProps?.({
      ...inquiryProps,
      labels: { ...labels, specialRequirementsNoneLabel: 'Special requirements' },
    });
    assert.ok(problems?.some((problem) => problem.includes('must distinguish the field')));
  });

  it('composes the read-only renderer and includes a growing preview node', () => {
    const finalNodes = INQUIRY_SUMMARY.compose?.(inquiryProps) ?? [];
    const partial = INQUIRY_SUMMARY.composePartial?.({ pickupLocation: 'San' });

    assert.equal(finalNodes[0]?.id, 'root');
    assert.equal(finalNodes[0]?.component, 'InquirySummaryContent');
    assert.equal(finalNodes[0]?.previewOnly, false);
    assert.equal(partial?.nodes[0]?.previewOnly, true);
    assert.equal(partial?.nodes[0]?.pickupLocation, 'San');
  });
});
