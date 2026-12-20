import 'dart:math';

import '../data/content.dart';
import '../data/progress.dart';

/// ICSE 2027 timetable published by CISCE on 10 November 2026.
const icse2027Papers = <String, String>{
  'english': '2027-02-15',
  'literature': '2027-02-18',
  'maths': '2027-02-22',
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

/// Builds a day-by-day plan up to the last paper. Subjects whose paper is near
/// get more time; inside a subject, unfinished and weak units that the board
/// asks often come first. The plan is rebuilt from progress every time, so it
/// adapts as the student studies.
List<PlanDay> buildPlan(Progress p, ContentRepo repo, {int maxDays = 120}) {
  final status = syllabusStatus(p, repo);
  if (status.isEmpty) return [];
  final today = _day(DateTime.now());
  final last = status.map((s) => s.paper).reduce((a, b) => a.isAfter(b) ? a : b);
  final days = min(maxDays, last.difference(today).inDays + 1);
  final slot = 25;
  final perDay = max(1, (p.hoursPerDay * 60 / slot).round());
  // Work remaining per unit, consumed as the plan is laid out.
  final remainingLessons = {for (final s in status) for (final u in s.units) u.unit.id: u.lessons - u.lessonsDone};
  final reviewed = <String, int>{};
  final out = <PlanDay>[];
  for (var d = 0; d < days; d++) {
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
    final open = status.where((s) => s.paper.isAfter(date)).toList();
    if (open.isEmpty) break;
    final next = open.first; // nearest paper
    final gap = next.paper.difference(date).inDays;
    final tasks = <PlanTask>[];
    if (gap <= 2) {
      // Study leave right before a paper: only that subject.
      tasks.add(PlanTask(TaskKind.paper, next.subject, null, gap == 1 ? 'Timed past paper, then mark it' : 'Timed past paper', 50));
      tasks.add(PlanTask(TaskKind.lastMinute, next.subject, null, 'Last-minute revision sheet', 20));
      final weak = [...next.units]..sort((a, b) => b.need.compareTo(a.need));
      for (final u in weak.take(max(0, perDay - 3))) {
        tasks.add(PlanTask(TaskKind.board, next.subject, u.unit, 'Board questions: ${u.unit.title}', slot));
      }
    } else {
      // Share slots across open subjects by urgency.
      final weight = <SubjectStatus, double>{};
      for (final s in open) {
        final left = s.units.fold<double>(0, (n, u) => n + u.need) + 1;
        final dl = max(1, s.paper.difference(date).inDays);
        weight[s] = left / pow(dl, .7);
      }
      final r = Random(date.millisecondsSinceEpoch ~/ 86400000);
      final picks = <SubjectStatus>[];
      for (var i = 0; i < perDay; i++) {
        final tot = weight.values.fold<double>(0, (a, b) => a + b);
        var x = r.nextDouble() * tot;
        SubjectStatus pick = open.first;
        for (final e in weight.entries) {
          x -= e.value;
          if (x <= 0) {
            pick = e.key;
            break;
          }
        }
        picks.add(pick);
        weight[pick] = weight[pick]! * .55; // spread the day across subjects
      }
      for (final s in picks) {
        final units = [...s.units]..sort((a, b) => b.need.compareTo(a.need));
        UnitStatus? learn;
        for (final u in units) {
          if ((remainingLessons[u.unit.id] ?? 0) > 0) {
            learn = u;
            break;
          }
        }
        if (learn != null) {
          remainingLessons[learn.unit.id] = remainingLessons[learn.unit.id]! - 1;
          tasks.add(PlanTask(TaskKind.learn, s.subject, learn.unit, 'Learn: ${learn.unit.title}', slot));
        } else {
          final u = units.firstWhere((u) => (reviewed[u.unit.id] ?? 0) == units.map((x) => reviewed[x.unit.id] ?? 0).reduce(min), orElse: () => units.first);
          reviewed[u.unit.id] = (reviewed[u.unit.id] ?? 0) + 1;
          tasks.add(PlanTask(u.mastery < .7 ? TaskKind.practice : TaskKind.board, s.subject, u.unit, '${u.mastery < .7 ? 'Practise' : 'Board questions'}: ${u.unit.title}', slot));
        }
      }
      if (date.weekday == DateTime.sunday) tasks.add(PlanTask(TaskKind.revise, open.first.subject, null, 'Weekly review of mistakes', 20));
      // A timed past paper every Saturday once a subject's lessons are mostly done.
      if (date.weekday == DateTime.saturday) {
        final ready = open.where((s) => s.units.every((u) => (remainingLessons[u.unit.id] ?? 0) <= u.lessons ~/ 3)).toList();
        if (ready.isNotEmpty) {
          final s = ready[(date.day ~/ 7) % ready.length];
          tasks.add(PlanTask(TaskKind.paper, s.subject, null, 'Timed past paper: ${s.subject.short}', 60));
        }
      }
    }
    out.add(PlanDay(date, _merge(tasks)));
  }
  return out;
}

/// Joins back-to-back slots on the same unit into one longer task.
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
