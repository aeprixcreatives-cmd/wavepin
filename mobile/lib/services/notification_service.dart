/// Notification and haptic feedback service for PasaHero
class NotificationService {
  NotificationService._();
  static final NotificationService instance = NotificationService._();

  /// Initialize local notification channels
  Future<void> initialize() async {
    // TODO: Configure flutter_local_notifications if added to native manifests
  }

  /// Trigger a discrepancy warning when manual and CV counts differ significantly
  Future<void> showDiscrepancyAlert({
    required int manualCount,
    required int cvCount,
    required String message,
  }) async {
    // TODO: Trigger sound, local notification, and vibration
  }

  /// Provide tactile haptic feedback for large counter buttons (+1 Board, -1 Alight)
  void triggerTapFeedback() {
    // HapticFeedback.mediumImpact() can be used here
  }

  /// Provide warning vibration on overcapacity or discrepancy
  void triggerAlertFeedback() {
    // HapticFeedback.heavyImpact() can be used here
  }
}
