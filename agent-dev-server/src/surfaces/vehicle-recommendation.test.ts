import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { smallestFittingVehicle, VEHICLE_CATALOG } from '../../../shared/vehicle-catalog.ts';
import { VEHICLE_RECOMMENDATION } from './vehicle-recommendation.ts';

const cardProps = {
  vehicleId: 'premium-suv',
  passengerCount: 4,
  luggageCount: 3,
  explanation: 'The SUV fits both counts within the published limits; actual fit remains provisional.',
  provisionalLabel: 'Provisional fit',
  passengerLabel: 'Passengers',
  mobilePassengerLabel: 'Guests',
  luggageLabel: 'Suitcases',
  mobileLuggageLabel: 'Bags',
  compactCapacityLabel: 'Max.',
  passengerCapacityLabel: 'Maximum passengers',
  luggageCapacityLabel: 'Maximum suitcases',
  reviewLabel: 'Review inquiry',
  vehiclePhotoAlt: 'Representative Premium SUV vehicle',
  recommendationAnnouncement: 'Premium SUV is the provisional fit for 4 passengers and 3 suitcases.',
};

describe('vehicle recommendation catalog and contract', () => {
  it('keeps the published categories and capacities unchanged', () => {
    assert.deepEqual(
      VEHICLE_CATALOG.map(({ name, passengerCapacity, luggageCapacity }) => [
        name,
        passengerCapacity,
        luggageCapacity,
      ]),
      [
        ['Premium Sedan', 3, 3],
        ['Premium SUV', 6, 5],
        ['Sprinter Van', 12, 8],
      ],
    );
  });

  it('selects the smallest fitting category and returns no fit beyond the published limits', () => {
    assert.equal(smallestFittingVehicle(4, 3)?.id, 'premium-suv');
    assert.equal(smallestFittingVehicle(7, 5)?.id, 'sprinter-van');
    assert.equal(smallestFittingVehicle(13, 9), undefined);
  });

  it('accepts the correct 4/3 recommendation and rejects a mismatched or unsupported card', () => {
    assert.deepEqual(VEHICLE_RECOMMENDATION.validateProps?.(cardProps), []);
    assert.ok(
      VEHICLE_RECOMMENDATION.validateProps?.({ ...cardProps, vehicleId: 'sprinter-van' }).some(
        (problem) => problem.includes('smallest category'),
      ),
    );
    assert.ok(
      VEHICLE_RECOMMENDATION.validateProps?.({
        ...cardProps,
        vehicleId: 'sprinter-van',
        passengerCount: 13,
        luggageCount: 9,
      }).some((problem) => problem.includes('No listed single vehicle fits')),
    );
  });

  it('requires descriptive representative-photo alternative text', () => {
    const problems = VEHICLE_RECOMMENDATION.validateProps?.({ ...cardProps, vehiclePhotoAlt: '' });
    assert.ok(problems?.some((problem) => problem.includes('vehiclePhotoAlt')));
  });

  it('requires compact mobile labels and capacity captions', () => {
    const problems = VEHICLE_RECOMMENDATION.validateProps?.({
      ...cardProps,
      mobilePassengerLabel: '',
      mobileLuggageLabel: undefined,
      compactCapacityLabel: '',
    });
    assert.ok(problems?.some((problem) => problem.includes('mobilePassengerLabel')));
    assert.ok(problems?.some((problem) => problem.includes('mobileLuggageLabel')));
    assert.ok(problems?.some((problem) => problem.includes('compactCapacityLabel')));
  });

  it('keeps desktop labels distinct and ordinary fit explanations concise', () => {
    const repeatedLabelProblems = VEHICLE_RECOMMENDATION.validateProps?.({
      ...cardProps,
      passengerLabel: 'Guests',
    });
    assert.ok(repeatedLabelProblems?.some((problem) => problem.includes('passengerLabel')));

    const longExplanation = 'A published vehicle capacity can vary with luggage dimensions and configuration. '.repeat(3);
    const longOrdinaryProblems = VEHICLE_RECOMMENDATION.validateProps?.({
      ...cardProps,
      explanation: longExplanation,
      specialRequirements: 'None',
    });
    assert.ok(longOrdinaryProblems?.some((problem) => problem.includes('140 characters or fewer')));

    assert.deepEqual(
      VEHICLE_RECOMMENDATION.validateProps?.({
        ...cardProps,
        explanation: longExplanation,
        specialRequirements: 'Oversized luggage',
      }),
      [],
    );
  });
});
