import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../models/trip.dart';
import '../services/api_service.dart';
import '../services/local_db_service.dart';
import '../services/sync_service.dart';
import 'auth_provider.dart';

final Provider<LocalDbService> localDbServiceProvider = Provider<LocalDbService>((Ref ref) {
  return LocalDbService();
});

final Provider<SyncService> syncServiceProvider = Provider<SyncService>((Ref ref) {
  final ApiService apiService = ref.watch(apiServiceProvider);
  final LocalDbService localDbService = ref.watch(localDbServiceProvider);
  return SyncService(apiService: apiService, localDbService: localDbService);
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

  TripNotifier({
    required ApiService apiService,
    required LocalDbService localDbService,
    required SyncService syncService,
  })  : _apiService = apiService,
        _localDbService = localDbService,
        _syncService = syncService,
        super(const TripState()) {
    loadActiveTrip();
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
      final response = await _apiService.get('/trips/active');
      if (response.statusCode == 200 && response.data != null) {
        final tripData = response.data['trip'] ?? response.data;
        if (tripData != null && tripData is Map<String, dynamic>) {
          final Trip trip = Trip.fromJson(tripData);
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
  }) async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    final String tripId = const Uuid().v4();
    final Trip newTrip = Trip(
      id: tripId,
      vehicleId: vehicleId,
      driverId: driverId,
      routeId: routeId,
      routeName: routeName,
      startTime: DateTime.now(),
      status: TripStatus.active,
      isSynced: false,
    );

    // Save locally
    await _localDbService.insertTrip(newTrip);
    state = state.copyWith(activeTrip: newTrip, isLoading: false);

    // Queue or post to backend
    await _syncService.queueRequest(
      endpoint: '/trips/start',
      method: 'POST',
      payload: newTrip.toJson(),
    );

    return true;
  }

  /// End current active trip
  Future<bool> endTrip() async {
    final Trip? current = state.activeTrip;
    if (current == null) return false;

    state = state.copyWith(isLoading: true);
    final Trip completedTrip = current.copyWith(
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
      endpoint: '/trips/end',
      method: 'POST',
      payload: completedTrip.toJson(),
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
