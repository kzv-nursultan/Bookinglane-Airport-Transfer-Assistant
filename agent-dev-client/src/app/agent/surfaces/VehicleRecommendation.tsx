import { useContext, useId, useState, type FC } from 'react';
import { ArrowRight, Briefcase, Info, Users } from 'lucide-react';
import { useIntl } from 'react-intl';
import type { A2uiNodeViewProps } from '@/app/lib/a2ui/catalog.tsx';
import { num, optStr, str } from '@/app/lib/a2ui/props.ts';
import { A2uiSurfaceContext } from '@/app/lib/a2ui/surface-context.ts';
import { ExploreContent } from '@/app/lib/a2ui/ExploreContent.tsx';
import { SurfaceHeadingLevel } from '@/app/lib/a2ui/blocks/heading-context.ts';
import {
  getVehicleSpec,
  smallestFittingVehicle,
  type VehicleId,
  type VehicleSpec,
} from '../../../../../shared/vehicle-catalog.ts';
import './vehicle-recommendation.css';

const VEHICLE_PHOTOS: Record<VehicleId, string> = {
  'premium-sedan':
    'https://storage.agentplace.io/e0VHlTd3a_RzHahBSo4CzxKNnQ71B1ULbaz-QLKvQ_M/9tx8mocried4/media/1796207885549-928db151-fbdb-416c-a78b-2e6c2d64f96d-vehicle-sedan-mers.1516e3a9.png',
  'premium-suv':
    'https://storage.agentplace.io/e0VHlTd3a_RzHahBSo4CzxKNnQ71B1ULbaz-QLKvQ_M/9tx8mocried4/media/1796207886690-b8f39daa-c0f5-4ceb-8131-083b03edc681-vehicle-suv-v2.b9b78037.png',
  'sprinter-van':
    'https://storage.agentplace.io/e0VHlTd3a_RzHahBSo4CzxKNnQ71B1ULbaz-QLKvQ_M/9tx8mocried4/media/1796207886107-bd53efaa-0f06-4b33-b695-0a2f7e4a5e28-vehicle-sprinter-v2.4c511c81.png',
};

const BODY_PATH: Record<VehicleId, string> = {
  'premium-sedan':
    'M48 156 55 145q5-7 20-10l68-8 31-29q14-14 33-17 29-5 61-1 22 2 37 18l28 29 57 7q21 3 33 18l8 8v6h-55c-2-16-14-28-30-28s-28 12-30 28H165c-2-16-14-28-29-28s-28 12-30 28H48z',
  'premium-suv':
    'M48 150 55 119q4-15 22-19l45-4 25-38q8-13 24-13h101q20 0 33 18l23 35 58 7q23 2 36 21l9 20v14h-60c-2-14-14-25-30-25s-28 11-30 25H166c-2-14-14-25-30-25s-28 11-30 25H48z',
  'sprinter-van':
    'M48 154V47q0-14 15-14h264q18 0 29 15l32 49 29 10q16 5 20 21v18h-46c-2-16-14-28-30-28s-28 12-30 28H158c-2-16-14-28-28-28s-28 12-30 28H48z',
};

const WINDOW_PATH: Record<VehicleId, string> = {
  'premium-sedan':
    'M156 122 181 99q12-12 27-14l14-1v38zm82-38 29 1q17 1 30 15l20 22h-79z',
  'premium-suv':
    'M133 91 154 60q4-8 13-8h40v39zm86-39h48q17 0 27 15l15 24h-90z',
  'sprinter-van':
    'M58 45h62q3 0 3 3v50q0 3-3 3H58z M139 45h63v56h-63z M218 45h70v56h-70z M304 45h29q8 0 13 9l22 47h-64z M359 49l23 64 7 2-26-66z',
};

const VEHICLE_DETAILS: Record<VehicleId, string> = {
  'premium-sedan': 'M230 84v40m78 1 26 4',
  'premium-suv': 'M213 52v103m90-57v58',
  'sprinter-van': 'M132 37v119m86-119v119m85-119v119',
};






const WHEEL_CENTERS: Record<VehicleId, [number, number]> = {
  'premium-sedan': [136, 346],
  'premium-suv': [136, 346],
  'sprinter-van': [130, 363],
};

const WHEEL_GEOMETRY: Record<VehicleId, { centerY: number; radius: number }> = {
  'premium-sedan': { centerY: 174, radius: 26 },
  'premium-suv': { centerY: 176, radius: 28 },
  'sprinter-van': { centerY: 174, radius: 26 },
};

