import 'dart:async';
import 'package:geolocator/geolocator.dart';
import '../config/constants.dart';

/// GPS Service to manage foreground and background location tracking
class GpsService {
  StreamSubscription<Position>? _positionSubscription;
  final StreamController<Position> _positionController =
      StreamController<Position>.broadcast();

  Stream<Position> get positionStream => _positionController.stream;
  Position? lastKnownPosition;

  /// Check and request required location permissions
  Future<bool> checkAndRequestPermissions() async {
    bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) {
      return false;
    }

    LocationPermission permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied) {
        return false;
      }
    }

    if (permission == LocationPermission.deniedForever) {
      return false;
    }

    return true;
  }

  /// Fetch single current GPS position
  Future<Position?> getCurrentPosition() async {
    final bool hasPermission = await checkAndRequestPermissions();
    if (!hasPermission) return null;

    try {
      final Position pos = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
        timeLimit: const Duration(seconds: 10),
      );
      lastKnownPosition = pos;
      return pos;
    } catch (_) {
      return await Geolocator.getLastKnownPosition();
    }
  }

  /// Start streaming position updates for trip tracking
  Future<bool> startTracking({
    void Function(Position position)? onPositionChanged,
  }) async {
    final bool hasPermission = await checkAndRequestPermissions();
    if (!hasPermission) return false;

    await stopTracking();

    const LocationSettings locationSettings = LocationSettings(
      accuracy: LocationAccuracy.high,
      distanceFilter: AppConstants.gpsDistanceFilterMeters,
    );

    _positionSubscription = Geolocator.getPositionStream(
      locationSettings: locationSettings,
    ).listen((Position position) {
      lastKnownPosition = position;
      _positionController.add(position);
      if (onPositionChanged != null) {
        onPositionChanged(position);
      }
    });

    return true;
  }

  /// Stop streaming position updates
  Future<void> stopTracking() async {
    await _positionSubscription?.cancel();
    _positionSubscription = null;
  }

  void dispose() {
    stopTracking();
    _positionController.close();
  }
}
