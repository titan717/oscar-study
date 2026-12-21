import 'dart:math';

import '../data/content.dart';
import '../data/progress.dart';

/// ICSE 2027 timetable published by CISCE on 10 November 2026.
const icse2027Papers = <String, String>{
  'english': '2027-02-15',
  'literature': '2027-02-18',
  'mathematics': '2027-02-22',
  'history-civics': '2027-02-26',
  'geography': '2027-03-01',
  'hindi': '2027-03-04',
  'physics': '2027-03-08',
  'chemistry': '2027-03-12',
  'biology': '2027-03-15',
  'computer': '2027-03-17',
  'commerce': '2027-03-29',
  'economics': '2027-03-31',
};

DateTime _day(DateTime t) => DateTime(t.year, t.month, t.day);

/// Date of a subject's board paper. Moves with the student's own exam date if
/// they changed it (for example a later year).
DateTime paperDate(String subject, Progress p) {
  final base = DateTime.parse(icse2027Papers[subject] ?? '2027-03-01');
  final shift = p.examStart.difference(DateTime(2027, 2, 15)).inDays;
  return base.add(Duration(days: shift.abs() < 400 ? shift : 0));
}

class UnitStatus {
  final SubjectMeta subject;
  final UnitMeta unit;
  final int lessons, lessonsDone;
  final double mastery; // 0..1, from recent answers
  final int answered, correct, boardAnswered, boardCorrect;
  final int order; // position in the syllabus; earlier units are foundations
  UnitStatus(this.subject, this.unit, this.lessons, this.lessonsDone, this.mastery, this.answered, this.correct, this.boardAnswered, this.boardCorrect, {this.order = 0});

  double get boardRate => unit.boardOf == 0 ? .5 : unit.boardYears.length / unit.boardOf;
  double get coverage => lessons == 0 ? 0 : lessonsDone / lessons;
  bool get started => lessonsDone > 0 || answered > 0;

  /// How much this unit still needs work: unfinished lessons, weak answers,
  /// and how often it turns up in the board paper.
  double get need {
    final weak = answered < 5 ? .6 : 1 - mastery;
    return ((1 - coverage) * .55 + weak * .45) * (.6 + boardRate) * (1 - min(order, 20) * .025);
  }
}

class SubjectStatus {
  final SubjectMeta subject;
  final List<UnitStatus> units;
  final DateTime paper;
  SubjectStatus(this.subject, this.units, this.paper);

  int get lessons => units.fold(0, (n, u) => n + u.lessons);
  int get lessonsDone => units.fold(0, (n, u) => n + u.lessonsDone);
  double get syllabus => lessons == 0 ? 0 : lessonsDone / lessons;
  int get answered => units.fold(0, (n, u) => n + u.answered);
  int get correct => units.fold(0, (n, u) => n + u.correct);
  int daysLeft(DateTime today) => paper.difference(_day(today)).inDays;
}

/// An honest marks estimate. MCQ-style practice in an app is easier than a
/// written board paper, so accuracy is discounted and unseen units count as
/// close to unprepared. The range widens when there is little data.
class Prediction {
  final int? low, mid, high;
  final int answered, needed;
  final String note;
  const Prediction(this.low, this.mid, this.high, this.answered, this.needed, this.note);
  bool get ready => mid != null;
}

const _minAnswers = 40;
const _writtenFactor = .88; // board answers need working and wording, not just a tap
const _unseen = .25; // what a student usually scores on a topic they never revised

Prediction predict(SubjectStatus s) {
  if (s.answered < _minAnswers) {
    return Prediction(null, null, null, s.answered, _minAnswers - s.answered, 'Answer ${_minAnswers - s.answered} more questions in ${s.subject.short} for an estimate.');
  }
  var total = 0.0, mean = 0.0, varSum = 0.0;
  for (final u in s.units) {
    final w = .5 + u.boardRate; // frequently asked units carry more marks
    total += w;
    // Board-style answers count double; a Beta(1, 2) prior keeps small samples cautious.
    final n = u.answered + u.boardAnswered;
    final k = u.correct + u.boardCorrect;
    double p;
    double v;
    if (n == 0) {
      p = _unseen;
      v = .02;
    } else {
      final a = k + 1.0, b = (n - k) + 2.0;
      p = a / (a + b);
      v = a * b / ((a + b) * (a + b) * (a + b + 1));
      // Lessons not studied yet pull the unit back towards unseen.
      p = p * (.5 + .5 * max(u.coverage, .2)) + _unseen * (.5 - .5 * max(u.coverage, .2));
    }
    mean += w * p;
    varSum += w * w * v;
  }
  if (total == 0) return Prediction(null, null, null, s.answered, 0, 'No units yet.');
  final m = mean / total * _writtenFactor;
  final sd = sqrt(varSum) / total;
  final spread = 1.28 * sd + .05; // 80% band plus model error
  int pct(double x) => (x.clamp(0, 1) * 100).round();
  return Prediction(pct(m - spread), pct(m), pct(m + spread), s.answered, 0,
      'Based on ${s.answered} answers. Practice taps are easier than written answers, so this is scaled down.');
}

