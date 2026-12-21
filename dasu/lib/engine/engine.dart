import 'dart:math';

import '../data/content.dart';
import '../data/progress.dart';

enum NodeKind { lesson, practice, chest, test }

enum NodeState { locked, active, done }

class PathNode {
  final String id;
  final NodeKind kind;
  final String title;
  final Unit unit;
  final Lesson? lesson;
  final int index; // position inside the unit
  NodeState state = NodeState.locked;
  PathNode(this.id, this.kind, this.title, this.unit, this.lesson, this.index);
}

class UnitPath {
  final Unit unit;
  final int number;
  final List<PathNode> nodes;
  UnitPath(this.unit, this.number, this.nodes);
  bool get done => nodes.every((n) => n.state == NodeState.done);
  int get doneCount => nodes.where((n) => n.state == NodeState.done).length;
}

/// Builds the Duolingo-style single path for a subject: for every unit
/// lesson nodes, a practice node, a reward chest and a unit test trophy.
List<UnitPath> buildPath(List<Unit> units, Progress p) {
  final out = <UnitPath>[];
  var number = 0;
  for (final u in units) {
    number++;
    final nodes = <PathNode>[];
    var i = 0;
    for (final l in u.lessons) {
      nodes.add(PathNode('${l.id}#L', NodeKind.lesson, l.title, u, l, i++));
      if (nodes.length == 2) nodes.add(PathNode('${u.id}#C', NodeKind.chest, 'Reward chest', u, null, i++));
    }
    if (u.bank.length + u.lessons.fold<int>(0, (n, l) => n + l.questions.length) >= 8) {
      nodes.add(PathNode('${u.id}#P', NodeKind.practice, 'Practice: ${u.title}', u, null, i++));
    }
    if (!nodes.any((n) => n.kind == NodeKind.chest)) nodes.add(PathNode('${u.id}#C', NodeKind.chest, 'Reward chest', u, null, i++));
    nodes.add(PathNode('${u.id}#T', NodeKind.test, 'Unit ${number} review', u, null, i++));
    out.add(UnitPath(u, number, nodes));
  }
  // Linear unlock: first not-done node is active, the rest locked.
  var activeSet = false;
  for (final up in out) {
    for (final n in up.nodes) {
      final done = n.kind == NodeKind.chest ? p.chests.contains(n.id) : p.nodeDone(n.id);
      if (done) {
        n.state = NodeState.done;
      } else if (!activeSet) {
        n.state = NodeState.active;
        activeSet = true;
      } else {
        n.state = NodeState.locked;
      }
    }
  }
  return out;
}

/// One step of a session: a teaching card or a question.
class Step {
  final TeachCard? card;
  final Question? question;
  final bool review; // a retry of a question missed earlier in this session
  Step.card(this.card)
      : question = null,
        review = false;
  Step.q(this.question, {this.review = false}) : card = null;
  bool get isCard => card != null;
}

enum SessionKind { lesson, practice, test, review, mistakes, drill, jump, placement, mock }

class Session {
  final SessionKind kind;
  final String nodeId;
  final String title;
  final List<Step> steps;
  final bool usesHearts;
  final int? seconds; // time limit for drills
  final String? subject;
  Session({required this.kind, required this.nodeId, required this.title, required this.steps, this.usesHearts = true, this.seconds, this.subject});
  int get questionCount => steps.where((s) => !s.isCard).length;
}

int _targetDifficulty(double mastery) => mastery < .4 ? 1 : (mastery < .75 ? 2 : 3);

/// Questions shown recently in this run, newest last, so the next session
/// does not open with something the learner just saw.
final List<String> _recent = [];
void _remember(Iterable<Question> qs) {
  _recent.addAll(qs.map((q) => q.id));
  if (_recent.length > 120) _recent.removeRange(0, _recent.length - 120);
}

/// Same question with only the numbers changed.
String _template(Question q) => q.q.replaceAll(RegExp(r'[0-9][0-9.,]*'), '#').toLowerCase();

