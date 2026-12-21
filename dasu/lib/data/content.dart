import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';

/// One teaching card shown before (or between) exercises.
class TeachCard {
  final String title;
  final String body;
  final String? diagram;
  TeachCard(this.title, this.body, this.diagram);
  factory TeachCard.fromJson(Map<String, dynamic> j) => TeachCard(j['title'] ?? '', j['body'] ?? '', j['diagram']);
}

/// Question types: mcq, tf, fill, num, match, order.
class Question {
  final String id;
  final String type;
  final String q;
  final List<String> options;
  final List<List<String>> pairs;
  final String answer;
  final String solution;
  final String unit;
  final int difficulty;
  final int marks;
  final String? unitLabel;
  final String? source;
  final bool authored;

  /// Written in the style of recurring board questions for this topic.
  final bool board;
  Question({
    required this.id,
    required this.type,
    required this.q,
    this.options = const [],
    this.pairs = const [],
    required this.answer,
    this.solution = '',
    required this.unit,
    this.difficulty = 2,
    this.marks = 1,
    this.unitLabel,
    this.source,
    this.authored = false,
    this.board = false,
  });

  factory Question.fromJson(Map<String, dynamic> j, {String? unit, bool authored = false}) {
    final t = j['t'] as String;
    final rawO = (j['o'] as List?) ?? const [];
    return Question(
      id: j['id'],
      type: t,
      q: j['q'] ?? '',
      options: t == 'match' ? const [] : rawO.map((e) => '$e').toList(),
      pairs: t == 'match' ? rawO.map((e) => (e as List).map((x) => '$x').toList()).toList() : const [],
      answer: '${j['a'] ?? ''}',
      solution: j['s'] ?? '',
      unit: unit ?? j['u'] ?? '',
      difficulty: j['d'] ?? (authored ? 1 : 2),
      marks: j['m'] ?? 1,
      unitLabel: j['un'],
      source: j['src'],
      authored: authored,
      board: j['b'] == 1,
    );
  }
}

class Lesson {
  final String id;
  final String title;
  final List<TeachCard> cards;
  final List<Question> questions;
  Lesson(this.id, this.title, this.cards, this.questions);
}

class Unit {
  final String id;
  final String title;
  final String? section;
  final List<Lesson> lessons;
  final List<Question> bank;

  /// Board-style questions for this unit.
  final List<Question> board;

  /// Years this unit's ideas appeared in past ICSE papers, out of [boardOf] papers checked.
  final List<int> boardYears;
  final int boardOf;
  Unit(this.id, this.title, this.section, this.lessons, this.bank, {this.board = const [], this.boardYears = const [], this.boardOf = 0});
  List<Question> get allQuestions => [for (final l in lessons) ...l.questions, ...board, ...bank];
  double get boardRate => boardOf == 0 ? 0 : boardYears.length / boardOf;
  /// Short form for tight spaces such as the unit banner.
  String? get boardShort => boardOf == 0 || boardYears.isEmpty ? null : '${boardYears.length}/$boardOf papers';
  String? get boardNote => boardOf == 0 || boardYears.isEmpty ? null : 'Asked in ${boardYears.length} of $boardOf papers';
}

class SubjectMeta {
  final String id, name, short, paper, code, icon, group, blurb;
  final String? hindi;
  final Color color;
  final bool optional;
  final List<UnitMeta> units;
  final Map<String, dynamic> stats;
  SubjectMeta.fromJson(Map<String, dynamic> j)
      : id = j['id'],
        name = j['name'],
        short = j['short'] ?? j['name'],
        paper = j['paper'] ?? '',
        code = j['code'] ?? '',
        icon = j['icon'] ?? 'subj-${j['id']}',
        group = j['group'] ?? 'core',
        blurb = j['blurb'] ?? '',
        hindi = j['hindi'],
        optional = j['optional'] == true,
        color = _hex(j['color'] ?? '#1CB0F6'),
        units = ((j['units'] as List?) ?? []).map((u) => UnitMeta.fromJson(u)).toList(),
        stats = Map<String, dynamic>.from(j['stats'] ?? {});
  int get lessonCount => units.fold(0, (n, u) => n + u.lessons.length);
  int get questionCount => (stats['authored'] ?? 0) + (stats['bank'] ?? 0);
}

