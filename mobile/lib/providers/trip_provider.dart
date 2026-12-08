import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../models/trip.dart';
import '../services/api_service.dart';
import '../services/local_db_service.dart';
import '../services/sync_service.dart';
import '../utils/connectivity.dart';
import 'auth_provider.dart';

final Provider<ConnectivityService> connectivityServiceProvider =
    Provider<ConnectivityService>((Ref ref) {
  final ConnectivityService service = ConnectivityService();
  ref.onDispose(() => service.dispose());
  return service;
});

final Provider<LocalDbService> localDbServiceProvider = Provider<LocalDbService>((Ref ref) {
  return LocalDbService();
});

final Provider<SyncService> syncServiceProvider = Provider<SyncService>((Ref ref) {
  final ApiService apiService = ref.watch(apiServiceProvider);
  final LocalDbService localDbService = ref.watch(localDbServiceProvider);
  final ConnectivityService connectivityService = ref.watch(connectivityServiceProvider);
  final SyncService syncService = SyncService(
    apiService: apiService,
    localDbService: localDbService,
    connectivityService: connectivityService,
  );
  ref.onDispose(() => syncService.dispose());
  return syncService;
});

class TripState {
  final Trip? activeTrip;
  final bool isLoading;
  final String? errorMessage;
  final List<Trip> tripHistory;

  const TripState({
    this.activeTrip,
    this.isLoading = false,
    this.errorMessage,
    this.tripHistory = const <Trip>[],
  });

  TripState copyWith({
    Trip? activeTrip,
    bool? isLoading,
    String? errorMessage,
    List<Trip>? tripHistory,
    bool clearActiveTrip = false,
  }) {
    return TripState(
      activeTrip: clearActiveTrip ? null : (activeTrip ?? this.activeTrip),
      isLoading: isLoading ?? this.isLoading,
      errorMessage: errorMessage,
      tripHistory: tripHistory ?? this.tripHistory,
    );
  }
}

class TripNotifier extends StateNotifier<TripState> {
  final ApiService _apiService;
  final LocalDbService _localDbService;
  final SyncService _syncService;
  StreamSubscription<Map<String, String>>? _remapSub;

  TripNotifier({
    required ApiService apiService,
    required LocalDbService localDbService,
    required SyncService syncService,
  })  : _apiService = apiService,
        _localDbService = localDbService,
        _syncService = syncService,
        super(const TripState()) {
    _remapSub = _syncService.onTripRemapped.listen((Map<String, String> remap) {
      if (state.activeTrip?.id == remap['localTripId']) {
        loadActiveTrip();
      }
    });
    loadActiveTrip();
  }

  @override
  void dispose() {
    _remapSub?.cancel();
    super.dispose();
  }

  /// Check SQLite or backend for any ongoing active trip
  Future<void> loadActiveTrip() async {
    state = state.copyWith(isLoading: true);
    try {
      final Trip? localTrip = await _localDbService.getActiveTrip();
      if (localTrip != null) {
        state = state.copyWith(activeTrip: localTrip, isLoading: false);
        return;
      }

      // Try fetching active trip from backend
      final response = await _apiService.get<dynamic>('/trips/active');
      if (response.statusCode == 200 && response.data != null) {
        final Map<String, dynamic> raw = response.data as Map<String, dynamic>;
        final Map<String, dynamic> data =
            raw['data'] is Map<String, dynamic> ? raw['data'] as Map<String, dynamic> : raw;
        final dynamic tripsList = data['trips'];
        if (tripsList is List && tripsList.isNotEmpty && tripsList.first is Map<String, dynamic>) {
          final Trip trip = Trip.fromJson(tripsList.first as Map<String, dynamic>);
          await _localDbService.insertTrip(trip);
          state = state.copyWith(activeTrip: trip, isLoading: false);
          return;
        }
      }
    } catch (_) {
      // Offline fallback
    }
    state = state.copyWith(isLoading: false);
  }

  /// Start a new trip
  Future<bool> startTrip({
    required String vehicleId,
    required String driverId,
    required String routeId,
    String? routeName,
    int initialPassengerCount = 0,
  }) async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    final Map<String, dynamic> startPayload = <String, dynamic>{
      'vehicleId': vehicleId,
      'routeId': routeId,
      'driverId': driverId,
      'initialPassengerCount': initialPassengerCount,
    };

    try {
      // Prefer immediate server trip creation so we use the authoritative trip ID
      final response = await _apiService.post<dynamic>('/trips/start', data: startPayload);
      if (response.statusCode == 201 && response.data != null) {
        final Map<String, dynamic> raw = response.data as Map<String, dynamic>;
        final Map<String, dynamic> data =
            raw['data'] is Map<String, dynamic> ? raw['data'] as Map<String, dynamic> : raw;
        final Map<String, dynamic> tripJson =
            data['trip'] is Map<String, dynamic> ? data['trip'] as Map<String, dynamic> : data;
        final Trip serverTrip = Trip.fromJson(tripJson).copyWith(
          routeName: routeName ?? tripJson['route']?['name'] as String?,
          isSynced: true,
        );
        await _localDbService.insertTrip(serverTrip);
        state = state.copyWith(activeTrip: serverTrip, isLoading: false);
        return true;
      }
    } catch (_) {
      // Fallback to offline local trip + sync queue when disconnected
    }

    final String tripId = const Uuid().v4();
    final Trip newTrip = Trip(
      id: tripId,
      vehicleId: vehicleId,
      driverId: driverId,
      routeId: routeId,
      routeName: routeName,
      startTime: DateTime.now(),
      status: TripStatus.active,
      initialPassengerCount: initialPassengerCount,
      currentPassengerCount: initialPassengerCount,
      totalBoarded: initialPassengerCount,
      isSynced: false,
    );

    await _localDbService.insertTrip(newTrip);
    state = state.copyWith(activeTrip: newTrip, isLoading: false);

    await _syncService.queueRequest(
      endpoint: '/trips/start',
      method: 'POST',
      payload: <String, dynamic>{
        ...startPayload,
        '_localTripId': tripId,
      },
    );

    return true;
  }

  /// End current active trip
  Future<bool> endTrip() async {
    final Trip? current = state.activeTrip;
    if (current == null) return false;

    state = state.copyWith(isLoading: true);
    final Trip latest = await _localDbService.getTripById(current.id) ?? current;
    final Trip completedTrip = latest.copyWith(
      endTime: DateTime.now(),
      status: TripStatus.completed,
      isSynced: false,
    );

    await _localDbService.updateTrip(completedTrip);
    state = state.copyWith(
      clearActiveTrip: true,
      isLoading: false,
      tripHistory: <Trip>[completedTrip, ...state.tripHistory],
    );

    await _syncService.queueRequest(
      endpoint: '/trips/${latest.id}/end',
      method: 'POST',
      payload: <String, dynamic>{},
    );

    return true;
  }

  /// Fetch past trips history
  Future<void> fetchTripHistory() async {
    try {
      final List<Trip> trips = await _localDbService.getTripHistory();
      state = state.copyWith(tripHistory: trips);
    } catch (e) {
      state = state.copyWith(errorMessage: e.toString());
    }
  }
}

final StateNotifierProvider<TripNotifier, TripState> tripProvider =
    StateNotifierProvider<TripNotifier, TripState>((Ref ref) {
  final ApiService api = ref.watch(apiServiceProvider);
  final LocalDbService localDb = ref.watch(localDbServiceProvider);
  final SyncService sync = ref.watch(syncServiceProvider);
  return TripNotifier(
    apiService: api,
    localDbService: localDb,
    syncService: sync,
  );
});
