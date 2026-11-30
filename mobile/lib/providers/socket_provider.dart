import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../services/socket_service.dart';
import 'auth_provider.dart';

final Provider<SocketService> socketServiceProvider = Provider<SocketService>((Ref ref) {
  final SocketService service = SocketService();
  final AuthState authState = ref.watch(authProvider);

  if (authState.isAuthenticated && authState.token != null) {
    service.connect(authToken: authState.token);
  }

  ref.onDispose(() => service.dispose());
  return service;
});

final StreamProvider<bool> socketConnectionStreamProvider =
    StreamProvider<bool>((Ref ref) {
  final SocketService socketService = ref.watch(socketServiceProvider);
  return socketService.isConnectedStream;
});

final StreamProvider<Map<String, dynamic>> passengerUpdatesStreamProvider =
    StreamProvider<Map<String, dynamic>>((Ref ref) {
  final SocketService socketService = ref.watch(socketServiceProvider);
  return socketService.passengerUpdates;
});

final StreamProvider<Map<String, dynamic>> discrepancyAlertsStreamProvider =
    StreamProvider<Map<String, dynamic>>((Ref ref) {
  final SocketService socketService = ref.watch(socketServiceProvider);
  return socketService.discrepancyAlerts;
});
