import 'dart:async';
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

  /// Process all pending queued requests in FIFO order
  Future<int> processSyncQueue() async {
    if (_isSyncing) return 0;

    final bool isOnline = await _connectivityService.isConnected();
    if (!isOnline) return 0;

    _isSyncing = true;
    int syncedCount = 0;

    try {
      final List<SyncQueueItem> queue = await _localDbService.getPendingSyncQueue();

      for (final SyncQueueItem item in queue) {
        try {
          if (item.method == 'POST') {
            await _apiService.post(item.endpoint, data: item.payload);
          } else if (item.method == 'PUT') {
            await _apiService.put(item.endpoint, data: item.payload);
          } else if (item.method == 'PATCH') {
            await _apiService.patch(item.endpoint, data: item.payload);
          } else if (item.method == 'DELETE') {
            await _apiService.delete(item.endpoint, data: item.payload);
          }

          // Successfully uploaded, remove from local queue
          await _localDbService.removeSyncQueueItem(item.id);
          syncedCount++;
        } catch (e) {
          // Increment retry count and log error
          await _localDbService.incrementSyncRetry(item.id, e.toString());
        }
      }
    } finally {
      _isSyncing = false;
    }

    return syncedCount;
  }

  Future<int> getPendingCount() async {
    return await _localDbService.getUnsyncedCount();
  }

  void dispose() {
    stopPeriodicSync();
  }
}
