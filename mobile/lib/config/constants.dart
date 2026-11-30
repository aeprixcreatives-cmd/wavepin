/// Application-wide constants for PasaHero mobile app
class AppConstants {
  AppConstants._();

  // App Metadata
  static const String appName = 'PasaHero';
  static const String appVersion = '1.0.0';

  // API & Network Endpoints
  // Replace with local IP (e.g., http://10.0.2.2:4000 for Android emulator or LAN IP for physical device)
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:4000/api/v1',
  );

  static const String wsUrl = String.fromEnvironment(
    'WS_URL',
    defaultValue: 'http://10.0.2.2:4000',
  );

  static const String cvModuleUrl = String.fromEnvironment(
    'CV_MODULE_URL',
    defaultValue: 'http://10.0.2.2:8080',
  );

  // Timeouts (milliseconds)
  static const int connectTimeoutMs = 15000;
  static const int receiveTimeoutMs = 15000;

  // Background and Tracking Intervals
  static const int gpsIntervalSeconds = 5;
  static const int gpsDistanceFilterMeters = 5;
  static const int syncIntervalSeconds = 30;
  static const int heartbeatIntervalSeconds = 15;

  // Storage Keys
  static const String keyAuthToken = 'pasahero_auth_token';
  static const String keyRefreshToken = 'pasahero_refresh_token';
  static const String keyUserData = 'pasahero_user_data';
  static const String keyActiveTripId = 'pasahero_active_trip_id';
  static const String keyVehicleId = 'pasahero_vehicle_id';
  static const String keyCvModuleEnabled = 'pasahero_cv_module_enabled';

  // Default Fare Configurations
  static const double defaultBaseFare = 15.0; // Standard jeepney/bus base fare PHP
  static const double defaultPerKmRate = 2.0;  // Rate per additional km
  static const double defaultDiscountPercent = 0.20; // 20% discount for Student/PWD/Senior
}
