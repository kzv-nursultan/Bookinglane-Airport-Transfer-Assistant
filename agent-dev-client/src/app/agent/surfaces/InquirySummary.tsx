import { useContext, type FC, type ReactNode } from 'react';
import { useIntl } from 'react-intl';
import type { A2uiNodeViewProps } from '@/app/lib/a2ui/catalog.tsx';
import { SurfaceHeader } from '@/app/lib/a2ui/blocks/SurfaceHeader.tsx';
import { SurfaceHeadingLevel } from '@/app/lib/a2ui/blocks/heading-context.ts';
import { isRecord } from '@/app/lib/util/type-guards.ts';
import { num, str } from '@/app/lib/a2ui/props.ts';
import { getVehicleSpec } from '../../../../../shared/vehicle-catalog.ts';
import { VehicleImage } from './VehicleRecommendation.tsx';

interface SummaryFieldProps {
  label: string;
  value: string;
  note?: string;
  state?: 'missing' | 'unmentioned' | 'none';
}

const SummaryField: FC<SummaryFieldProps> = ({ label, value, note, state }) => {
  if (!label) return null;
  const subduedValue = state === 'missing' || state === 'unmentioned';

  return (
    <div className="min-w-0">
      <dt className="break-words text-base font-medium text-muted-foreground">{label}</dt>
      <dd
        className={`mt-1 min-w-0 break-words text-base font-semibold leading-snug ${
          subduedValue ? 'text-muted-foreground' : 'text-foreground'
        }`}
      >
        {value}
        {note ? (
          <span className="mt-1 block text-base font-normal leading-relaxed text-muted-foreground">
            {note}
          </span>
        ) : null}
      </dd>
    </div>
  );
};

