import 'package:sqflite/sqflite.dart';
import '../database/app_database.dart';
import '../models/trip.dart';
import '../models/passenger_event.dart';
import '../models/sync_queue_item.dart';
import '../models/vehicle.dart';

/// Local SQLite service providing CRUD for offline events, trips, and sync items
class LocalDbService {
  final AppDatabase _dbProvider = AppDatabase.instance;

  // TRIPS
  Future<void> insertTrip(Trip trip) async {
    final Database db = await _dbProvider.database;
    await db.insert(
      'trips',
      trip.toSqliteMap(),
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<Trip?> getTripById(String id) async {
    final Database db = await _dbProvider.database;
    final List<Map<String, dynamic>> results = await db.query(
      'trips',
      where: 'id = ?',
      whereArgs: <dynamic>[id],
      limit: 1,
    );
    if (results.isNotEmpty) {
      return Trip.fromJson(results.first);
    }
    return null;
  }

  Future<Trip?> getActiveTrip() async {
    final Database db = await _dbProvider.database;
    final List<Map<String, dynamic>> results = await db.query(
      'trips',
      where: 'status = ?',
      whereArgs: <dynamic>['ACTIVE'],
      orderBy: 'start_time DESC',
      limit: 1,
    );
    if (results.isNotEmpty) {
      return Trip.fromJson(results.first);
    }
    return null;
  }

  Future<List<Trip>> getTripHistory({int limit = 50}) async {
    final Database db = await _dbProvider.database;
    final List<Map<String, dynamic>> results = await db.query(
      'trips',
      orderBy: 'start_time DESC',
      limit: limit,
    );
    return results.map((Map<String, dynamic> map) => Trip.fromJson(map)).toList();
  }

  Future<void> updateTrip(Trip trip) async {
    final Database db = await _dbProvider.database;
    await db.update(
      'trips',
      trip.toSqliteMap(),
      where: 'id = ?',
      whereArgs: <dynamic>[trip.id],
    );
  }

  // PASSENGER EVENTS
  Future<void> insertPassengerEvent(PassengerEvent event) async {
    final Database db = await _dbProvider.database;
    await db.insert(
      'passenger_events',
      event.toSqliteMap(),
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<List<PassengerEvent>> getEventsForTrip(String tripId) async {
    final Database db = await _dbProvider.database;
    final List<Map<String, dynamic>> results = await db.query(
      'passenger_events',
      where: 'trip_id = ?',
      whereArgs: <dynamic>[tripId],
      orderBy: 'timestamp ASC',
    );
    return results.map((Map<String, dynamic> map) => PassengerEvent.fromJson(map)).toList();
  }

  Future<void> markEventSynced(String eventId) async {
    final Database db = await _dbProvider.database;
    await db.update(
      'passenger_events',
      <String, dynamic>{'is_synced': 1},
      where: 'id = ?',
      whereArgs: <dynamic>[eventId],
    );
  }

  Future<void> markTripSynced(String tripId) async {
    final Database db = await _dbProvider.database;
    await db.update(
      'trips',
      <String, dynamic>{'is_synced': 1},
      where: 'id = ?',
      whereArgs: <dynamic>[tripId],
    );
  }

  Future<void> remapTripId(String localTripId, String serverTripId) async {
    if (localTripId == serverTripId) {
      await markTripSynced(serverTripId);
      return;
    }

    final Database db = await _dbProvider.database;
    await db.transaction((Transaction txn) async {
      final List<Map<String, dynamic>> existing = await txn.query(
        'trips',
        where: 'id = ?',
        whereArgs: <dynamic>[localTripId],
        limit: 1,
      );

      if (existing.isNotEmpty) {
        final Map<String, dynamic> row = Map<String, dynamic>.from(existing.first);
        row['id'] = serverTripId;
        row['is_synced'] = 1;
        await txn.insert(
          'trips',
          row,
          conflictAlgorithm: ConflictAlgorithm.replace,
        );
      }

      await txn.update(
        'passenger_events',
        <String, dynamic>{'trip_id': serverTripId},
        where: 'trip_id = ?',
        whereArgs: <dynamic>[localTripId],
      );

      if (existing.isNotEmpty) {
        await txn.delete(
          'trips',
          where: 'id = ?',
          whereArgs: <dynamic>[localTripId],
        );
      }

      await txn.rawUpdate(
        '''
        UPDATE sync_queue
        SET endpoint = REPLACE(endpoint, ?, ?),
            payload = REPLACE(payload, ?, ?)
        WHERE endpoint LIKE ? OR payload LIKE ?
        ''',
        <dynamic>[
          localTripId,
          serverTripId,
          localTripId,
          serverTripId,
          '%$localTripId%',
          '%$localTripId%',
        ],
      );
    });
  }

  // SYNC QUEUE
  Future<void> addToSyncQueue(SyncQueueItem item) async {
    final Database db = await _dbProvider.database;
    await db.insert(
      'sync_queue',
      item.toSqliteMap(),
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<List<SyncQueueItem>> getPendingSyncQueue() async {
    final Database db = await _dbProvider.database;
    final List<Map<String, dynamic>> results = await db.query(
      'sync_queue',
      orderBy: 'created_at ASC',
    );
    return results.map((Map<String, dynamic> map) => SyncQueueItem.fromJson(map)).toList();
  }

  Future<void> removeSyncQueueItem(String id) async {
    final Database db = await _dbProvider.database;
    await db.delete(
      'sync_queue',
      where: 'id = ?',
      whereArgs: <dynamic>[id],
    );
  }

  Future<void> incrementSyncRetry(String id, String error) async {
    final Database db = await _dbProvider.database;
    await db.rawUpdate('''
      UPDATE sync_queue
      SET retry_count = retry_count + 1,
          last_attempt = ?,
          error = ?
      WHERE id = ?
    ''', <dynamic>[DateTime.now().toIso8601String(), error, id]);
  }

  Future<int> getUnsyncedCount() async {
    final Database db = await _dbProvider.database;
    final int? count = Sqflite.firstIntValue(
      await db.rawQuery('SELECT COUNT(*) FROM sync_queue'),
    );
    return count ?? 0;
  }

  // VEHICLES
  Future<void> cacheVehicle(Vehicle vehicle) async {
    final Database db = await _dbProvider.database;
    await db.insert(
      'vehicles',
      vehicle.toSqliteMap(),
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<Vehicle?> getVehicle(String id) async {
    final Database db = await _dbProvider.database;
    final List<Map<String, dynamic>> results = await db.query(
      'vehicles',
      where: 'id = ?',
      whereArgs: <dynamic>[id],
      limit: 1,
    );
    if (results.isNotEmpty) {
      return Vehicle.fromJson(results.first);
    }
    return null;
  }
}
