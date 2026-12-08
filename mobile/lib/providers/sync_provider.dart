import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../services/sync_service.dart';
import '../utils/connectivity.dart';
import 'trip_provider.dart';

class SyncStatusState {
  final int pendingCount;
  final bool isOnline;
  final bool isSyncing;
  final DateTime? lastSyncedAt;

  const SyncStatusState({
    this.pendingCount = 0,
    this.isOnline = true,
    this.isSyncing = false,
    this.lastSyncedAt,
  });

  SyncStatusState copyWith({
    int? pendingCount,
    bool? isOnline,
    bool? isSyncing,
    DateTime? lastSyncedAt,
  }) {
    return SyncStatusState(
      pendingCount: pendingCount ?? this.pendingCount,
      isOnline: isOnline ?? this.isOnline,
      isSyncing: isSyncing ?? this.isSyncing,
      lastSyncedAt: lastSyncedAt ?? this.lastSyncedAt,
    );
  }
}

class SyncNotifier extends StateNotifier<SyncStatusState> {
  final SyncService _syncService;
  final ConnectivityService _connectivityService;
  StreamSubscription<bool>? _connSub;
  StreamSubscription<int>? _syncCompletedSub;

  SyncNotifier({
    required SyncService syncService,
    required ConnectivityService connectivityService,
  })  : _syncService = syncService,
        _connectivityService = connectivityService,
        super(const SyncStatusState()) {
    _init();
  }

  void _init() async {
    final bool initialOnline = await _connectivityService.isConnected();
    final int initialPending = await _syncService.getPendingCount();

    state = state.copyWith(
      isOnline: initialOnline,
      pendingCount: initialPending,
    );

    _connSub = _connectivityService.onConnectivityChanged.listen((bool online) {
      state = state.copyWith(isOnline: online);
      if (online) {
        triggerSync();
      }
    });

    _syncCompletedSub = _syncService.onSyncCompleted.listen((int synced) async {
      final int remaining = await _syncService.getPendingCount();
      state = state.copyWith(
        pendingCount: remaining,
        lastSyncedAt: synced > 0 ? DateTime.now() : state.lastSyncedAt,
      );
    });

    _syncService.startPeriodicSync();
  }

  Future<void> triggerSync() async {
    if (state.isSyncing) return;
    state = state.copyWith(isSyncing: true);

    final int synced = await _syncService.processSyncQueue();
    final int remaining = await _syncService.getPendingCount();

    state = state.copyWith(
      isSyncing: false,
      pendingCount: remaining,
      lastSyncedAt: synced > 0 ? DateTime.now() : state.lastSyncedAt,
    );
  }

  @override
  void dispose() {
    _connSub?.cancel();
    _syncCompletedSub?.cancel();
    super.dispose();
  }
}

final StateNotifierProvider<SyncNotifier, SyncStatusState> syncProvider =
    StateNotifierProvider<SyncNotifier, SyncStatusState>((Ref ref) {
  final SyncService syncService = ref.watch(syncServiceProvider);
  final ConnectivityService connectivityService = ref.watch(connectivityServiceProvider);
  return SyncNotifier(
    syncService: syncService,
    connectivityService: connectivityService,
  );
});