List<SubjectStatus> syllabusStatus(Progress p, ContentRepo repo) {
  final ids = p.subjects.isEmpty ? repo.subjects.map((s) => s.id).toList() : p.subjects;
  final out = <SubjectStatus>[];
  for (final id in ids) {
    final s = repo.subject(id);
    if (s == null) continue;
    final units = [
      for (final u in s.units)
        UnitStatus(
          s,
          u,
          u.lessons.length,
          u.lessons.where((l) => p.nodeDone('${l.id}#L')).length,
          p.unitMastery(u.id),
          p.unitStats[u.id]?[0] ?? 0,
          p.unitStats[u.id]?[1] ?? 0,
          p.unitStats[u.id]?[2] ?? 0,
          p.unitStats[u.id]?[3] ?? 0,
          order: s.units.indexOf(u),
        )
    ];
    out.add(SubjectStatus(s, units, paperDate(id, p)));
  }
  out.sort((a, b) => a.paper.compareTo(b.paper));
  return out;
}

enum TaskKind { learn, practice, board, revise, paper, lastMinute }

class PlanTask {
  final TaskKind kind;
  final SubjectMeta subject;
  final UnitMeta? unit;
  final String title;
  final int minutes;
  PlanTask(this.kind, this.subject, this.unit, this.title, this.minutes);
}

class PlanDay {
  final DateTime date;
  final List<PlanTask> tasks;
  final String? exam; // subject name if a paper is on this day
  final bool rest;
  PlanDay(this.date, this.tasks, {this.exam, this.rest = false});
  int get minutes => tasks.fold(0, (n, t) => n + t.minutes);
}

/// The full plan plus anything the student should know about it.
class Plan {
  final List<PlanDay> days;

  /// Subjects whose remaining work does not fit before their paper at the
  /// current daily hours. For those, the plan triages: units the board asks
  /// most often come first.
  final Map<String, int> shortBy; // subject short name → missing 25-min slots
  const Plan(this.days, this.shortBy);
}

const _slot = 25; // minutes in one focused block
const _reviewMin = 15; // a spaced review is shorter
const _leaveDays = 2; // days before a paper given to that subject only
const _spacing = [1, 3, 7, 16]; // days after learning a unit to review it again

/// Builds a day-by-day plan up to the last paper.
///
/// How it works:
/// 1. Each subject's remaining work (lessons left, plus one practice block for
///    every weak unit and one board block for every frequently asked unit) is
///    spread evenly over the study days before its study leave. Each day a
///    subject earns "credit" equal to the blocks it needs per day; slots go to
///    the subject with the most credit. This is deterministic, never starves a
///    subject and front-loads subjects whose papers come first.
/// 2. Units are learnt in syllabus order (foundations first). If a subject
///    cannot finish in time, it switches to triage and learns the units the
///    board asks most often first.
/// 3. Every learnt unit comes back for short spaced reviews 1, 3, 7 and 16 days
///    later, the most reliable way to make it stick by the paper.
/// 4. The two days before each paper are study leave for that subject only:
///    a timed past paper, the weakest units as board questions and the
///    last-minute sheet.
/// 5. Everything fits inside the student's daily hours, including the weekly
///    past paper and mistake review. A day starts with reviews (warm-up), then
///    new learning while fresh, then practice.
///
/// The plan is rebuilt from progress every time, so it adapts as they study.
List<PlanDay> buildPlan(Progress p, ContentRepo repo, {int maxDays = 120, DateTime? from}) => planFor(p, repo, maxDays: maxDays, from: from).days;