class UnitMeta {
  final String id, title;
  final String? section;
  final List<({String id, String title})> lessons;
  final int bankCount, boardCount;
  final List<int> boardYears;
  final int boardOf;
  UnitMeta.fromJson(Map<String, dynamic> j)
      : id = j['id'],
        boardCount = j['boardCount'] ?? 0,
        boardYears = ((j['bf']?['y'] as List?) ?? const []).map((e) => e as int).toList(),
        boardOf = j['bf']?['of'] ?? 0,
        title = j['title'],
        section = j['section'],
        bankCount = j['bankCount'] ?? 0,
        lessons = ((j['lessons'] as List?) ?? []).map((l) => (id: l['id'] as String, title: l['title'] as String)).toList();
}

Color _hex(String s) {
  var h = s.replaceAll('#', '').trim();
  if (h.length == 6) h = 'FF$h';
  return Color(int.tryParse(h, radix: 16) ?? 0xFF1CB0F6);
}

/// Loads the bundled catalog and subject packs. Packs downloaded by the
/// content updater (in the app support folder) override the bundled ones.
class ContentRepo {
  ContentRepo._();
  static final ContentRepo instance = ContentRepo._();

  List<SubjectMeta> subjects = [];
  int version = 0;
  Map<String, dynamic> totals = {};
  final Map<String, List<Unit>> _units = {};
  Directory? _ota;

  Future<void> init() async {
    try {
      final dir = await getApplicationSupportDirectory();
      _ota = Directory('${dir.path}/content');
    } catch (_) {}
    final raw = await _read('catalog.json');
    final j = jsonDecode(raw) as Map<String, dynamic>;
    version = j['version'] ?? 0;
    totals = Map<String, dynamic>.from(j['totals'] ?? {});
    subjects = (j['subjects'] as List).map((s) => SubjectMeta.fromJson(s)).toList();
  }

  Future<String> _read(String name) async {
    final f = _ota == null ? null : File('${_ota!.path}/$name');
    if (f != null && await f.exists()) {
      try {
        return await f.readAsString();
      } catch (_) {}
    }
    return rootBundle.loadString('assets/content/$name');
  }

  SubjectMeta? subject(String id) {
    for (final s in subjects) {
      if (s.id == id) return s;
    }
    return null;
  }

  Future<List<Unit>> units(String subjectId) async {
    final cached = _units[subjectId];
    if (cached != null) return cached;
    final j = jsonDecode(await _read('$subjectId.json')) as Map<String, dynamic>;
    final bank = <String, List<Question>>{};
    for (final b in (j['bank'] as List? ?? [])) {
      final q = Question.fromJson(Map<String, dynamic>.from(b));
      bank.putIfAbsent(q.unit, () => []).add(q);
    }
    final list = <Unit>[];
    for (final u in (j['units'] as List)) {
      final uid = u['id'] as String;
      final lessons = <Lesson>[];
      for (final l in (u['lessons'] as List)) {
        lessons.add(Lesson(
          l['id'],
          l['title'],
          (l['cards'] as List).map((c) => TeachCard.fromJson(Map<String, dynamic>.from(c))).toList(),
          (l['questions'] as List).map((q) => Question.fromJson(Map<String, dynamic>.from(q), unit: uid, authored: true)).toList(),
        ));
      }
      list.add(Unit(
        uid,
        u['title'],
        u['section'],
        lessons,
        bank[uid] ?? [],
        board: ((u['bq'] as List?) ?? const []).map((q) => Question.fromJson(Map<String, dynamic>.from(q), unit: uid, authored: true)).toList(),
        boardYears: ((u['bf']?['y'] as List?) ?? const []).map((e) => e as int).toList(),
        boardOf: u['bf']?['of'] ?? 0,
      ));
    }
    _units[subjectId] = list;
    return list;
  }

  /// A unit that is already loaded, without waiting.
  Unit? loadedUnit(String unitId) {
    for (final u in _units[unitId.split('.').first] ?? const <Unit>[]) {
      if (u.id == unitId) return u;
    }
    return null;
  }

  Future<Unit?> unit(String unitId) async {
    final sid = unitId.split('.').first;
    for (final u in await units(sid)) {
      if (u.id == unitId) return u;
    }
    return null;
  }

  /// Every question for a subject, used by search and weak-topic drills.
  Future<List<Question>> allQuestions(String subjectId) async => [for (final u in await units(subjectId)) ...u.allQuestions];

  void clearCache() => _units.clear();
  Directory? get otaDir => _ota;
}
