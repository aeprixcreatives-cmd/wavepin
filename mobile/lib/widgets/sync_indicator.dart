import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../config/theme.dart';
import '../providers/sync_provider.dart';

/// App bar widget indicating online/offline connectivity and pending sync counts
class SyncIndicator extends ConsumerWidget {
  const SyncIndicator({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final SyncStatusState syncState = ref.watch(syncProvider);

    return InkWell(
      onTap: () {
        ref.read(syncProvider.notifier).triggerSync();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              syncState.isOnline
                  ? (syncState.isSyncing ? 'Syncing...' : 'Sync triggered')
                  : 'Offline mode: changes saved locally',
            ),
            duration: const Duration(seconds: 2),
          ),
        );
      },
      borderRadius: BorderRadius.circular(20),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: syncState.isOnline
              ? (syncState.pendingCount > 0 ? AppTheme.warningLight : AppTheme.successLight)
              : AppTheme.dangerLight,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: syncState.isOnline
                ? (syncState.pendingCount > 0 ? AppTheme.warningOrange : AppTheme.successGreen)
                : AppTheme.dangerRed,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Icon(
              syncState.isSyncing
                  ? Icons.sync
                  : (syncState.isOnline ? Icons.cloud_done : Icons.cloud_off),
              size: 16,
              color: syncState.isOnline
                  ? (syncState.pendingCount > 0 ? AppTheme.warningOrange : AppTheme.successGreen)
                  : AppTheme.dangerRed,
            ),
            const SizedBox(width: 6),
            Text(
              syncState.isOnline
                  ? (syncState.pendingCount > 0
                      ? '${syncState.pendingCount} queued'
                      : 'Online')
                  : 'Offline',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.bold,
                color: syncState.isOnline
                    ? (syncState.pendingCount > 0
                        ? AppTheme.warningOrange
                        : AppTheme.successGreen)
                    : AppTheme.dangerRed,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