export function VehicleImage({ vehicle, alt }: { vehicle: VehicleSpec; alt: string }) {
  const [failedVehicleId, setFailedVehicleId] = useState<VehicleId | null>(null);
  const photoUrl = VEHICLE_PHOTOS[vehicle.id];

  if (!photoUrl || failedVehicleId === vehicle.id) {
    return <VehicleSilhouette vehicle={vehicle} alt={alt} />;
  }

  return (
    <img
      src={photoUrl}
      alt={alt}
      className="block h-full w-full object-contain object-center"
      loading="lazy"
      decoding="async"
      onError={() => setFailedVehicleId(vehicle.id)}
    />
  );
}

function VehicleSilhouette({ vehicle, alt }: { vehicle: VehicleSpec; alt: string }) {
  const [rearWheel, frontWheel] = WHEEL_CENTERS[vehicle.id];
  const wheelGeometry = WHEEL_GEOMETRY[vehicle.id];
  const illustrationId = useId().replace(/:/g, '');
  const shadowFilterId = `vehicle-shadow-${illustrationId}`;

  return (
    <svg
      className="h-auto w-full"
      viewBox="0 0 480 230"
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={!alt}
      focusable="false"
    >
      <defs>
        <filter id={shadowFilterId} x="-15%" y="-300%" width="130%" height="700%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <ellipse
        cx="240"
        cy={wheelGeometry.centerY + wheelGeometry.radius + 1}
        rx="180"
        ry="5"
        className="fill-foreground/10"
        filter={`url(#${shadowFilterId})`}
      />
      <path
        d={BODY_PATH[vehicle.id]}
        className="fill-foreground/85 stroke-foreground/90"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d={WINDOW_PATH[vehicle.id]}
        className="fill-background stroke-background"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {vehicle.id === 'premium-suv' ? (
        <path
          d="M151 36h137m-127 0v9m117-9v9"
          className="fill-none stroke-foreground/35"
          strokeWidth="2.25"
          strokeLinecap="round"
        />
      ) : null}

      <path
        d={VEHICLE_DETAILS[vehicle.id]}
        className="fill-none stroke-background/45"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {[rearWheel, frontWheel].map((center) => (
        <g key={center} transform={`translate(${center} ${wheelGeometry.centerY})`}>
          <circle r={wheelGeometry.radius} className="fill-foreground" />
          <circle r={wheelGeometry.radius - 11} className="fill-background" />
          <circle r={wheelGeometry.radius - 19} className="fill-foreground/25" />
        </g>
      ))}
    </svg>
  );
}

function inquiryContext(
  vehicle: VehicleSpec,
  passengerCount: number,
  luggageCount: number,
  explanation: string,
  details: Record<string, string | undefined>,
): Record<string, unknown> {
  const context: Record<string, unknown> = {
    vehicleId: vehicle.id,
    passengerCount,
    luggageCount,
    passengerCapacity: vehicle.passengerCapacity,
    luggageCapacity: vehicle.luggageCapacity,
    explanation,
  };
  for (const [key, value] of Object.entries(details)) {
    if (value?.trim()) context[key] = value;
  }
  return context;
}