List<Question> _pickBank(List<Question> pool, int n, double mastery, Progress p, Random r, {Set<String>? avoid}) {
  if (pool.isEmpty || n <= 0) return [];
  final target = _targetDifficulty(mastery);
  final today = dayNumber();
  final recent = _recent.toSet();
  final scored = [...pool]..shuffle(r);
  double score(Question q) {
    final s = p.srs[q.id];
    var v = -(q.difficulty - target).abs() * .8;
    if (q.board) v += .7; // board-likely questions lead
    if (q.authored) v += .3;
    if (s == null) v += .6; // fresh questions first
    if (s != null && s.box >= 3) v -= 1.2; // already well known
    if (s != null && s.wrong > 0) v += .4;
    if (s != null && s.wrong == 0 && s.due > today) v -= .8; // answered right recently, not due yet
    if (recent.contains(q.id)) v -= 2;
    return v + r.nextDouble() * .5;
  }

  scored.sort((a, b) => score(b).compareTo(score(a)));
  final out = <Question>[];
  final templates = <String>{...?avoid};
  for (final q in scored) {
    if (out.length >= n) break;
    final t = _template(q);
    if (!templates.add(t)) continue;
    out.add(q);
  }
  _remember(out);
  return out;
}

/// Lesson: teach cards interleaved with the authored questions, then a few
/// adaptive bank questions. Repeats of a finished lesson skip the cards.
Session lessonSession(PathNode node, Progress p) {
  final l = node.lesson!;
  final r = Random();
  final repeat = p.nodeDone(node.id);
  final steps = <Step>[];
  final authored = [...l.questions];
  final cards = repeat ? <TeachCard>[] : l.cards;
  // Show each card, then 1–3 of the related questions, so learning is "teach a bit, test a bit".
  final per = cards.isEmpty ? 0 : (authored.length / cards.length).ceil().clamp(1, 4);
  var qi = 0;
  for (final c in cards) {
    steps.add(Step.card(c));
    for (var k = 0; k < per && qi < authored.length; k++) {
      steps.add(Step.q(authored[qi++]));
    }
  }
  final rest = authored.sublist(qi)..shuffle(r);
  steps.addAll(rest.map((q) => Step.q(q)));
  final m = p.unitMastery(node.unit.id);
  // Every lesson ends with board-style questions on this unit, so learners
  // practise the way CISCE asks while the idea is fresh.
  final used = {for (final q in authored) _template(q)};
  final board = _pickBank(node.unit.board, repeat ? 4 : 3, m, p, r, avoid: used);
  used.addAll(board.map(_template));
  final extra = _pickBank(node.unit.bank, repeat ? 3 : max(0, 6 - authored.length - board.length), m, p, r, avoid: used);
  steps.addAll(extra.map((q) => Step.q(q)));
  steps.addAll(board.map((q) => Step.q(q)));
  if (repeat) {
    final qs = steps.where((s) => !s.isCard).toList()..shuffle(r);
    return Session(kind: SessionKind.lesson, nodeId: node.id, title: l.title, steps: qs.take(10).toList(), subject: node.unit.id.split('.').first);
  }
  return Session(kind: SessionKind.lesson, nodeId: node.id, title: l.title, steps: steps, subject: node.unit.id.split('.').first);
}

Session practiceSession(PathNode node, Progress p) {
  final r = Random();
  final pool = node.unit.allQuestions;
  final qs = _pickBank(pool, 10, p.unitMastery(node.unit.id), p, r);
  return Session(kind: SessionKind.practice, nodeId: node.id, title: 'Practice', steps: qs.map((q) => Step.q(q)).toList(), subject: node.unit.id.split('.').first);
}

Session unitTest(PathNode node, Progress p) {
  final r = Random();
  final pool = node.unit.allQuestions;
  final hard = _pickBank(pool, 12, max(.8, p.unitMastery(node.unit.id)), p, r);
  return Session(kind: SessionKind.test, nodeId: node.id, title: '${node.unit.title}: unit review', steps: hard.map((q) => Step.q(q)).toList(), subject: node.unit.id.split('.').first);
}

/// "Jump here": test out of a unit. Passing marks the whole unit as done.
Session jumpTest(Unit u, Progress p) {
  final r = Random();
  final qs = _pickBank(u.allQuestions, 10, .9, p, r);
  return Session(kind: SessionKind.jump, nodeId: u.id, title: 'Jump ahead: ${u.title}', steps: qs.map((q) => Step.q(q)).toList(), usesHearts: false, subject: u.id.split('.').first);
}

