import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../config/constants.dart';
import '../../config/routes.dart';
import '../../config/theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/sync_provider.dart';
import '../../providers/gps_provider.dart';

/// Settings screen for profile, CV module connection, and sync diagnostics
class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final AuthState authState = ref.watch(authProvider);
    final SyncStatusState syncState = ref.watch(syncProvider);
    final gpsPositionAsync = ref.watch(currentPositionProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Device Settings'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16.0),
        children: <Widget>[
          // Profile Card
          Card(
            margin: EdgeInsets.zero,
            child: ListTile(
              leading: const CircleAvatar(
                backgroundColor: AppTheme.primaryBlue,
                child: Icon(Icons.person, color: Colors.white),
              ),
              title: Text(
                authState.user?.fullName ?? 'Authenticated User',
                style: const TextStyle(fontWeight: FontWeight.bold),
              ),
              subtitle: Text(
                '${authState.user?.email ?? "No email"} • Role: ${authState.user?.role.name.toUpperCase() ?? "DRIVER"}',
              ),
            ),
          ),
          const SizedBox(height: 20),

          // Computer Vision Module Config
          const Text('COMPUTER VISION MODULE', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: AppTheme.neutralGray)),
          const SizedBox(height: 8),
          Card(
            margin: EdgeInsets.zero,
            child: Column(
              children: <Widget>[
                const ListTile(
                  leading: Icon(Icons.videocam, color: AppTheme.primaryBlue),
                  title: Text('CV Module Endpoint'),
                  subtitle: Text(AppConstants.cvModuleUrl),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.memory, color: AppTheme.secondaryCyan),
                  title: const Text('Model Architecture'),
                  subtitle: const Text('YOLOv8 + ByteTrack Head/Passenger Counter'),
                  trailing: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppTheme.successLight,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Text('Active', style: TextStyle(color: AppTheme.successGreen, fontSize: 12, fontWeight: FontWeight.bold)),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // Offline Sync Status
          const Text('OFFLINE & SYNC STATUS', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: AppTheme.neutralGray)),
          const SizedBox(height: 8),
          Card(
            margin: EdgeInsets.zero,
            child: Column(
              children: <Widget>[
                ListTile(
                  leading: Icon(
                    syncState.isOnline ? Icons.wifi : Icons.wifi_off,
                    color: syncState.isOnline ? AppTheme.successGreen : AppTheme.dangerRed,
                  ),
                  title: Text('Network: ${syncState.isOnline ? "Online" : "Offline"}'),
                  subtitle: Text('${syncState.pendingCount} pending items in local SQLite queue'),
                  trailing: ElevatedButton(
                    onPressed: syncState.isSyncing
                        ? null
                        : () => ref.read(syncProvider.notifier).triggerSync(),
                    style: ElevatedButton.styleFrom(
                      minimumSize: const Size(80, 36),
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                    ),
                    child: Text(syncState.isSyncing ? 'Syncing...' : 'Sync Now'),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // GPS Location Status
          const Text('GPS TRACKING DIAGNOSTICS', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: AppTheme.neutralGray)),
          const SizedBox(height: 8),
          Card(
            margin: EdgeInsets.zero,
            child: ListTile(
              leading: const Icon(Icons.gps_fixed, color: AppTheme.primaryBlue),
              title: const Text('GPS Receiver'),
              subtitle: gpsPositionAsync.when(
                data: (pos) => Text(
                  pos != null
                      ? 'Lat: ${pos.latitude.toStringAsFixed(5)}, Lng: ${pos.longitude.toStringAsFixed(5)}'
                      : 'Acquiring GPS fix...',
                ),
                loading: () => const Text('Acquiring GPS fix...'),
                error: (e, _) => Text('GPS Error: $e'),
              ),
            ),
          ),
          const SizedBox(height: 32),

          // Logout Button
          ElevatedButton.icon(
            onPressed: () async {
              await ref.read(authProvider.notifier).logout();
              if (context.mounted) {
                context.go(AppRoutes.login);
              }
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: AppTheme.dangerRed,
            ),
            icon: const Icon(Icons.logout),
            label: const Text('SIGN OUT'),
          ),
        ],
      ),
    );
  }
}
