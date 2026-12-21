const DELIVERY_FEE_PER_KM = 500;
const FEE_WITHOUT_DISTANCE = 500;

export function calculateDeliveryFee(distanceKm: number | undefined): number {
    return Math.round((distanceKm ?? 0) * DELIVERY_FEE_PER_KM) || FEE_WITHOUT_DISTANCE;
}
