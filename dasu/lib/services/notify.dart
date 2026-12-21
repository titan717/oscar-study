import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter_timezone/flutter_timezone.dart';
import 'package:timezone/data/latest_all.dart' as tzdata;
import 'package:timezone/timezone.dart' as tz;

import '../data/content.dart';
import '../data/progress.dart';
import '../engine/planner.dart';

/// Daily board-study reminders. Android, macOS and Windows schedule them with
/// the system so they arrive even when the app is closed; Linux has no
/// scheduler in the plugin, so the app posts the reminder while it is open
/// or the next time it starts after the reminder time.
class Notifier {
  Notifier._();
  static final Notifier instance = Notifier._();
  final _plugin = FlutterLocalNotificationsPlugin();
  bool _ready = false;
  Timer? _timer;

  static const _details = NotificationDetails(
    android: AndroidNotificationDetails('study', 'Study reminders', channelDescription: 'Daily board exam study plan', importance: Importance.high, priority: Priority.high),
    macOS: DarwinNotificationDetails(),
    linux: LinuxNotificationDetails(),
    windows: WindowsNotificationDetails(),
  );

  bool get _scheduled => Platform.isAndroid || Platform.isMacOS || Platform.isWindows || Platform.isIOS;

  Future<void> init() async {
    if (kIsWeb || _ready) return;
    try {
      tzdata.initializeTimeZones();
      try {
        final name = (await FlutterTimezone.getLocalTimezone()).identifier;
        tz.setLocalLocation(tz.getLocation(name));
      } catch (_) {
        tz.setLocalLocation(tz.getLocation('Asia/Kolkata'));
      }
      await _plugin.initialize(
        settings: const InitializationSettings(
          android: AndroidInitializationSettings('@mipmap/ic_launcher'),
          macOS: DarwinInitializationSettings(requestAlertPermission: false, requestBadgePermission: false, requestSoundPermission: false),
          linux: LinuxInitializationSettings(defaultActionName: 'Open dasu'),
          windows: WindowsInitializationSettings(appName: 'dasu', appUserModelId: 'app.dasu.dasu', guid: '6d1a3c52-6b6f-4e0b-9a49-2f6e3c1d8a71'),
        ),
      );
      _ready = true;
    } catch (e) {
      debugPrint('notifications unavailable: $e');
    }
  }

  Future<void> requestPermission() async {
    await init();
    try {
      await _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()?.requestNotificationsPermission();
      await _plugin.resolvePlatformSpecificImplementation<MacOSFlutterLocalNotificationsPlugin>()?.requestPermissions(alert: true, sound: true, badge: true);
    } catch (_) {}
  }

  String _title(PlanDay d, Progress p) {
    final left = d.date.difference(DateTime(DateTime.now().year, DateTime.now().month, DateTime.now().day)).inDays;
    final days = p.examStart.difference(d.date).inDays;
    if (d.exam != null) return 'Board paper today: ${d.exam}';
    final who = p.name.isEmpty ? '' : ', ${p.name}';
    return days > 0 ? 'Board prep$who: $days days to go' : (left == 0 ? 'Time to study$who' : 'Board prep$who');
  }

  /// Calm, rotating copy that quotes the student's own if-then plan. Never guilt.
  String _body(PlanDay d, Progress p, int i) {
    final plan = planSummary(d);
    if (d.exam != null) return plan;
    final a = p.anchor;
    final templates = [
      if (a.isNotEmpty) 'After $a: one Dasu lesson, like you planned. $plan',
      'One short lesson is enough today. $plan',
      if (p.streak > 0) 'Your ${p.streak}-day streak is waiting. $plan',
      'Dasu saved your place. $plan',
      if (p.dueIds().isNotEmpty) '${p.dueIds().length} review cards are fading. A two minute recall keeps them.',
      'Small steps add up to board marks. $plan',
    ];
    return templates[(dayNumber(d.date) + i) % templates.length];
  }

  /// Keeps reminders out of the sleep window (9:30 pm to 7 am).
  static int _safeMinute(int m) => m < 7 * 60 ? 7 * 60 : (m > 21 * 60 + 30 ? 21 * 60 + 30 : m);

  /// Rebuilds the next two weeks of reminders from the current plan.
  Future<void> schedulePlan() async {
    await init();
    if (!_ready) return;
    final p = Progress.instance;
    _timer?.cancel();
    try {
      for (var i = 0; i < 14; i++) {
        await _plugin.cancel(id: 100 + i);
      }
    } catch (_) {}
    if (!p.remindersOn || ContentRepo.instance.subjects.isEmpty) return;
    final plan = buildPlan(p, ContentRepo.instance, maxDays: 14);
    final now = DateTime.now();
    if (_scheduled) {
      for (var i = 0; i < plan.length && i < 14; i++) {
        final d = plan[i];
        final rm = _safeMinute(p.reminderMinute);
        final at = DateTime(d.date.year, d.date.month, d.date.day, rm ~/ 60, rm % 60);
        if (!at.isAfter(now)) continue;
        // Three ignored days in a row: back off to one gentle reminder a week.
        if (p.ignoredDays >= 3 && i % 7 != 0 && d.exam == null) continue;
        // Skip today's reminder if the daily goal is already met.
        if (i == 0 && p.goalMet) continue;
        try {
          await _plugin.zonedSchedule(
            id: 100 + i,
            title: _title(d, p),
            body: _body(d, p, i),
            scheduledDate: tz.TZDateTime.from(at, tz.local),
            notificationDetails: _details,
            androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
          );
        } catch (e) {
          debugPrint('schedule failed: $e');
        }
      }
    } else if (plan.isNotEmpty) {
      final rm = _safeMinute(p.reminderMinute);
      final at = DateTime(now.year, now.month, now.day, rm ~/ 60, rm % 60);
      Future<void> fire() async {
        if (p.goalMet) return;
        try {
          await _plugin.show(id: 100, title: _title(plan.first, p), body: _body(plan.first, p, 0), notificationDetails: _details);
        } catch (_) {}
      }

      if (at.isAfter(now)) {
        _timer = Timer(at.difference(now), fire);
      } else if (now.difference(at).inHours < 6) {
        await fire();
      }
    }
  }
}
