import { AlertSeverity } from '@/types/enums';

export interface PassengerCountRecord {
  timestamp: Date | string;
  count: number;
  direction: 'BOARDING' | 'ALIGHTING';
}

export interface ReconciliationResult {
  manualBoarding: number;
  manualAlighting: number;
  cvBoarding: number;
  cvAlighting: number;
  diffBoarding: number;
  diffAlighting: number;
  totalDiff: number;
  discrepancyDetected: boolean;
  severity: AlertSeverity;
  reason?: string;
}

/**
 * Reconciles manual conductor counts against computer vision automated detections.
 * Evaluates counts within a given tolerance threshold.
 */
export const reconcilePassengerCounts = (
  manualEvents: PassengerCountRecord[],
  cvEvents: PassengerCountRecord[],
  thresholdTolerance = 0.15, // 15% discrepancy tolerance
): ReconciliationResult => {
  // Aggregate manual counts
  const manualBoarding = manualEvents
    .filter((e) => e.direction === 'BOARDING')
    .reduce((acc, curr) => acc + curr.count, 0);

  const manualAlighting = manualEvents
    .filter((e) => e.direction === 'ALIGHTING')
    .reduce((acc, curr) => acc + curr.count, 0);

  // Aggregate CV counts
  const cvBoarding = cvEvents
    .filter((e) => e.direction === 'BOARDING')
    .reduce((acc, curr) => acc + curr.count, 0);

  const cvAlighting = cvEvents
    .filter((e) => e.direction === 'ALIGHTING')
    .reduce((acc, curr) => acc + curr.count, 0);

  const diffBoarding = Math.abs(manualBoarding - cvBoarding);
  const diffAlighting = Math.abs(manualAlighting - cvAlighting);
  const totalDiff = diffBoarding + diffAlighting;

  const baseline = Math.max(manualBoarding + manualAlighting, cvBoarding + cvAlighting, 1);
  const discrepancyRatio = totalDiff / baseline;

  const discrepancyDetected = discrepancyRatio > thresholdTolerance && totalDiff >= 2;

  let severity: AlertSeverity = AlertSeverity.LOW;
  if (discrepancyRatio > 0.4 || totalDiff > 10) {
    severity = AlertSeverity.CRITICAL;
  } else if (discrepancyRatio > 0.25 || totalDiff > 5) {
    severity = AlertSeverity.HIGH;
  } else if (discrepancyRatio > thresholdTolerance) {
    severity = AlertSeverity.MEDIUM;
  }

  let reason: string | undefined;
  if (discrepancyDetected) {
    reason = `Detected count mismatch (${totalDiff} passengers, ${(discrepancyRatio * 100).toFixed(1)}% discrepancy)`;
  }

  return {
    manualBoarding,
    manualAlighting,
    cvBoarding,
    cvAlighting,
    diffBoarding,
    diffAlighting,
    totalDiff,
    discrepancyDetected,
    severity,
    reason,
  };
};
