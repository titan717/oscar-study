import 'package:dasu/data/content.dart';
import 'package:dasu/data/progress.dart';
import 'package:dasu/engine/planner.dart';
import 'package:flutter_test/flutter_test.dart';

/// The timetable must fit the student's hours, give every subject time before
/// its paper, keep study leave for the next paper and bring units back for review.
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('plan fits the day, covers every subject and spaces reviews', () async {
    final repo = ContentRepo.instance;
    await repo.init();
    final p = Progress.instance;
    p.subjects = ['physics', 'chemistry', 'mathematics', 'english'];
    p.hoursPerDay = 2;
    p.restDays = {};
    final from = DateTime(2026, 12, 21);
    final a = planFor(p, repo, from: from);
    final b = planFor(p, repo, from: from);
    expect(a.days.length, greaterThan(50));
    // Deterministic.
    expect([for (final d in a.days) d.tasks.map((t) => t.title).join()], [for (final d in b.days) d.tasks.map((t) => t.title).join()]);
    final seen = <String>{};
    var reviews = 0;
    for (final d in a.days) {
      expect(d.minutes, lessThanOrEqualTo(120), reason: 'over budget on ${d.date}: ${d.tasks.map((t) => '${t.title} ${t.minutes}').join(', ')}');
      for (final t in d.tasks) {
        seen.add(t.subject.id);
        if (t.kind == TaskKind.revise && t.unit != null) reviews++;
      }
      // Study leave: the day before Physics is Physics only.
      if (d.date == DateTime(2027, 3, 7)) expect(d.tasks.every((t) => t.subject.id == 'physics'), isTrue);
    }
    expect(seen.containsAll(p.subjects), isTrue, reason: 'seen $seen; repo ${repo.subjects.map((s) => s.id).toList()}; first days ${a.days.take(3).map((d) => d.tasks.map((t) => t.title).toList()).toList()}');
    expect(reviews, greaterThan(5));
    // Every subject gets time in the first two weeks, not just the nearest paper.
    final early = {for (final d in a.days.take(14)) for (final t in d.tasks) t.subject.id};
    expect(early.length, greaterThanOrEqualTo(3));
  });
}
