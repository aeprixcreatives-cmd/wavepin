import 'dart:async';
import 'package:connectivity_plus/connectivity_plus.dart';

/// Connectivity utility to check and stream device internet status
class ConnectivityService {
  final Connectivity _connectivity = Connectivity();
  final StreamController<bool> _connectionChangeController =
      StreamController<bool>.broadcast();

  Stream<bool> get onConnectivityChanged => _connectionChangeController.stream;

  ConnectivityService() {
    _connectivity.onConnectivityChanged.listen(_checkStatus);
  }

  void _checkStatus(List<ConnectivityResult> results) {
    final bool isOnline = results.any((ConnectivityResult r) => r != ConnectivityResult.none);
    _connectionChangeController.add(isOnline);
  }

  /// Return true if any network interface is active
  Future<bool> isConnected() async {
    final List<ConnectivityResult> results = await _connectivity.checkConnectivity();
    return results.any((ConnectivityResult r) => r != ConnectivityResult.none);
  }

  void dispose() {
    _connectionChangeController.close();
  }
}
