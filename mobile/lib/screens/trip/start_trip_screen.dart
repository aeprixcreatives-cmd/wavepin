import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../config/routes.dart';
import '../../config/theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/passenger_provider.dart';
import '../../providers/trip_provider.dart';

/// Screen to configure vehicle, route, and initiate a new transit trip
class StartTripScreen extends ConsumerStatefulWidget {
  const StartTripScreen({super.key});

  @override
  ConsumerState<StartTripScreen> createState() => _StartTripScreenState();
}

class _StartTripScreenState extends ConsumerState<StartTripScreen> {
  final GlobalKey<FormState> _formKey = GlobalKey<FormState>();

  bool _isLoadingOptions = true;
  String? _loadError;
  List<Map<String, String>> _routes = <Map<String, String>>[];
  List<Map<String, String>> _vehicles = <Map<String, String>>[];
  String? _selectedRouteId;
  String? _selectedRouteName;
  String? _selectedVehicleId;
  int _initialPassengers = 0;

  @override
  void initState() {
    super.initState();
    _loadRoutesAndVehicles();
  }

  Future<void> _loadRoutesAndVehicles() async {
    setState(() {
      _isLoadingOptions = true;
      _loadError = null;
    });
    try {
      final api = ref.read(apiServiceProvider);
      final results = await Future.wait(<Future<dynamic>>[
        api.get<dynamic>('/routes'),
        api.get<dynamic>('/vehicles'),
      ]);

      final dynamic routesRaw = results[0].data?['data'];
      final dynamic vehiclesRaw = results[1].data?['data'];

      final List<Map<String, String>> loadedRoutes = <Map<String, String>>[];
      if (routesRaw is List) {
        for (final dynamic r in routesRaw) {
          if (r is Map<String, dynamic> && r['id'] != null) {
            loadedRoutes.add(<String, String>{
              'id': r['id'].toString(),
              'name': '${r['code'] ?? ''} - ${r['name'] ?? 'Route'}'.trim(),
            });
          }
        }
      }

      final List<Map<String, String>> loadedVehicles = <Map<String, String>>[];
      if (vehiclesRaw is List) {
        for (final dynamic v in vehiclesRaw) {
          if (v is Map<String, dynamic> && v['id'] != null) {
            loadedVehicles.add(<String, String>{
              'id': v['id'].toString(),
              'label': '${v['plateNumber'] ?? 'Vehicle'} (${v['type'] ?? ''})',
            });
          }
        }
      }

      if (mounted) {
        setState(() {
          _routes = loadedRoutes;
          _vehicles = loadedVehicles;
          _selectedRouteId = loadedRoutes.isNotEmpty ? loadedRoutes.first['id'] : null;
          _selectedRouteName = loadedRoutes.isNotEmpty ? loadedRoutes.first['name'] : null;
          _selectedVehicleId = loadedVehicles.isNotEmpty ? loadedVehicles.first['id'] : null;
          _isLoadingOptions = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoadingOptions = false;
          _loadError = 'Could not load routes/vehicles. Please sign in again and retry.';
        });
      }
    }
  }

  Future<void> _startTrip() async {
    if (!_formKey.currentState!.validate()) return;
    if (_selectedVehicleId == null || _selectedRouteId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please select both a route and a vehicle')),
      );
      return;
    }

    final user = ref.read(authProvider).user;
    final String driverId = user?.id ?? '';
    if (driverId.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please sign in again before starting a trip')),
      );
      return;
    }

    final bool success = await ref.read(tripProvider.notifier).startTrip(
      vehicleId: _selectedVehicleId!,
      driverId: driverId,
      routeId: _selectedRouteId!,
      routeName: _selectedRouteName,
      initialPassengerCount: _initialPassengers,
    );

    if (success && mounted) {
      final activeTrip = ref.read(tripProvider).activeTrip;
      ref.read(passengerProvider.notifier).resetForTrip(activeTrip);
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
      body: _isLoadingOptions
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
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

                    if (_loadError != null || _routes.isEmpty || _vehicles.isEmpty) ...<Widget>[
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.amber.shade50,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: Colors.amber.shade300),
                        ),
                        child: Row(
                          children: <Widget>[
                            const Icon(Icons.warning_amber_rounded, color: Colors.amber),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                _loadError ?? 'No routes or vehicles found.',
                                style: const TextStyle(fontSize: 13),
                              ),
                            ),
                            TextButton(
                              onPressed: _loadRoutesAndVehicles,
                              child: const Text('Retry'),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),
                    ],

                    // Route Dropdown
                    const Text('Assigned Route', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                    const SizedBox(height: 8),
                    DropdownButtonFormField<String>(
                      initialValue: _selectedRouteId,
                      decoration: const InputDecoration(
                        prefixIcon: Icon(Icons.alt_route_rounded),
                      ),
                      items: _routes.map((Map<String, String> route) {
                        return DropdownMenuItem<String>(
                          value: route['id'],
                          child: Text(route['name']!, overflow: TextOverflow.ellipsis),
                        );
                      }).toList(),
                      onChanged: (String? val) {
                        if (val != null) {
                          setState(() {
                            _selectedRouteId = val;
                            _selectedRouteName = _routes.firstWhere((r) => r['id'] == val)['name'];
                          });
                        }
                      },
                      validator: (String? val) => val == null || val.isEmpty ? 'Select a route' : null,
                    ),
                    const SizedBox(height: 20),

                    // Vehicle Dropdown
                    const Text('Assigned Vehicle', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                    const SizedBox(height: 8),
                    DropdownButtonFormField<String>(
                      initialValue: _selectedVehicleId,
                      decoration: const InputDecoration(
                        prefixIcon: Icon(Icons.directions_bus),
                      ),
                      items: _vehicles.map((Map<String, String> vehicle) {
                        return DropdownMenuItem<String>(
                          value: vehicle['id'],
                          child: Text(vehicle['label']!, overflow: TextOverflow.ellipsis),
                        );
                      }).toList(),
                      onChanged: (String? val) {
                        if (val != null) {
                          setState(() => _selectedVehicleId = val);
                        }
                      },
                      validator: (String? val) => val == null || val.isEmpty ? 'Select a vehicle' : null,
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
