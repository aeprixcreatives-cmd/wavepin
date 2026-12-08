import 'dart:async';
import 'package:dio/dio.dart';
import 'package:uuid/uuid.dart';
import '../models/sync_queue_item.dart';
import '../utils/connectivity.dart';
import 'api_service.dart';
import 'local_db_service.dart';

/// Sync service handles offline queueing and background batch sync to backend
class SyncService {
  final ApiService _apiService;
  final LocalDbService _localDbService;
  final ConnectivityService _connectivityService;

  Timer? _syncTimer;
  bool _isSyncing = false;
  final StreamController<int> _syncCompletedController = StreamController<int>.broadcast();
  final StreamController<Map<String, String>> _tripRemappedController =
      StreamController<Map<String, String>>.broadcast();

  Stream<int> get onSyncCompleted => _syncCompletedController.stream;
  Stream<Map<String, String>> get onTripRemapped => _tripRemappedController.stream;

  SyncService({
    ApiService? apiService,
    LocalDbService? localDbService,
    ConnectivityService? connectivityService,
  })  : _apiService = apiService ?? ApiService(),
        _localDbService = localDbService ?? LocalDbService(),
        _connectivityService = connectivityService ?? ConnectivityService();

  /// Start periodic sync process
  void startPeriodicSync({Duration interval = const Duration(seconds: 30)}) {
    _syncTimer?.cancel();
    _syncTimer = Timer.periodic(interval, (_) => processSyncQueue());
  }

  /// Stop periodic sync
  void stopPeriodicSync() {
    _syncTimer?.cancel();
    _syncTimer = null;
  }

  /// Queue a network request for later upload if offline
  Future<void> queueRequest({
    required String endpoint,
    required String method,
    required Map<String, dynamic> payload,
  }) async {
    final SyncQueueItem item = SyncQueueItem(
      id: const Uuid().v4(),
      endpoint: endpoint,
      method: method,
      payload: payload,
      createdAt: DateTime.now(),
    );

    await _localDbService.addToSyncQueue(item);

    // If online, attempt immediate sync
    final bool isOnline = await _connectivityService.isConnected();
    if (isOnline) {
      unawaited(processSyncQueue());
    }
  }

  String _rewriteString(String input, Map<String, String> remap) {
    String result = input;
    remap.forEach((String localId, String serverId) {
      result = result.replaceAll(localId, serverId);
    });
    return result;
  }

  /// Process all pending queued requests in FIFO order
  Future<int> processSyncQueue() async {
    if (_isSyncing) return 0;

    final bool isOnline = await _connectivityService.isConnected();
    if (!isOnline) return 0;

    _isSyncing = true;
    int syncedCount = 0;
    final Map<String, String> tripIdRemap = <String, String>{};

    try {
      final List<SyncQueueItem> queue = await _localDbService.getPendingSyncQueue();

      for (final SyncQueueItem item in queue) {
        try {
          final String targetEndpoint = _rewriteString(item.endpoint, tripIdRemap);
          final Map<String, dynamic> requestPayload = Map<String, dynamic>.from(item.payload);
          final String? localTripId = requestPayload.remove('_localTripId') as String? ??
              requestPayload.remove('localTripId') as String?;
          final String? localEventId = requestPayload.remove('_localEventId') as String?;

          if (requestPayload['tripId'] is String) {
            requestPayload['tripId'] = _rewriteString(
              requestPayload['tripId'] as String,
              tripIdRemap,
            );
          }

          Response<dynamic>? response;
          if (item.method == 'POST') {
            response = await _apiService.post<dynamic>(targetEndpoint, data: requestPayload);
          } else if (item.method == 'PUT') {
            response = await _apiService.put<dynamic>(targetEndpoint, data: requestPayload);
          } else if (item.method == 'PATCH') {
            response = await _apiService.patch<dynamic>(targetEndpoint, data: requestPayload);
          } else if (item.method == 'DELETE') {
            response = await _apiService.delete<dynamic>(targetEndpoint, data: requestPayload);
          }

          if (targetEndpoint == '/trips/start' && localTripId != null && response?.data is Map) {
            final Map<String, dynamic> raw = Map<String, dynamic>.from(response!.data as Map);
            final Map<String, dynamic> data =
                raw['data'] is Map ? Map<String, dynamic>.from(raw['data'] as Map) : raw;
            final Map<String, dynamic> tripJson =
                data['trip'] is Map ? Map<String, dynamic>.from(data['trip'] as Map) : data;
            final String? serverTripId = tripJson['id'] as String?;
            if (serverTripId != null && serverTripId.isNotEmpty) {
              await _localDbService.remapTripId(localTripId, serverTripId);
              tripIdRemap[localTripId] = serverTripId;
              _tripRemappedController.add(<String, String>{
                'localTripId': localTripId,
                'serverTripId': serverTripId,
              });
            }
          } else if (targetEndpoint.startsWith('/trips/') && targetEndpoint.endsWith('/end')) {
            final List<String> parts = targetEndpoint.split('/');
            if (parts.length >= 4) {
              await _localDbService.markTripSynced(parts[2]);
            }
          }

          if (localEventId != null && localEventId.isNotEmpty) {
            await _localDbService.markEventSynced(localEventId);
          }

          // Successfully uploaded, remove from local queue
          await _localDbService.removeSyncQueueItem(item.id);
          syncedCount++;
        } on DioException catch (e) {
          final int? status = e.response?.statusCode;
          // Drop permanent 4xx errors (except 401/408/429) or items exceeding 5 retries
          if ((status != null && status >= 400 && status < 500 && status != 401 && status != 408 && status != 429) ||
              item.retryCount >= 5) {
            await _localDbService.removeSyncQueueItem(item.id);
          } else {
            await _localDbService.incrementSyncRetry(item.id, e.message ?? e.toString());
          }
        } catch (e) {
          await _localDbService.incrementSyncRetry(item.id, e.toString());
        }
      }
    } finally {
      _isSyncing = false;
      if (syncedCount > 0 && !_syncCompletedController.isClosed) {
        _syncCompletedController.add(syncedCount);
      }
    }

    return syncedCount;
  }

  Future<int> getPendingCount() async {
    return await _localDbService.getUnsyncedCount();
  }

  void dispose() {
    stopPeriodicSync();
    _syncCompletedController.close();
    _tripRemappedController.close();
  }
}