/// Spaced-repetition review across all subjects the learner picked.
Future<Session> reviewSession(Progress p, {int n = 12}) async {
  final repo = ContentRepo.instance;
  final due = p.dueIds().toSet();
  final all = <Question>[];
  for (final s in p.subjects.isEmpty ? repo.subjects.map((e) => e.id) : p.subjects) {
    all.addAll(await repo.allQuestions(s));
  }
  final r = Random();
  var picked = all.where((q) => due.contains(q.id)).toList()..shuffle(r);
  if (picked.length < n) {
    // Top up with weakest-unit questions.
    final weak = [...all]..sort((a, b) => p.unitMastery(a.unit).compareTo(p.unitMastery(b.unit)));
    final seen = picked.map((q) => q.id).toSet();
    for (final q in weak.take(400).toList()..shuffle(r)) {
      if (picked.length >= n) break;
      if (seen.add(q.id)) picked.add(q);
    }
  }
  picked = picked.take(n).toList();
  return Session(kind: SessionKind.review, nodeId: '', title: 'Smart review', steps: picked.map((q) => Step.q(q)).toList(), usesHearts: false);
}

/// Board booster: board-style questions from the units CISCE asks most,
/// weighted towards the ones the learner is weakest in.
Future<Session> boardSession(Progress p, {String? subject, int n = 12}) async {
  final repo = ContentRepo.instance;
  final r = Random();
  final ids = subject != null ? [subject] : (p.subjects.isEmpty ? repo.subjects.map((e) => e.id).toList() : p.subjects);
  final units = <Unit>[];
  for (final s in ids) {
    units.addAll((await repo.units(s)).where((u) => u.board.isNotEmpty));
  }
  double weight(Unit u) => (u.boardOf == 0 ? .5 : u.boardRate) * (1.3 - p.unitMastery(u.id)) + r.nextDouble() * .25;
  units.sort((a, b) => weight(b).compareTo(weight(a)));
  final picked = <Question>[];
  var round = 0;
  while (picked.length < n && round < 4) {
    for (final u in units.take(8)) {
      final left = u.board.where((q) => !picked.contains(q)).toList();
      if (left.isEmpty) continue;
      picked.add(_pickBank(left, 1, p.unitMastery(u.id), p, r).first);
      if (picked.length >= n) break;
    }
    round++;
  }
  picked.shuffle(r);
  return Session(kind: SessionKind.review, nodeId: '', title: 'Board booster', steps: picked.map((q) => Step.q(q)).toList(), usesHearts: false, subject: subject);
}

Future<Session> mistakesSession(Progress p) async {
  final repo = ContentRepo.instance;
  final want = p.mistakes.take(40).toSet();
  final all = <Question>[];
  for (final s in repo.subjects) {
    all.addAll((await repo.allQuestions(s.id)).where((q) => want.contains(q.id)));
  }
  all.shuffle();
  return Session(kind: SessionKind.mistakes, nodeId: '', title: 'Fix your mistakes', steps: all.take(10).map((q) => Step.q(q)).toList(), usesHearts: false);
}

Future<Session> drillSession(Progress p, String subjectId, {int seconds = 120}) async {
  final qs = (await ContentRepo.instance.allQuestions(subjectId)).where((q) => q.type == 'mcq' || q.type == 'tf' || q.type == 'num').toList()..shuffle();
  return Session(kind: SessionKind.drill, nodeId: '', title: 'Speed drill', steps: qs.take(40).map((q) => Step.q(q)).toList(), usesHearts: false, seconds: seconds, subject: subjectId);
}

Future<Session> unitPractice(Progress p, Unit u) async {
  final qs = _pickBank(u.allQuestions, 10, p.unitMastery(u.id), p, Random());
  return Session(kind: SessionKind.practice, nodeId: '', title: u.title, steps: qs.map((q) => Step.q(q)).toList(), usesHearts: false, subject: u.id.split('.').first);
}

/// Normalises an answer for comparison: lower case, trimmed, no spaces or trailing dot.
String norm(String s) => s.toLowerCase().replaceAll(RegExp(r'\s+'), ' ').replaceAll(RegExp(r'[.]$'), '').trim();

double? _num(String s) {
  final t = s.replaceAll(',', '').replaceAll(' ', '').trim();
  final f = RegExp(r'^(-?\d+(?:\.\d+)?)/(\d+(?:\.\d+)?)$').firstMatch(t);
  if (f != null) {
    final d = double.parse(f.group(2)!);
    return d == 0 ? null : double.parse(f.group(1)!) / d;
  }
  return double.tryParse(t);
}

