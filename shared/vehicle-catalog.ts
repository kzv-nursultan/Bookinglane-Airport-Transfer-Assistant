export const VEHICLE_CATALOG = [
  {
    id: 'premium-sedan',
    name: 'Premium Sedan',
    passengerCapacity: 3,
    luggageCapacity: 3,
    illustration: 'sedan',
  },
  {
    id: 'premium-suv',
    name: 'Premium SUV',
    passengerCapacity: 6,
    luggageCapacity: 5,
    illustration: 'suv',
  },
  {
    id: 'sprinter-van',
    name: 'Sprinter Van',
    passengerCapacity: 12,
    luggageCapacity: 8,
    illustration: 'van',
  },
] as const;

export type VehicleSpec = (typeof VEHICLE_CATALOG)[number];
export type VehicleId = VehicleSpec['id'];

export function getVehicleSpec(id: unknown): VehicleSpec | undefined {
  if (typeof id !== 'string') return undefined;
  return VEHICLE_CATALOG.find((vehicle) => vehicle.id === id);
}

/** The smallest published category that fits both counts; undefined means no single listed fit. */
export function smallestFittingVehicle(
  passengerCount: number,
  luggageCount: number,
): VehicleSpec | undefined {
  if (
    !Number.isSafeInteger(passengerCount) ||
    passengerCount < 1 ||
    !Number.isSafeInteger(luggageCount) ||
    luggageCount < 0
  ) {
    return undefined;
  }

  return VEHICLE_CATALOG.find(
    (vehicle) =>
      passengerCount <= vehicle.passengerCapacity && luggageCount <= vehicle.luggageCapacity,
  );
}
