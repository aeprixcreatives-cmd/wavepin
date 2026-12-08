import 'dart:async';
import 'package:socket_io_client/socket_io_client.dart' as io;
import '../config/constants.dart';

/// Socket.IO client service managing real-time bidirectional communication
/// with backend for passenger counts, GPS updates, and alerts
class SocketService {
  io.Socket? _socket;
  final Set<String> _subscribedTrips = <String>{};
  final Set<String> _subscribedVehicles = <String>{};
  final StreamController<Map<String, dynamic>> _passengerUpdatesController =
      StreamController<Map<String, dynamic>>.broadcast();
  final StreamController<Map<String, dynamic>> _discrepancyAlertsController =
      StreamController<Map<String, dynamic>>.broadcast();
  final StreamController<Map<String, dynamic>> _cvHeartbeatController =
      StreamController<Map<String, dynamic>>.broadcast();
  final StreamController<bool> _connectionStateController =
      StreamController<bool>.broadcast();

  Stream<Map<String, dynamic>> get passengerUpdates => _passengerUpdatesController.stream;
  Stream<Map<String, dynamic>> get discrepancyAlerts => _discrepancyAlertsController.stream;
  Stream<Map<String, dynamic>> get cvHeartbeats => _cvHeartbeatController.stream;
  Stream<bool> get isConnectedStream => _connectionStateController.stream;

  bool get isConnected => _socket?.connected ?? false;

  Map<String, dynamic>? _asStringMap(dynamic data) {
    if (data is Map) {
      return Map<String, dynamic>.from(data);
    }
    return null;
  }

  /// Connect to the Socket.IO server
  void connect({String? authToken}) {
    if (_socket != null && _socket!.connected) return;

    final Map<String, dynamic> authOptions = <String, dynamic>{};
    if (authToken != null) {
      authOptions['token'] = authToken;
    }

    _socket = io.io(
      AppConstants.wsUrl,
      io.OptionBuilder()
          .setTransports(<String>['websocket', 'polling'])
          .enableAutoConnect()
          .enableReconnection()
          .setReconnectionDelay(2000)
          .setReconnectionAttempts(10)
          .setAuth(authOptions)
          .build(),
    );

    _socket?.onConnect((_) {
      _connectionStateController.add(true);
      for (final String tripId in _subscribedTrips) {
        _socket?.emit('subscribe:trip', tripId);
      }
      for (final String vehicleId in _subscribedVehicles) {
        _socket?.emit('subscribe:vehicle', vehicleId);
      }
    });

    _socket?.onDisconnect((_) {
      _connectionStateController.add(false);
    });

    // Listen to backend events
    _socket?.on('passenger:update', (dynamic data) {
      final Map<String, dynamic>? parsed = _asStringMap(data);
      if (parsed != null) {
        _passengerUpdatesController.add(parsed);
      }
    });

    _socket?.on('discrepancy:alert', (dynamic data) {
      final Map<String, dynamic>? parsed = _asStringMap(data);
      if (parsed != null) {
        _discrepancyAlertsController.add(parsed);
      }
    });

    _socket?.on('cv:heartbeat', (dynamic data) {
      final Map<String, dynamic>? parsed = _asStringMap(data);
      if (parsed != null) {
        _cvHeartbeatController.add(parsed);
      }
    });
  }

  /// Emit vehicle location
  void emitLocation({
    required String vehicleId,
    required String? tripId,
    required double latitude,
    required double longitude,
    double? speed,
    double? heading,
  }) {
    if (!isConnected) return;
    _socket?.emit('vehicle:location', <String, dynamic>{
      'vehicleId': vehicleId,
      'tripId': tripId,
      'latitude': latitude,
      'longitude': longitude,
      'speed': speed ?? 0.0,
      'heading': heading ?? 0.0,
      'timestamp': DateTime.now().toIso8601String(),
    });
  }

  /// Emit manual passenger event
  void emitPassengerEvent({
    required String tripId,
    required String eventType,
    required int count,
    required double fareAmount,
  }) {
    if (!isConnected) return;
    _socket?.emit('passenger:update', <String, dynamic>{
      'tripId': tripId,
      'eventType': eventType,
      'count': count,
      'fareAmount': fareAmount,
      'timestamp': DateTime.now().toIso8601String(),
    });
  }

  /// Subscribe to trip and vehicle rooms on backend
  void subscribeToTrip(String tripId) {
    _subscribedTrips.add(tripId);
    if (isConnected) {
      _socket?.emit('subscribe:trip', tripId);
    }
  }

  void unsubscribeFromTrip(String tripId) {
    _subscribedTrips.remove(tripId);
    if (isConnected) {
      _socket?.emit('unsubscribe:trip', tripId);
    }
  }

  void subscribeToVehicle(String vehicleId) {
    _subscribedVehicles.add(vehicleId);
    if (isConnected) {
      _socket?.emit('subscribe:vehicle', vehicleId);
    }
  }

  void unsubscribeFromVehicle(String vehicleId) {
    _subscribedVehicles.remove(vehicleId);
    if (isConnected) {
      _socket?.emit('unsubscribe:vehicle', vehicleId);
    }
  }

  /// Disconnect socket
  void disconnect() {
    _subscribedTrips.clear();
    _subscribedVehicles.clear();
    _socket?.disconnect();
    _socket?.dispose();
    _socket = null;
    _connectionStateController.add(false);
  }

  void dispose() {
    disconnect();
    _passengerUpdatesController.close();
    _discrepancyAlertsController.close();
    _cvHeartbeatController.close();
    _connectionStateController.close();
  }
}
