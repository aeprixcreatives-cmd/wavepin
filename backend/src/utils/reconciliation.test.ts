import { reconcilePassengerCounts } from './reconciliation';
import { AlertSeverity } from '@/types/enums';

describe('reconcilePassengerCounts', () => {
  it('returns no discrepancy when manual and CV counts match within 15% tolerance', () => {
    const manual = [{ timestamp: new Date(), count: 10, direction: 'BOARDING' as const }];
    const cv = [{ timestamp: new Date(), count: 11, direction: 'BOARDING' as const }];

    const res = reconcilePassengerCounts(manual, cv);
    expect(res.totalDiff).toBe(1);
    expect(res.discrepancyDetected).toBe(false);
  });

  it('detects MEDIUM/HIGH/CRITICAL discrepancies accurately', () => {
    const manual = [{ timestamp: new Date(), count: 10, direction: 'BOARDING' as const }];
    const cvCritical = [{ timestamp: new Date(), count: 22, direction: 'BOARDING' as const }];

    const res = reconcilePassengerCounts(manual, cvCritical);
    expect(res.discrepancyDetected).toBe(true);
    expect(res.totalDiff).toBe(12);
    expect(res.severity).toBe(AlertSeverity.CRITICAL);
  });
});
