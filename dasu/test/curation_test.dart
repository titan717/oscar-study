import 'package:dasu/data/content.dart';
import 'package:dasu/data/progress.dart';
import 'package:dasu/engine/engine.dart';
import 'package:flutter_test/flutter_test.dart';

/// Guards the "no repeating questions, always board-likely" promise:
/// every lesson session has board questions and no duplicate prompts.
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('lessons are curated: board questions, no repeats', () async {
    final repo = ContentRepo.instance;
    await repo.init();
    final p = Progress.instance;
    var lessons = 0, withBoard = 0;
    final problems = <String>[];
    for (final s in repo.subjects) {
      final units = await repo.units(s.id);
      for (final up in buildPath(units, p)) {
        final boardUnit = up.unit.board.isNotEmpty;
        for (final n in up.nodes.where((n) => n.kind == NodeKind.lesson)) {
          for (var run = 0; run < 3; run++) {
            final sess = lessonSession(n, p);
            final qs = sess.steps.where((st) => !st.isCard && !st.review).map((st) => st.question!).toList();
            final texts = qs.map((q) => q.q.trim().toLowerCase()).toList();
            if (texts.toSet().length != texts.length) problems.add('dup in ${n.id}: ${texts.length - texts.toSet().length}');
            if (run == 0) { lessons++; if (qs.any((q) => q.board)) withBoard++; }
            if (boardUnit && !qs.any((q) => q.board)) problems.add('no board q in ${n.id}');
          }
        }
      }
    }
    // ignore: avoid_print
    print('lessons $lessons, with board questions $withBoard, problems ${problems.length}');
    for (final x in problems.take(20)) {
      // ignore: avoid_print
      print(x);
    }
    expect(problems, isEmpty);
  });
}
