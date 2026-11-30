import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import '../services/gps_service.dart';

final Provider<GpsService> gpsServiceProvider = Provider<GpsService>((Ref ref) {
  final GpsService service = GpsService();
  ref.onDispose(() => service.dispose());
  return service;
});

final StreamProvider<Position> gpsPositionStreamProvider =
    StreamProvider<Position>((Ref ref) {
  final GpsService gpsService = ref.watch(gpsServiceProvider);
  gpsService.startTracking();
  return gpsService.positionStream;
});

final FutureProvider<Position?> currentPositionProvider =
    FutureProvider<Position?>((Ref ref) async {
  final GpsService gpsService = ref.watch(gpsServiceProvider);
  return await gpsService.getCurrentPosition();
});