bool checkNumeric(String given, String answer) {
  final g = _num(given);
  final a = _num(answer);
  if (g == null || a == null) return norm(given) == norm(answer);
  // 1% tolerance, at least 0.005, so 0.33 counts for 1/3.
  final tol = max(0.005, a.abs() * 0.01);
  return (g - a).abs() <= tol;
}

/// Weakest units across the learner's subjects, for the "For you" card.
Future<List<({Unit unit, double mastery, String subject})>> weakUnits(Progress p, {int n = 3}) async {
  final repo = ContentRepo.instance;
  final out = <({Unit unit, double mastery, String subject})>[];
  for (final s in p.subjects) {
    for (final u in await repo.units(s)) {
      if (!p.mastery.containsKey(u.id)) continue;
      out.add((unit: u, mastery: p.unitMastery(u.id), subject: s));
    }
  }
  out.sort((a, b) => a.mastery.compareTo(b.mastery));
  return out.take(n).toList();
}


/// Marks a question carries in a model paper (ICSE style: objective 1, working 2).
int paperMarks(Question q) => (q.type == 'mcq' || q.type == 'tf') ? 1 : 2;

/// A full model question paper in the ICSE pattern, built fresh every time from
/// board-style questions. Section A is compulsory and covers the whole syllabus;
/// Section B goes deep into the four chapters CISCE asks most, weighted to your weak spots.
Future<Session> modelPaper(Progress p, String subjectId, {int? seed}) async {
  final repo = ContentRepo.instance;
  final r = Random(seed ?? DateTime.now().millisecondsSinceEpoch);
  final units = (await repo.units(subjectId)).where((u) => u.allQuestions.isNotEmpty && !u.id.endsWith('.toolkit')).toList();
  final used = <String>{};
  final usedText = <String>{};
  bool fresh(Question q) => !used.contains(q.id) && !usedText.contains(q.q.trim().toLowerCase());
  void take(Question q) {
    used.add(q.id);
    usedText.add(q.q.trim().toLowerCase());
  }
  final steps = <Step>[];
  final meta = repo.subject(subjectId);
  steps.add(Step.card(TeachCard('Section A · 40 marks',
      'Attempt every question. Short questions from the whole ${meta?.name ?? ''} syllabus, the way Section A of the board paper is set. One mark for each objective question, two where working is needed.\n\nNo hearts and no second tries, like the real exam. You see each answer as you go, and your marks out of 80 at the end.', null)));
  // Section A: spread across every unit, objective-heavy.
  final a = <Question>[];
  final order = [...units]..shuffle(r);
  var marks = 0;
  var round = 0;
  while (marks < 40 && round < 30) {
    for (final u in order) {
      if (marks >= 40) break;
      final pool = [...u.board, ...u.allQuestions].where(fresh).toList();
      if (pool.isEmpty) continue;
      final q = _pickBank(pool, 1, p.unitMastery(u.id), p, r).firstOrNull ?? pool.first;
      take(q);
      a.add(q);
      marks += paperMarks(q);
    }
    round++;
  }
  steps.addAll(a.map((q) => Step.q(q)));
  // Section B: the four most-asked units, weighted towards weaker ones.
  double w(Unit u) => (u.boardOf == 0 ? .4 : u.boardRate) * (1.25 - p.unitMastery(u.id)) + r.nextDouble() * .3;
  final deep = [...units]..sort((x, y) => w(y).compareTo(w(x)));
  steps.add(Step.card(TeachCard('Section B · 40 marks',
      'Four long questions, ten marks each, from the chapters the board sets most often: ${deep.take(4).map((u) => u.title).join(', ')}.\n\nTake your time on the working. Board examiners give marks for every correct step.', null)));
  for (final u in deep.take(4)) {
    var m = 0;
    final pool = [...u.board, ...u.allQuestions.where((q) => q.difficulty >= 2), ...u.allQuestions];
    for (final q in pool) {
      if (m >= 10) break;
      if (!fresh(q)) continue;
      take(q);
      steps.add(Step.q(q));
      m += paperMarks(q);
    }
  }
  return Session(kind: SessionKind.mock, nodeId: '', title: 'Model paper: ${meta?.name ?? subjectId}', steps: steps, usesHearts: false, seconds: 60 * 60, subject: subjectId);
}