Plan planFor(Progress p, ContentRepo repo, {int maxDays = 120, DateTime? from}) {
  final status = syllabusStatus(p, repo);
  if (status.isEmpty) return const Plan([], {});
  final today = _day(from ?? DateTime.now());
  final last = status.map((s) => _day(s.paper)).reduce((a, b) => a.isAfter(b) ? a : b);
  final horizon = max(0, min(maxDays, last.difference(today).inDays + 1));
  final budget = max(_slot, (p.hoursPerDay * 60).round());
  final perDay = max(1, (budget / _slot).floor());
  final paperDays = {for (final s in status) _day(s.paper)};
  bool studyDay(DateTime d) => !p.restDays.contains(d.weekday) && !paperDays.contains(d);

  // Remaining work per subject, in slots.
  final lessonsLeft = {for (final s in status) for (final u in s.units) u.unit.id: max(0, u.lessons - u.lessonsDone)};
  final practiceLeft = {for (final s in status) for (final u in s.units) u.unit.id: (u.mastery < .7 ? 1 : 0) + (u.boardRate >= .5 ? 1 : 0)};
  int workLeft(SubjectStatus s) => s.units.fold(0, (n, u) => n + lessonsLeft[u.unit.id]! + practiceLeft[u.unit.id]!);
  // Study days before each subject's study leave, from today (counted on the full calendar, not just the shown window).
  int windowFrom(SubjectStatus s, DateTime d) {
    final end = _day(s.paper).subtract(const Duration(days: _leaveDays));
    var n = 0;
    for (var x = d; x.isBefore(end); x = x.add(const Duration(days: 1))) {
      if (studyDay(x) && !_inLeave(x, status)) n++;
    }
    return n;
  }

  // Feasibility: can each subject's work fit in its window, given every
  // earlier subject also needs its share? Earliest-deadline-first check.
  final shortBy = <String, int>{};
  final triage = <String>{};
  {
    var used = 0;
    for (final s in status) {
      final cap = (windowFrom(s, today) * perDay * .8).floor(); // ~20% of slots go to spaced reviews
      used += workLeft(s);
      if (used > cap) {
        shortBy[s.subject.short] = used - cap;
        triage.add(s.subject.id);
      }
    }
  }

  final credit = {for (final s in status) s.subject.id: 0.0};
  final reviews = <DateTime, List<UnitStatus>>{};
  final reviewed = <String, int>{};
  final out = <PlanDay>[];

  for (var d = 0; d < horizon; d++) {
    final date = today.add(Duration(days: d));
    final examToday = status.where((s) => _day(s.paper) == date).toList();
    if (examToday.isNotEmpty) {
      out.add(PlanDay(date, [for (final s in examToday) PlanTask(TaskKind.lastMinute, s.subject, null, 'Last-minute sheet before the paper', 15)], exam: examToday.map((s) => s.subject.short).join(', ')));
      continue;
    }
    if (p.restDays.contains(date.weekday)) {
      out.add(PlanDay(date, const [], rest: true));
      continue;
    }
    final open = status.where((s) => _day(s.paper).isAfter(date)).toList();
    if (open.isEmpty) break;
    final tasks = <PlanTask>[];
    var minutes = 0;
    bool fits(int m) => minutes + m <= budget;
    void add(PlanTask t) {
      tasks.add(t);
      minutes += t.minutes;
    }

    // Study leave: the nearest paper is within two days.
    final next = open.first;
    final gap = _day(next.paper).difference(date).inDays;
    if (gap <= _leaveDays) {
      add(PlanTask(TaskKind.paper, next.subject, null, gap == 1 ? 'Timed past paper, then mark it' : 'Timed past paper', min(budget, 60)));
      final weak = [...next.units]..sort((a, b) => b.need.compareTo(a.need));
      for (final u in weak) {
        if (!fits(_slot + 20)) break;
        add(PlanTask(TaskKind.board, next.subject, u.unit, 'Board questions: ${u.unit.title}', _slot));
      }
      if (fits(20) || tasks.length < 2) add(PlanTask(TaskKind.lastMinute, next.subject, null, 'Last-minute revision sheet', 20));
      out.add(PlanDay(date, _merge(tasks)));
      continue;
    }

    // 1. Spaced reviews due today (at most a third of the day), oldest first.
    final due = (reviews.remove(date) ?? [])..removeWhere((u) => !_day(_paperOf(u, status)).isAfter(date));
    for (final u in due.take(max(1, perDay ~/ 3))) {
      if (!fits(_reviewMin)) break;
      add(PlanTask(TaskKind.revise, u.subject, u.unit, 'Quick review: ${u.unit.title}', _reviewMin));
    }

    // 2. Fixed weekly blocks, inside the budget.
    PlanTask? weekly;
    if (date.weekday == DateTime.saturday) {
      final ready = open.where((s) => s.units.every((u) => lessonsLeft[u.unit.id]! <= u.lessons ~/ 3)).toList();
      if (ready.isNotEmpty && budget >= 60) {
        final s = ready[(date.day ~/ 7) % ready.length];
        weekly = PlanTask(TaskKind.paper, s.subject, null, 'Timed past paper: ${s.subject.short}', 60);
      }
    } else if (date.weekday == DateTime.sunday && budget >= 50) {
      weekly = PlanTask(TaskKind.revise, open.first.subject, null, 'Weekly review of mistakes', 20);
    }
    if (weekly != null) minutes += weekly.minutes;

    // 3. Spread today's remaining slots by credit.
    final studyOpen = open.where((s) => _day(s.paper).difference(date).inDays > _leaveDays).toList();
    for (final s in studyOpen) {
      final w = max(1, windowFrom(s, date));
      credit[s.subject.id] = credit[s.subject.id]! + workLeft(s) / w;
    }
    final learnt = <PlanTask>[], practised = <PlanTask>[];
    var guard = 0;
    while (fits(_slot) && studyOpen.isNotEmpty && guard++ < 24) {
      studyOpen.sort((a, b) {
        final c = credit[b.subject.id]!.compareTo(credit[a.subject.id]!);
        return c != 0 ? c : a.paper.compareTo(b.paper);
      });
      final s = studyOpen.first;
      credit[s.subject.id] = credit[s.subject.id]! - 1;
      final t = _nextTask(s, lessonsLeft, practiceLeft, reviewed, triage.contains(s.subject.id));
      if (t.kind == TaskKind.learn) {
        learnt.add(t);
        final u = s.units.firstWhere((x) => x.unit.id == t.unit!.id);
        if (lessonsLeft[u.unit.id] == 0) {
          for (final k in _spacing) {
            (reviews[date.add(Duration(days: k))] ??= []).add(u);
          }
        }
      } else {
        practised.add(t);
      }
      minutes += t.minutes;
    }
    // New learning first while fresh, then practice, then the weekly block.
    tasks
      ..addAll(_interleave(learnt))
      ..addAll(_interleave(practised));
    if (weekly != null) tasks.add(weekly);
    out.add(PlanDay(date, _merge(tasks)));
  }
  return Plan(out, shortBy);
}

