import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../config/routes.dart';
import '../config/theme.dart';
import '../providers/auth_provider.dart';
import '../providers/trip_provider.dart';
import '../utils/formatters.dart';
import '../widgets/sync_indicator.dart';
import '../widgets/trip_stat_card.dart';

/// Main home dashboard screen displaying trip status and quick actions
class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final AuthState authState = ref.watch(authProvider);
    final TripState tripState = ref.watch(tripProvider);
    final user = authState.user;

    if (!authState.isLoading && !authState.isAuthenticated) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (context.mounted) context.go(AppRoutes.login);
      });
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('PasaHero Dashboard'),
        actions: const <Widget>[
          Padding(
            padding: EdgeInsets.only(right: 12.0),
            child: SyncIndicator(),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            // User Greeting Header
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppTheme.borderGray),
              ),
              child: Row(
                children: <Widget>[
                  CircleAvatar(
                    radius: 26,
                    backgroundColor: AppTheme.primaryBlue,
                    child: Text(
                      user?.fullName.isNotEmpty == true
                          ? user!.fullName[0].toUpperCase()
                          : 'D',
                      style: const TextStyle(fontSize: 22, color: Colors.white, fontWeight: FontWeight.bold),
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          user?.fullName ?? 'Driver / Conductor',
                          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                        ),
                        Text(
                          'Role: ${user?.role.name.toUpperCase() ?? "DRIVER"}',
                          style: const TextStyle(fontSize: 13, color: AppTheme.neutralGray),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.settings_outlined, color: AppTheme.primaryBlue),
                    onPressed: () => context.push(AppRoutes.settings),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Active Trip Alert Card (if any)
            if (tripState.activeTrip != null) ...<Widget>[
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: <Color>[AppTheme.primaryBlue, AppTheme.secondaryCyan],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(20),
                  boxShadow: <BoxShadow>[
                    BoxShadow(
                      color: AppTheme.primaryBlue.withOpacity(0.3),
                      blurRadius: 12,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Row(
                      children: <Widget>[
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: AppTheme.successGreen,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Row(
                            children: <Widget>[
                              Icon(Icons.fiber_manual_record, size: 10, color: Colors.white),
                              SizedBox(width: 4),
                              Text('LIVE TRIP', style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
                            ],
                          ),
                        ),
                        const Spacer(),
                        Text(
                          Formatters.formatTime(tripState.activeTrip!.startTime),
                          style: const TextStyle(color: Colors.white70, fontSize: 13),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    Text(
                      tripState.activeTrip!.routeName ?? 'Active Transit Route',
                      style: const TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.bold,
                        color: Colors.white,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Onboard: ${tripState.activeTrip!.currentPassengerCount} passengers',
                      style: const TextStyle(color: Colors.white, fontSize: 15),
                    ),
                    const SizedBox(height: 18),
                    ElevatedButton.icon(
                      onPressed: () => context.push(AppRoutes.activeTrip),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.white,
                        foregroundColor: AppTheme.primaryBlue,
                        minimumSize: const Size(double.infinity, 52),
                      ),
                      icon: const Icon(Icons.touch_app_rounded),
                      label: const Text('RESUME PASSENGER COUNTING'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
            ] else ...<Widget>[
              // Prominent Start Trip Card
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: AppTheme.borderGray),
                ),
                child: Column(
                  children: <Widget>[
                    const Icon(Icons.add_road_rounded, size: 48, color: AppTheme.primaryBlue),
                    const SizedBox(height: 12),
                    const Text(
                      'No Active Trip Running',
                      style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'Ready to depart? Start a new trip to begin tracking and counting.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 13, color: AppTheme.neutralGray),
                    ),
                    const SizedBox(height: 16),
                    ElevatedButton.icon(
                      onPressed: () => context.push(AppRoutes.startTrip),
                      icon: const Icon(Icons.play_arrow_rounded),
                      label: const Text('START NEW TRIP'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
            ],

            // Daily Overview Stats
            const Text(
              'TODAY\'S METRICS',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.bold,
                letterSpacing: 1.0,
                color: AppTheme.neutralGray,
              ),
            ),
            const SizedBox(height: 10),
            Row(
              children: <Widget>[
                Expanded(
                  child: TripStatCard(
                    title: 'Trips Completed',
                    value: '${tripState.tripHistory.length}',
                    icon: Icons.check_circle_outline,
                    color: AppTheme.primaryBlue,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: TripStatCard(
                    title: 'Total Boarded',
                    value: '${tripState.tripHistory.fold(0, (int sum, t) => sum + t.totalBoarded)}',
                    icon: Icons.people_outline,
                    color: AppTheme.successGreen,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),

            // Quick Nav Links
            const Text(
              'QUICK ACTIONS',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.bold,
                letterSpacing: 1.0,
                color: AppTheme.neutralGray,
              ),
            ),
            const SizedBox(height: 10),
            ListTile(
              tileColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              leading: const Icon(Icons.history_rounded, color: AppTheme.primaryBlue),
              title: const Text('Trip History & Logs'),
              subtitle: const Text('Review past routes and discrepancy records'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push(AppRoutes.tripHistory),
            ),
            const SizedBox(height: 8),
            ListTile(
              tileColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              leading: const Icon(Icons.videocam_outlined, color: AppTheme.secondaryCyan),
              title: const Text('Computer Vision Camera'),
              subtitle: const Text('Check YOLOv8 & ByteTrack camera stream'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push(AppRoutes.settings),
            ),
          ],
        ),
      ),
    );
  }
}
