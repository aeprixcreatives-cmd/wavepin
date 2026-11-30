import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:sqflite/sqflite.dart';
import 'package:sqflite_common_ffi_web/sqflite_ffi_web.dart';
import 'package:path/path.dart';

/// SQLite Database Manager for offline storage in PasaHero mobile app
class AppDatabase {
  AppDatabase._internal();
  static final AppDatabase instance = AppDatabase._internal();

  static const String _dbName = 'pasahero_local.db';
  static const int _dbVersion = 1;

  Database? _database;

  Future<Database> get database async {
    if (_database != null) return _database!;
    _database = await _initDatabase();
    return _database!;
  }

  Future<Database> _initDatabase() async {
    if (kIsWeb) {
      databaseFactory = databaseFactoryFfiWeb;
      return await openDatabase(
        _dbName,
        version: _dbVersion,
        onCreate: _onCreate,
      );
    }

    final String dbPath = await getDatabasesPath();
    final String path = join(dbPath, _dbName);

    return await openDatabase(
      path,
      version: _dbVersion,
      onCreate: _onCreate,
    );
  }

  Future<void> _onCreate(Database db, int version) async {
    // Trips Table
    await db.execute('''
      CREATE TABLE trips (
        id TEXT PRIMARY KEY,
        vehicle_id TEXT NOT NULL,
        driver_id TEXT NOT NULL,
        route_id TEXT NOT NULL,
        route_name TEXT,
        start_time TEXT NOT NULL,
        end_time TEXT,
        status TEXT NOT NULL,
        initial_passenger_count INTEGER DEFAULT 0,
        current_passenger_count INTEGER DEFAULT 0,
        total_boarded INTEGER DEFAULT 0,
        total_alighted INTEGER DEFAULT 0,
        cv_boarded INTEGER DEFAULT 0,
        cv_alighted INTEGER DEFAULT 0,
        estimated_revenue REAL DEFAULT 0.0,
        actual_revenue REAL DEFAULT 0.0,
        is_synced INTEGER DEFAULT 0
      )
    ''');

    // Passenger Events Table
    await db.execute('''
      CREATE TABLE passenger_events (
        id TEXT PRIMARY KEY,
        trip_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        source TEXT NOT NULL,
        passenger_index INTEGER,
        timestamp TEXT NOT NULL,
        latitude REAL,
        longitude REAL,
        fare_amount REAL DEFAULT 0.0,
        is_paid INTEGER DEFAULT 0,
        notes TEXT,
        is_synced INTEGER DEFAULT 0,
        FOREIGN KEY (trip_id) REFERENCES trips (id) ON DELETE CASCADE
      )
    ''');

    // Sync Queue Table for offline requests
    await db.execute('''
      CREATE TABLE sync_queue (
        id TEXT PRIMARY KEY,
        endpoint TEXT NOT NULL,
        method TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_at TEXT NOT NULL,
        retry_count INTEGER DEFAULT 0,
        last_attempt TEXT,
        error TEXT
      )
    ''');

    // GPS Logs Table for offline breadcrumbs
    await db.execute('''
      CREATE TABLE gps_logs (
        id TEXT PRIMARY KEY,
        vehicle_id TEXT NOT NULL,
        trip_id TEXT,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        speed REAL,
        heading REAL,
        timestamp TEXT NOT NULL,
        is_synced INTEGER DEFAULT 0
      )
    ''');

    // Vehicles Table cached locally
    await db.execute('''
      CREATE TABLE vehicles (
        id TEXT PRIMARY KEY,
        plate_number TEXT NOT NULL,
        model TEXT NOT NULL,
        capacity INTEGER NOT NULL,
        status TEXT NOT NULL,
        operator_id TEXT,
        current_lat REAL,
        current_lng REAL,
        cv_module_connected INTEGER DEFAULT 0
      )
    ''');
  }

  Future<void> close() async {
    final Database? db = _database;
    if (db != null && db.isOpen) {
      await db.close();
      _database = null;
    }
  }
}