function labelsFrom(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function label(labels: Record<string, unknown>, key: string): string {
  return str(labels[key]);
}

function KnownOrMissingField({
  label: fieldLabel,
  value,
  previewOnly,
  missingValueLabel,
}: {
  label: string;
  value: string;
  previewOnly: boolean;
  missingValueLabel: string;
}) {
  const trimmed = value.trim();
  if (!fieldLabel || (!trimmed && previewOnly)) return null;

  return (
    <SummaryField
      label={fieldLabel}
      value={trimmed || missingValueLabel}
      state={trimmed ? undefined : 'missing'}
    />
  );
}

export const InquirySummary: FC<A2uiNodeViewProps> = ({ node, renderChildren }) => {
  if (node.children.length > 0) return <>{renderChildren()}</>;
  return null;
};

export const InquirySummaryContent: FC<A2uiNodeViewProps> = ({ node }) => {
  const intl = useIntl();
  const headingLevel = useContext(SurfaceHeadingLevel);
  const GroupHeading = headingLevel === 1 ? 'h2' : 'h3';
  const VehicleNameHeading = headingLevel === 1 ? 'h3' : 'h4';
  const labels = labelsFrom(node.props.labels);
  const previewOnly = node.props.previewOnly === true;
  const title = label(labels, 'title');
  const missingValueLabel = label(labels, 'missingValueLabel');
  const airportPickup = node.props.airportPickup === true;
  const flightNumber = str(node.props.flightNumber).trim();
  const passengerCount = num(node.props.passengerCount);
  const luggageCount = num(node.props.luggageCount);
  const vehicle = getVehicleSpec(str(node.props.vehicleId));
  const vehiclePhotoAlt = label(labels, 'vehiclePhotoAlt');
  const specialStatus = str(node.props.specialRequirementsStatus);
  const specialValue = str(node.props.specialRequirements).trim();

  const tripFields: ReactNode[] = [
    <KnownOrMissingField
      key="pickupLocation"
      label={label(labels, 'pickupLabel')}
      value={str(node.props.pickupLocation)}
      previewOnly={previewOnly}
      missingValueLabel={missingValueLabel}
    />,
    <KnownOrMissingField
      key="destination"
      label={label(labels, 'destinationLabel')}
      value={str(node.props.destination)}
      previewOnly={previewOnly}
      missingValueLabel={missingValueLabel}
    />,
    <KnownOrMissingField
      key="pickupDate"
      label={label(labels, 'dateLabel')}
      value={str(node.props.pickupDate)}
      previewOnly={previewOnly}
      missingValueLabel={missingValueLabel}
    />,
    <KnownOrMissingField
      key="pickupTime"
      label={label(labels, 'timeLabel')}
      value={str(node.props.pickupTime)}
      previewOnly={previewOnly}
      missingValueLabel={missingValueLabel}
    />,
  ];

  const flightMissing = airportPickup && !flightNumber;
  const showFlight = airportPickup && (!previewOnly || Boolean(flightNumber));
  const showSpecialRequirements = !previewOnly || specialStatus !== '';
  const specialValueForDisplay =
    specialStatus === 'provided'
      ? specialValue
      : specialStatus === 'none'
        ? label(labels, 'specialRequirementsNoneLabel')
        : label(labels, 'specialRequirementsUnmentionedLabel');
  const specialState =
    specialStatus === 'none' ? 'none' : specialStatus === 'unmentioned' ? 'unmentioned' : undefined;
  const hasTripData =
    !previewOnly ||
    [node.props.pickupLocation, node.props.destination, node.props.pickupDate, node.props.pickupTime].some(
      (value) => typeof value === 'string' && value.trim().length > 0,
    ) ||
    (airportPickup && Boolean(flightNumber));
  const hasPeopleData =
    !previewOnly || passengerCount !== undefined || luggageCount !== undefined || specialStatus !== '';

  return (
    <article className="@container/inquiry-summary mx-auto w-full max-w-4xl min-w-0 space-y-5 text-card-foreground">
      <SurfaceHeader title={title} />

      {hasTripData && label(labels, 'tripHeading') ? (
        <section className="min-w-0 border-t border-border pt-4">
          <GroupHeading className="mb-3 font-plus-jakarta-sans text-lg font-semibold text-foreground sm:text-xl">
            {label(labels, 'tripHeading')}
          </GroupHeading>
          <dl className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-4 @xl/inquiry-summary:grid-cols-2">
            {tripFields}
            {showFlight ? (
              <SummaryField
                label={label(labels, 'flightNumberLabel')}
                value={flightMissing ? missingValueLabel : flightNumber}
                note={flightMissing ? label(labels, 'flightMissingNote') : undefined}
                state={flightMissing ? 'missing' : undefined}
              />
            ) : null}
          </dl>
        </section>
      ) : null}

      {hasPeopleData && label(labels, 'passengersHeading') ? (
        <section className="min-w-0 border-t border-border pt-4">
          <GroupHeading className="mb-3 font-plus-jakarta-sans text-lg font-semibold text-foreground sm:text-xl">
            {label(labels, 'passengersHeading')}
          </GroupHeading>
          <dl className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-4 @xl/inquiry-summary:grid-cols-2">
            {passengerCount !== undefined ? (
              <SummaryField
                label={label(labels, 'passengerLabel')}
                value={intl.formatNumber(passengerCount, { maximumFractionDigits: 0 })}
              />
            ) : null}
            {luggageCount !== undefined ? (
              <SummaryField
                label={label(labels, 'suitcaseLabel')}
                value={intl.formatNumber(luggageCount, { maximumFractionDigits: 0 })}
              />
            ) : null}
            {showSpecialRequirements ? (
              <div className="min-w-0 @xl/inquiry-summary:col-span-2">
                <SummaryField
                  label={label(labels, 'specialRequirementsLabel')}
                  value={specialValueForDisplay}
                  state={specialState}
                />
              </div>
            ) : null}
          </dl>
        </section>
      ) : null}

      {vehicle && label(labels, 'vehicleHeading') ? (
        <section className="min-w-0 border-t border-border pt-4">
          <GroupHeading className="mb-3 font-plus-jakarta-sans text-lg font-semibold text-foreground sm:text-xl">
            {label(labels, 'vehicleHeading')}
          </GroupHeading>
          <div className="grid min-w-0 grid-cols-1 gap-4 rounded-2xl border border-border bg-muted/30 p-3 sm:p-5 @3xl/inquiry-summary:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <figure className="flex aspect-[2/1] min-h-[8rem] min-w-0 items-center justify-center rounded-xl bg-background/75 p-3 @3xl/inquiry-summary:aspect-auto @3xl/inquiry-summary:min-h-[11rem]">
              <div className="h-full w-full max-w-[420px]">
                <VehicleImage vehicle={vehicle} alt={vehiclePhotoAlt} />
              </div>
            </figure>

            <div className="min-w-0 self-center">
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
                <VehicleNameHeading className="min-w-0 break-words font-plus-jakarta-sans text-xl font-semibold leading-tight tracking-tight text-foreground sm:text-2xl">
                  {vehicle.name}
                </VehicleNameHeading>
                {label(labels, 'provisionalStatusLabel') ? (
                  <span className="inline-flex max-w-full items-center rounded-full border border-primary/25 bg-primary/5 px-3 py-1 text-base font-medium text-primary">
                    {label(labels, 'provisionalStatusLabel')}
                  </span>
                ) : null}
              </div>
              {str(node.props.explanation) ? (
                <p className="mt-3 min-w-0 break-words text-base leading-relaxed text-muted-foreground">
                  {str(node.props.explanation)}
                </p>
              ) : null}

              <p className="mt-4 text-base font-semibold text-foreground">
                {label(labels, 'capacityHeading')}
              </p>
              <dl className="mt-2 grid min-w-0 grid-cols-1 gap-3 @xl/inquiry-summary:grid-cols-2">
                <div className="min-w-0 rounded-xl bg-background/75 px-3 py-3">
                  <dt className="break-words text-base font-medium text-muted-foreground">
                    {label(labels, 'passengerCapacityLabel')}
                  </dt>
                  <dd className="mt-1 tabular-nums text-xl font-semibold text-foreground">
                    {intl.formatNumber(vehicle.passengerCapacity, { maximumFractionDigits: 0 })}
                  </dd>
                </div>
                <div className="min-w-0 rounded-xl bg-background/75 px-3 py-3">
                  <dt className="break-words text-base font-medium text-muted-foreground">
                    {label(labels, 'luggageCapacityLabel')}
                  </dt>
                  <dd className="mt-1 tabular-nums text-xl font-semibold text-foreground">
                    {intl.formatNumber(vehicle.luggageCapacity, { maximumFractionDigits: 0 })}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      ) : null}

      {label(labels, 'disclaimer') ? (
        <footer className="border-t border-border pt-4 text-base leading-relaxed text-muted-foreground">
          {label(labels, 'disclaimer')}
        </footer>
      ) : null}
    </article>
  );
};
