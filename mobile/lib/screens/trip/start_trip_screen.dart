import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../config/routes.dart';
import '../../config/theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/trip_provider.dart';

/// Screen to configure vehicle, route, and initiate a new transit trip
class StartTripScreen extends ConsumerStatefulWidget {
  const StartTripScreen({super.key});

  @override
  ConsumerState<StartTripScreen> createState() => _StartTripScreenState();
}

class _StartTripScreenState extends ConsumerState<StartTripScreen> {
  final GlobalKey<FormState> _formKey = GlobalKey<FormState>();

  String _selectedRoute = 'Route 101: Cubao - Taft Avenue';
  String _routeId = 'ROUTE-101';
  final TextEditingController _vehicleController = TextEditingController(text: 'ABC-1234');
  int _initialPassengers = 0;

  final List<Map<String, String>> _availableRoutes = const <Map<String, String>>[
    <String, String>{'id': 'ROUTE-101', 'name': 'Route 101: Cubao - Taft Avenue via EDSA'},
    <String, String>{'id': 'ROUTE-102', 'name': 'Route 102: Commonwealth - Quiapo via Espana'},
    <String, String>{'id': 'ROUTE-204', 'name': 'Route 204: Fairview - Ayala via Quezon Ave'},
    <String, String>{'id': 'ROUTE-305', 'name': 'Route 305: Alabang - Pasay Rotonda'},
  ];

  @override
  void dispose() {
    _vehicleController.dispose();
    super.dispose();
  }

  Future<void> _startTrip() async {
    if (!_formKey.currentState!.validate()) return;

    final user = ref.read(authProvider).user;
    final String driverId = user?.id ?? 'DRIVER-DEMO-01';

    final bool success = await ref.read(tripProvider.notifier).startTrip(
      vehicleId: _vehicleController.text.trim(),
      driverId: driverId,
      routeId: _routeId,
      routeName: _selectedRoute,
    );

    if (success && mounted) {
      context.go(AppRoutes.activeTrip);
    }
  }

  @override
  Widget build(BuildContext context) {
    final TripState tripState = ref.watch(tripProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Start New Trip'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20.0),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              const Text(
                'Trip Configuration',
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: AppTheme.primaryDark),
              ),
              const SizedBox(height: 6),
              const Text(
                'Select assigned route and vehicle before departure.',
                style: TextStyle(color: AppTheme.neutralGray, fontSize: 14),
              ),
              const SizedBox(height: 24),

              // Route Dropdown
              const Text('Assigned Route', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
              const SizedBox(height: 8),
              DropdownButtonFormField<String>(
                value: _routeId,
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.alt_route_rounded),
                ),
                items: _availableRoutes.map((Map<String, String> route) {
                  return DropdownMenuItem<String>(
                    value: route['id'],
                    child: Text(route['name']!, overflow: TextOverflow.ellipsis),
                  );
                }).toList(),
                onChanged: (String? val) {
                  if (val != null) {
                    setState(() {
                      _routeId = val;
                      _selectedRoute = _availableRoutes.firstWhere((r) => r['id'] == val)['name']!;
                    });
                  }
                },
              ),
              const SizedBox(height: 20),

              // Vehicle Plate Number
              const Text('Vehicle Plate Number', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
              const SizedBox(height: 8),
              TextFormField(
                controller: _vehicleController,
                textCapitalization: TextCapitalization.characters,
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.directions_bus),
                  hintText: 'e.g. ABC-1234',
                ),
                validator: (String? val) {
                  if (val == null || val.trim().isEmpty) {
                    return 'Vehicle plate number is required';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 20),

              // Initial Onboard Passengers
              const Text('Starting Passenger Count', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
              const SizedBox(height: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppTheme.borderGray),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: <Widget>[
                    const Text('Passengers already onboard:'),
                    Row(
                      children: <Widget>[
                        IconButton(
                          icon: const Icon(Icons.remove_circle_outline),
                          onPressed: _initialPassengers > 0
                              ? () => setState(() => _initialPassengers--)
                              : null,
                        ),
                        Text(
                          '$_initialPassengers',
                          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                        ),
                        IconButton(
                          icon: const Icon(Icons.add_circle_outline),
                          onPressed: () => setState(() => _initialPassengers++),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 36),

              // Start Button
              ElevatedButton.icon(
                onPressed: tripState.isLoading ? null : _startTrip,
                icon: const Icon(Icons.play_arrow_rounded, size: 28),
                label: tripState.isLoading
                    ? const CircularProgressIndicator(color: Colors.white)
                    : const Text('DEPART & START COUNTING'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