export const VehicleRecommendation: FC<A2uiNodeViewProps> = ({ node }) => {
  const api = useContext(A2uiSurfaceContext);
  const headingLevel = useContext(SurfaceHeadingLevel);
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  const intl = useIntl();

  const vehicle = getVehicleSpec(str(node.props.vehicleId));
  const passengerCount = num(node.props.passengerCount);
  const luggageCount = num(node.props.luggageCount);
  const explanation = str(node.props.explanation);
  const provisionalLabel = str(node.props.provisionalLabel);
  const passengerLabel = str(node.props.passengerLabel);
  const mobilePassengerLabel = str(node.props.mobilePassengerLabel) || passengerLabel;
  const luggageLabel = str(node.props.luggageLabel);
  const mobileLuggageLabel = str(node.props.mobileLuggageLabel) || luggageLabel;
  const compactCapacityLabel = str(node.props.compactCapacityLabel);
  const passengerCapacityLabel = str(node.props.passengerCapacityLabel);
  const luggageCapacityLabel = str(node.props.luggageCapacityLabel);
  const reviewLabel = str(node.props.reviewLabel);
  const vehiclePhotoAlt = str(node.props.vehiclePhotoAlt);
  const announcement = str(node.props.recommendationAnnouncement);

  if (
    !vehicle ||
    passengerCount === undefined ||
    luggageCount === undefined ||
    smallestFittingVehicle(passengerCount, luggageCount)?.id !== vehicle.id
  ) {
    return null;
  }

  const details = {
    pickupLocation: optStr(node.props.pickupLocation),
    destination: optStr(node.props.destination),
    pickupDate: optStr(node.props.pickupDate),
    pickupTime: optStr(node.props.pickupTime),
    flightNumber: optStr(node.props.flightNumber),
    specialRequirements: optStr(node.props.specialRequirements),
  };

  return (
    <>
      {announcement ? (
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {announcement}
        </p>
      ) : null}
      <ExploreContent
        node={node}
        subject={vehicle.name}
        selection={{ vehicleId: vehicle.id }}
        surrounding={{
          passengerCount,
          passengerCapacity: vehicle.passengerCapacity,
          luggageCount,
          luggageCapacity: vehicle.luggageCapacity,
          explanation,
        }}
        className="mx-auto w-full max-w-4xl min-w-0 rounded-3xl border border-border bg-card text-card-foreground shadow-elevated transition-colors duration-150 hover:bg-muted/60 focus-within:bg-muted/60 motion-reduce:transition-none"
      >
        <article className="@container/vehicle-card w-full min-w-0">
          <div className="grid min-w-0 grid-cols-1 @3xl/vehicle-card:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <figure className="flex aspect-[2/1] min-h-[140px] w-full items-center justify-center rounded-t-[inherit] bg-muted/40 p-3 sm:aspect-[1.8/1] sm:min-h-[145px] sm:p-6 @3xl/vehicle-card:aspect-auto @3xl/vehicle-card:min-h-[20rem] @3xl/vehicle-card:rounded-e-none @3xl/vehicle-card:rounded-s-[inherit]">
              <div
                key={vehicle.id}
                className="vehicle-recommendation__illustration-motion h-full w-full max-w-[420px]"
              >
                <VehicleImage vehicle={vehicle} alt={vehiclePhotoAlt} />
              </div>
            </figure>

            <div className="min-w-0 space-y-4 p-3 sm:space-y-5 sm:p-6 @3xl/vehicle-card:p-8">
              <div className="space-y-2">
                <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-primary/25 bg-primary/5 px-3 py-1.5 text-sm font-medium text-primary">
                  <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0">{provisionalLabel}</span>
                </span>
                <Heading className="break-normal text-balance font-plus-jakarta-sans text-xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
                  {vehicle.name}
                </Heading>
                <p className="max-w-prose break-normal text-base leading-relaxed text-muted-foreground">
                  {explanation}
                </p>
              </div>

              <dl className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4">
                <div className="min-w-0 rounded-2xl border border-border bg-background/80 p-3 sm:p-4">
                  <dt className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-foreground sm:gap-2 sm:text-sm">
                    <Users className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="whitespace-nowrap sm:hidden">{mobilePassengerLabel}</span>
                    <span className="hidden min-w-0 sm:inline">{passengerLabel}</span>
                  </dt>
                  <dd className="mt-2 min-w-0">
                    <span className="tabular-nums text-3xl font-semibold leading-none text-foreground">
                      {intl.formatNumber(passengerCount, { maximumFractionDigits: 0 })}
                    </span>
                    <span className="mt-1 block whitespace-nowrap text-xs text-muted-foreground sm:hidden">
                      {compactCapacityLabel}&nbsp;{intl.formatNumber(vehicle.passengerCapacity)}
                    </span>
                    <span className="mt-1 hidden break-normal text-sm text-muted-foreground sm:block">
                      {passengerCapacityLabel}: {intl.formatNumber(vehicle.passengerCapacity)}
                    </span>
                  </dd>
                </div>
                <div className="min-w-0 rounded-2xl border border-border bg-background/80 p-3 sm:p-4">
                  <dt className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-foreground sm:gap-2 sm:text-sm">
                    <Briefcase className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="whitespace-nowrap sm:hidden">{mobileLuggageLabel}</span>
                    <span className="hidden min-w-0 sm:inline">{luggageLabel}</span>
                  </dt>
                  <dd className="mt-2 min-w-0">
                    <span className="tabular-nums text-3xl font-semibold leading-none text-foreground">
                      {intl.formatNumber(luggageCount, { maximumFractionDigits: 0 })}
                    </span>
                    <span className="mt-1 block whitespace-nowrap text-xs text-muted-foreground sm:hidden">
                      {compactCapacityLabel}&nbsp;{intl.formatNumber(vehicle.luggageCapacity)}
                    </span>
                    <span className="mt-1 hidden break-normal text-sm text-muted-foreground sm:block">
                      {luggageCapacityLabel}: {intl.formatNumber(vehicle.luggageCapacity)}
                    </span>
                  </dd>
                </div>
              </dl>

              {reviewLabel ? (
                <button
                  type="button"
                  disabled={!api}
                  onClick={() =>
                    api?.dispatch(
                      'reviewInquiry',
                      inquiryContext(vehicle, passengerCount, luggageCount, explanation, details),
                      reviewLabel,
                    )
                  }
                  className="inline-flex min-h-11 w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-base font-semibold text-primary-foreground shadow-sm transition-colors duration-150 hover:bg-primary/90 active:bg-primary/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none @3xl/vehicle-card:w-auto"
                >
                  <span className="min-w-0">{reviewLabel}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
        </article>
      </ExploreContent>
    </>
  );
};