DateTime _paperOf(UnitStatus u, List<SubjectStatus> status) => status.firstWhere((s) => s.subject.id == u.subject.id).paper;

bool _inLeave(DateTime d, List<SubjectStatus> status) {
  for (final s in status) {
    final g = _day(s.paper).difference(d).inDays;
    if (g > 0 && g <= _leaveDays) return true;
  }
  return false;
}

/// The next block for a subject: a lesson from the first unfinished unit
/// (syllabus order, or most-asked first in triage), else practice on the
/// weakest unit, else board questions on the least-reviewed unit.
PlanTask _nextTask(SubjectStatus s, Map<String, int> lessonsLeft, Map<String, int> practiceLeft, Map<String, int> reviewed, bool triage) {
  final order = [...s.units];
  if (triage) order.sort((a, b) => (b.boardRate * 2 + b.need).compareTo(a.boardRate * 2 + a.need));
  for (final u in order) {
    if (lessonsLeft[u.unit.id]! > 0) {
      lessonsLeft[u.unit.id] = lessonsLeft[u.unit.id]! - 1;
      return PlanTask(TaskKind.learn, s.subject, u.unit, 'Learn: ${u.unit.title}', _slot);
    }
  }
  final byNeed = [...s.units]..sort((a, b) => b.need.compareTo(a.need));
  for (final u in byNeed) {
    if (practiceLeft[u.unit.id]! > 0) {
      practiceLeft[u.unit.id] = practiceLeft[u.unit.id]! - 1;
      final weak = u.mastery < .7;
      return PlanTask(weak ? TaskKind.practice : TaskKind.board, s.subject, u.unit, '${weak ? 'Practise' : 'Board questions'}: ${u.unit.title}', _slot);
    }
  }
  // Everything done: keep rotating board questions, least-reviewed and weakest first.
  byNeed.sort((a, b) {
    final c = (reviewed[a.unit.id] ?? 0).compareTo(reviewed[b.unit.id] ?? 0);
    return c != 0 ? c : b.need.compareTo(a.need);
  });
  final u = byNeed.first;
  reviewed[u.unit.id] = (reviewed[u.unit.id] ?? 0) + 1;
  return PlanTask(TaskKind.board, s.subject, u.unit, 'Board questions: ${u.unit.title}', _slot);
}

