import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../providers/auth_provider.dart';
import '../screens/login_screen.dart';
import '../screens/home_screen.dart';
import '../screens/trip/active_trip_screen.dart';
import '../screens/trip/start_trip_screen.dart';
import '../screens/trip/trip_summary_screen.dart';
import '../screens/trip/trip_history_screen.dart';
import '../screens/settings/settings_screen.dart';

/// Route paths for Wavepin
class AppRoutes {
  AppRoutes._();

  static const String home = '/';
  static const String login = '/login';
  static const String startTrip = '/trip/start';
  static const String activeTrip = '/trip/active';
  static const String tripSummary = '/trip/summary';
  static const String tripHistory = '/trip/history';
  static const String settings = '/settings';
}

class _RouterAuthRefreshNotifier extends ChangeNotifier {
  void refresh() => notifyListeners();
}

final Provider<GoRouter> routerProvider = Provider<GoRouter>((Ref ref) {
  final _RouterAuthRefreshNotifier refreshNotifier = _RouterAuthRefreshNotifier();
  ref.listen<AuthState>(authProvider, (_, __) => refreshNotifier.refresh());
  ref.onDispose(refreshNotifier.dispose);

  return GoRouter(
    initialLocation: AppRoutes.login,
    refreshListenable: refreshNotifier,
    redirect: (BuildContext context, GoRouterState state) {
      final AuthState auth = ref.read(authProvider);
      if (auth.isLoading) return null;
      final bool isLoginRoute = state.matchedLocation == AppRoutes.login;
      if (!auth.isAuthenticated && !isLoginRoute) {
        return AppRoutes.login;
      }
      if (auth.isAuthenticated && isLoginRoute) {
        return AppRoutes.home;
      }
      return null;
    },
    routes: _appRouteList,
    errorBuilder: (BuildContext context, GoRouterState state) {
      return Scaffold(
        appBar: AppBar(title: const Text('Page Not Found')),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: <Widget>[
              Text('Error 404: Route not found: ${state.uri}'),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () => context.go(AppRoutes.home),
                child: const Text('Back to Home'),
              ),
            ],
          ),
        ),
      );
    },
  );
});

final List<RouteBase> _appRouteList = <RouteBase>[
  GoRoute(
    path: AppRoutes.home,
    builder: (BuildContext context, GoRouterState state) {
      return const HomeScreen();
    },
  ),
  GoRoute(
    path: AppRoutes.login,
    builder: (BuildContext context, GoRouterState state) {
      return const LoginScreen();
    },
  ),
  GoRoute(
    path: AppRoutes.startTrip,
    builder: (BuildContext context, GoRouterState state) {
      return const StartTripScreen();
    },
  ),
  GoRoute(
    path: AppRoutes.activeTrip,
    builder: (BuildContext context, GoRouterState state) {
      return const ActiveTripScreen();
    },
  ),
  GoRoute(
    path: AppRoutes.tripSummary,
    builder: (BuildContext context, GoRouterState state) {
      final Map<String, dynamic>? extra = state.extra as Map<String, dynamic>?;
      final String? tripId =
          (extra?['tripId'] as String?) ?? state.uri.queryParameters['tripId'];
      return TripSummaryScreen(tripId: tripId);
    },
  ),
  GoRoute(
    path: AppRoutes.tripHistory,
    builder: (BuildContext context, GoRouterState state) {
      return const TripHistoryScreen();
    },
  ),
  GoRoute(
    path: AppRoutes.settings,
    builder: (BuildContext context, GoRouterState state) {
      return const SettingsScreen();
    },
  ),
];

/// Backwards-compatible static router reference
final GoRouter appRouter = GoRouter(
  initialLocation: AppRoutes.login,
  routes: _appRouteList,
  errorBuilder: (BuildContext context, GoRouterState state) {
    return Scaffold(
      appBar: AppBar(title: const Text('Page Not Found')),
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: <Widget>[
            Text('Error 404: Route not found: ${state.uri}'),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () => context.go(AppRoutes.home),
              child: const Text('Back to Home'),
            ),
          ],
        ),
      ),
    );
  },
);
