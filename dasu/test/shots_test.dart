@Tags(['shots'])
library;

import 'dart:io';

import 'package:dasu/data/content.dart';
import 'package:dasu/data/progress.dart';
import 'package:dasu/engine/engine.dart';
import 'package:dasu/theme.dart';
import 'package:dasu/ui/screens/home.dart';
import 'package:dasu/ui/screens/lesson.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import "package:material_ui/material_ui.dart";

/// Real renders of key screens for design review. Run with
/// `flutter test test/shots_test.dart --update-goldens`; PNGs land in test/shots/.
Future<void> _fonts() async {
  for (final (fam, files) in [
    ('Nunito', ['600', '700', '800', '900'].map((w) => 'assets/fonts/Nunito-$w.ttf')),
    ('Baloo', ['600', '700', '800'].map((w) => 'assets/fonts/Baloo2-$w.ttf')),
  ]) {
    final l = FontLoader(fam);
    for (final f in files) {
      l.addFont(Future.value(ByteData.sublistView(File(f).readAsBytesSync())));
    }
    await l.load();
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final tmp = Directory.systemTemp.createTempSync('dasu');
  TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
      const MethodChannel('plugins.flutter.io/path_provider'), (c) async => tmp.path);

  setUpAll(() async {
    await _fonts();
    await ContentRepo.instance.init();
    final p = Progress.instance;
    p.name = 'Aarav';
    p.onboarded = true;
    p.subjects = ['physics', 'chemistry', 'mathematics', 'commerce', 'economics', 'english'];
    p.focus = 'physics';
    p.xp = 1240;
    p.streak = 6;
    p.hoursPerDay = 2;
  });

  Future<void> shot(WidgetTester t, String name, Widget w, {Brightness b = Brightness.light, Size size = const Size(412, 892), Future<void> Function()? then}) async {
    t.view.physicalSize = size * 2;
    t.view.devicePixelRatio = 2;
    await t.runAsync(() async {
      await t.pumpWidget(MaterialApp(debugShowCheckedModeBanner: false, theme: buildTheme(b), home: RepaintBoundary(key: const ValueKey('shot'), child: w)));
      for (var i = 0; i < 20; i++) {
        await Future.delayed(const Duration(milliseconds: 50));
        await t.pump(const Duration(milliseconds: 100));
      }
      if (then != null) await then();
      for (var i = 0; i < 20; i++) {
        await Future.delayed(const Duration(milliseconds: 50));
        await t.pump(const Duration(milliseconds: 100));
      }
    });
    await expectLater(find.byKey(const ValueKey('shot')), matchesGoldenFile('shots/$name.png'));
  }

  Future<void> tab(WidgetTester t, String label) async {
    final f = find.text(label);
    if (f.evaluate().isNotEmpty) await t.tap(f.first, warnIfMissed: false);
  }

  for (final b in [Brightness.light, Brightness.dark]) {
    final s = b == Brightness.light ? '' : '_dark';
    testWidgets('learn$s', (t) => shot(t, 'learn$s', const HomeShell(), b: b));
    for (final (id, name) in [('practice', 'Practice'), ('papers', 'Papers'), ('plan', 'Board plan'), ('ask', 'Dasu')]) {
      testWidgets('$id$s', (t) => shot(t, '$id$s', const HomeShell(), b: b, then: () => tab(t, name)));
    }
  }
  testWidgets('plan_timetable', (t) => shot(t, 'plan_timetable', const HomeShell(), then: () async {
        await tab(t, 'Board plan');
        for (var i = 0; i < 10; i++) {
          await Future.delayed(const Duration(milliseconds: 50));
          await t.pump(const Duration(milliseconds: 100));
        }
        final f = find.text('Timetable');
        if (f.evaluate().isNotEmpty) await t.ensureVisible(f.first);
        await t.drag(find.byType(Scrollable).first, const Offset(0, 0));
      }));
  testWidgets('learn_wide', (t) => shot(t, 'learn_wide', const HomeShell(), size: const Size(1280, 800)));
  testWidgets('plan_wide', (t) => shot(t, 'plan_wide', const HomeShell(), size: const Size(1280, 800), then: () => tab(t, 'BOARD PLAN')));

  Future<Session> lesson(int nth) async {
    final units = await ContentRepo.instance.units('physics');
    final path = buildPath(units, Progress.instance);
    final node = path.expand((u) => u.nodes).where((n) => n.kind == NodeKind.lesson).elementAt(nth);
    return lessonSession(node, Progress.instance);
  }

  testWidgets('lesson_card', (t) async {
    late Session s;
    await t.runAsync(() async => s = await lesson(0));
    await shot(t, 'lesson_card', LessonScreen(session: s));
  });
  testWidgets('lesson_question', (t) async {
    late Session s;
    await t.runAsync(() async => s = await lesson(0));
    final i = s.steps.indexWhere((x) => x.question != null);
    s.steps.insert(0, s.steps.removeAt(i));
    await shot(t, 'lesson_question', LessonScreen(session: s));
  });
}
