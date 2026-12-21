import 'package:dasu/data/content.dart';
import 'package:dasu/data/progress.dart';
import 'package:dasu/engine/engine.dart';
import 'package:flutter_test/flutter_test.dart';

/// Every subject can build a full model paper: about 40 marks in each section, no repeats.
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('model papers are complete and unique', () async {
    final repo = ContentRepo.instance;
    await repo.init();
    final p = Progress.instance;
    final problems = <String>[];
    for (final s in repo.subjects) {
      for (var seed = 1; seed <= 3; seed++) {
        final paper = await modelPaper(p, s.id, seed: seed);
        final cards = [for (var i = 0; i < paper.steps.length; i++) if (paper.steps[i].isCard) i];
        final qa = paper.steps.sublist(cards[0] + 1, cards[1]).map((x) => x.question!).toList();
        final qb = paper.steps.sublist(cards[1] + 1).map((x) => x.question!).toList();
        final ma = qa.fold(0, (n, q) => n + paperMarks(q)), mb = qb.fold(0, (n, q) => n + paperMarks(q));
        final texts = [...qa, ...qb].map((q) => q.q.trim().toLowerCase()).toList();
        final dups = texts.length - texts.toSet().length;
        if (seed == 1) {
          // ignore: avoid_print
          print('${s.id}: A $ma marks (${qa.length} q), B $mb marks (${qb.length} q), dup prompts $dups');
        }
        if (ma < 38 || mb < 36) problems.add('${s.id} short: A $ma B $mb');
        if (dups > 0) problems.add('${s.id} has $dups duplicate prompts');
      }
    }
    expect(problems, isEmpty);
  });
}