/// Avoids two blocks of the same subject back to back when there is a choice,
/// but keeps blocks of the same unit together so they merge.
List<PlanTask> _interleave(List<PlanTask> ts) {
  final groups = <String, List<PlanTask>>{};
  for (final t in ts) {
    (groups['${t.subject.id}|${t.unit?.id}'] ??= []).add(t);
  }
  final keys = groups.keys.toList();
  final out = <PlanTask>[];
  String? lastSubject;
  while (keys.isNotEmpty) {
    final i = keys.indexWhere((k) => !k.startsWith('$lastSubject|'));
    final k = keys.removeAt(i < 0 ? 0 : i);
    out.addAll(groups[k]!);
    lastSubject = k.split('|').first;
  }
  return out;
}

/// Joins slots on the same unit and kind into one longer task.
List<PlanTask> _merge(List<PlanTask> tasks) {
  final out = <PlanTask>[];
  final count = <PlanTask, int>{};
  for (final t in tasks) {
    final i = out.indexWhere((o) => o.kind == t.kind && o.unit != null && o.unit?.id == t.unit?.id);
    if (i < 0) {
      out.add(t);
      count[t] = 1;
    } else {
      final o = out[i];
      final n = count.remove(o)! + 1;
      final base = o.title.replaceFirst(RegExp(r' \(\d+ lessons\)$'), '');
      final m = PlanTask(o.kind, o.subject, o.unit, o.kind == TaskKind.learn ? '$base ($n lessons)' : base, o.minutes + t.minutes);
      out[i] = m;
      count[m] = n;
    }
  }
  return out;
}

/// Days until the first board paper among the student's subjects.
int daysToFirstPaper(Progress p, ContentRepo repo) {
  final ids = p.subjects.isEmpty ? icse2027Papers.keys : p.subjects;
  final now = DateTime.now();
  final today = DateTime(now.year, now.month, now.day);
  var best = 9999;
  for (final id in ids) {
    best = min(best, paperDate(id, p).difference(today).inDays);
  }
  return best == 9999 ? p.daysToExam : max(0, best);
}

/// One-line summary for notifications and Oscar.
String planSummary(PlanDay d) {
  if (d.exam != null) return 'Paper today: ${d.exam}. Read the last-minute sheet and stay calm.';
  if (d.rest) return 'Rest day. A short review keeps your streak.';
  final by = <String, int>{};
  for (final t in d.tasks) {
    by[t.subject.short] = (by[t.subject.short] ?? 0) + t.minutes;
  }
  return '${d.minutes} min today: ${by.entries.map((e) => '${e.key} ${e.value}m').join(', ')}. First: ${d.tasks.first.title}.';
}

/// A compact description of the student for Oscar: who they are, what is left
/// and where they are weak. Built from local progress only.
String studentProfile(Progress p, ContentRepo repo) {
  final st = syllabusStatus(p, repo);
  final units = [for (final s in st) ...s.units];
  final tried = units.where((u) => u.answered >= 4).toList()..sort((a, b) => a.mastery.compareTo(b.mastery));
  final plan = buildPlan(p, repo, maxDays: 1);
  final lines = <String>[
    if (p.name.isNotEmpty) 'Name: ${p.name}',
    'ICSE Class 10, board exams 2027. First paper in ${daysToFirstPaper(p, repo)} days.',
    'Subjects and syllabus done: ${st.map((s) {
      final pr = predict(s);
      return '${s.subject.short} ${(s.syllabus * 100).round()}% (paper ${s.paper.day}/${s.paper.month}${pr.ready ? ', estimated ${pr.low}-${pr.high}%' : ''})';
    }).join('; ')}',
    'Accuracy ${p.accuracy}% over ${p.questionsAnswered} questions, ${p.lessonsDone} lessons, streak ${p.streak} days, ${p.minutesStudied} minutes studied, daily study target ${p.hoursPerDay} h.',
    if (tried.isNotEmpty) 'Weakest topics: ${tried.take(6).map((u) => '${u.subject.short}: ${u.unit.title} ${(u.mastery * 100).round()}%').join('; ')}',
    if (tried.length > 6) 'Strongest topics: ${tried.reversed.take(4).map((u) => '${u.subject.short}: ${u.unit.title}').join('; ')}',
    if (units.where((u) => !u.started).isNotEmpty) 'Not started yet: ${units.where((u) => !u.started).take(12).map((u) => u.unit.title).join(', ')}',
    if (plan.isNotEmpty) 'Today\'s plan: ${planSummary(plan.first)}',
    if (p.reason.isNotEmpty) 'Why they study: ${p.reason}',
  ];
  return lines.join('\n');
}
