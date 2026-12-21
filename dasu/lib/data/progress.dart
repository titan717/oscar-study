import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

int dayNumber([DateTime? t]) {
  final d = (t ?? DateTime.now());
  return DateTime.utc(d.year, d.month, d.day).millisecondsSinceEpoch ~/ 86400000;
}

DateTime dayDate(int n) => DateTime.fromMillisecondsSinceEpoch(n * 86400000, isUtc: true);

/// Leitner box spacing in days for boxes 0..5.
const srsGaps = [0, 1, 3, 7, 16, 35];

class SrsItem {
  int box;
  int due;
  int wrong;
  int seen;
  SrsItem({this.box = 0, this.due = 0, this.wrong = 0, this.seen = 0});
  Map<String, dynamic> toJson() => {'b': box, 'd': due, 'w': wrong, 's': seen};
  factory SrsItem.fromJson(Map j) => SrsItem(box: j['b'] ?? 0, due: j['d'] ?? 0, wrong: j['w'] ?? 0, seen: j['s'] ?? 0);
}

class LeagueTier {
  final String id, name;
  const LeagueTier(this.id, this.name);
}

const leagueTiers = [
  LeagueTier('bronze', 'Bronze'),
  LeagueTier('silver', 'Silver'),
  LeagueTier('gold', 'Gold'),
  LeagueTier('emerald', 'Emerald'),
  LeagueTier('sapphire', 'Sapphire'),
  LeagueTier('ruby', 'Ruby'),
  LeagueTier('amethyst', 'Amethyst'),
  LeagueTier('diamond', 'Diamond'),
];

class Rival {
  final String name;
  final int xp;
  final bool me;
  final int avatar;
  Rival(this.name, this.xp, this.me, this.avatar);
}

class Quest {
  final String id, title, icon;
  final int goal, progress, reward;
  Quest(this.id, this.title, this.icon, this.goal, this.progress, this.reward);
  bool get done => progress >= goal;
}

/// All learner state. Saved as JSON in the app support folder; nothing leaves
/// the device except questions the learner chooses to send to Oscar.
class Progress extends ChangeNotifier {
  Progress._();
  static final Progress instance = Progress._();

  static const maxHearts = 5;
  static const heartRegenMinutes = 240;

  // Profile
  String name = '';
  bool onboarded = false;
  List<String> subjects = [];
  int dailyGoal = 30;
  String examMonth = '2027-02';
  String themeMode = 'light';
  /// True once the student picks a theme by hand; until then 1.5 resets the old automatic 'system' value to light.
  bool themeChosen = false;
  bool sound = true;
  bool haptics = true;
  bool autoUpdate = true;
  String focus = 'physics';
  String reason = '';
  int placement = 0;

  // Economy
  int xp = 0;
  int gems = 500;
  int hearts = maxHearts;
  int heartsAt = 0; // epoch minutes when the last heart was lost
  bool unlimitedHearts = false;
  int freezes = 1;
  int doubleXpUntil = 0; // epoch seconds

  // Streak
  int streak = 0;
  int longestStreak = 0;
  int lastDay = 0;
  Set<int> activeDays = {};
  Set<int> frozenDays = {};
  Set<int> pauseDays = {}; // planned rest days (2 per month) that protect the streak
  int freezeEarnedAt = 0; // streak length when the last freeze was earned
  String? streakNotice; // one-off message: freeze used, freeze earned, welcome back
  int lastOpenDay = 0;
  int ignoredDays = 0; // consecutive days a reminder went unanswered
  int surpriseCount = 0;

  // Habit plan (implementation intention): "After [anchor], I will do one lesson."
  String anchor = '';
  bool leaguesOn = true;
  bool continueNext = false;
  Map<String, List<int>> mockScores = {}; // subject -> model paper percentages, oldest first // set by the complete screen's "keep going" button

  // Learning
  Map<int, int> xpByDay = {};
  Map<String, int> nodes = {}; // node id -> times completed
  Map<String, double> mastery = {}; // unit id -> 0..1
  Map<String, SrsItem> srs = {};
  List<String> mistakes = [];
  Set<String> chests = {};
  Set<String> papersOpened = {};
  int lessonsDone = 0;
  int perfectLessons = 0;
  int questionsAnswered = 0;
  int questionsCorrect = 0;
  int bestCombo = 0;
  int minutesStudied = 0;
  int askCount = 0;

  // Per-unit answer record for honest predictions: [answered, correct, boardAnswered, boardCorrect]
  Map<String, List<int>> unitStats = {};
  // Units whose notes were read in full (guide opened) and lessons started anyway
  Set<String> notesRead = {};
  /// Timetable tasks finished, keyed 'yyyy-mm-dd|title'. Only the last two weeks are kept.
  Set<String> planDone = {};

  // Board study planner
  String examDate = ''; // yyyy-mm-dd of the first paper; empty = use examMonth
  double hoursPerDay = 2;
  bool remindersOn = true;
  int reminderMinute = 18 * 60; // minutes after midnight
  Set<int> restDays = {}; // DateTime.weekday values with no study

  // Oscar memory: recent chat turns and facts the student shared
  List<Map<String, String>> oscarTurns = [];
  List<String> oscarMemory = [];
  int oscarSession = 0;

  // Daily counters (reset when the day changes)
  int counterDay = 0;
  int dayLessons = 0;
  int dayCorrect = 0;
  int dayCombo = 0;
  int dayPerfect = 0;
  int dayMinutes = 0;
  Set<String> questsClaimed = {};

  // League
  int leagueWeek = 0;
  int leagueTier = 0;
  int weekXp = 0;
  String? lastLeagueResult;

  File? _file;
  Timer? _saveTimer;

  Future<void> init() async {
    try {
      final dir = await getApplicationSupportDirectory();
      await dir.create(recursive: true);
      _file = File('${dir.path}/progress.json');
      if (await _file!.exists()) _load(jsonDecode(await _file!.readAsString()));
    } catch (e) {
      debugPrint('progress load failed: $e');
    }
    _rollDay();
    _rollWeek();
    _regenHearts();
  }

  void _load(Map<String, dynamic> j) {
    name = j['name'] ?? '';
    onboarded = j['onboarded'] ?? false;
    subjects = List<String>.from(j['subjects'] ?? []);
    dailyGoal = j['dailyGoal'] ?? 30;
    examMonth = j['examMonth'] ?? '2027-02';
    themeChosen = j['themeChosen'] ?? false;
    themeMode = themeChosen ? (j['themeMode'] ?? 'light') : 'light';
    sound = j['sound'] ?? true;
    haptics = j['haptics'] ?? true;
    autoUpdate = j['autoUpdate'] ?? true;
    focus = j['focus'] ?? 'physics';
    reason = j['reason'] ?? '';
    placement = j['placement'] ?? 0;
    xp = j['xp'] ?? 0;
    gems = j['gems'] ?? 500;
    hearts = j['hearts'] ?? maxHearts;
    heartsAt = j['heartsAt'] ?? 0;
    unlimitedHearts = j['unlimitedHearts'] ?? false;
    freezes = j['freezes'] ?? 1;
    doubleXpUntil = j['doubleXpUntil'] ?? 0;
    streak = j['streak'] ?? 0;
    longestStreak = j['longestStreak'] ?? 0;
    lastDay = j['lastDay'] ?? 0;
    activeDays = Set<int>.from(j['activeDays'] ?? []);
    frozenDays = Set<int>.from(j['frozenDays'] ?? []);
    pauseDays = Set<int>.from(j['pauseDays'] ?? []);
    freezeEarnedAt = j['freezeEarnedAt'] ?? 0;
    streakNotice = j['streakNotice'];
    lastOpenDay = j['lastOpenDay'] ?? 0;
    ignoredDays = j['ignoredDays'] ?? 0;
    surpriseCount = j['surpriseCount'] ?? 0;
    anchor = j['anchor'] ?? '';
    leaguesOn = j['leaguesOn'] ?? true;
    mockScores = {for (final e in Map<String, dynamic>.from(j['mockScores'] ?? {}).entries) e.key: List<int>.from(e.value)};
    xpByDay = {for (final e in Map<String, dynamic>.from(j['xpByDay'] ?? {}).entries) int.parse(e.key): e.value as int};
    nodes = Map<String, int>.from(j['nodes'] ?? {});
    mastery = {for (final e in Map<String, dynamic>.from(j['mastery'] ?? {}).entries) e.key: (e.value as num).toDouble()};
    srs = {for (final e in Map<String, dynamic>.from(j['srs'] ?? {}).entries) e.key: SrsItem.fromJson(e.value)};
    mistakes = List<String>.from(j['mistakes'] ?? []);
    chests = Set<String>.from(j['chests'] ?? []);
    papersOpened = Set<String>.from(j['papersOpened'] ?? []);
    lessonsDone = j['lessonsDone'] ?? 0;
    perfectLessons = j['perfectLessons'] ?? 0;
    questionsAnswered = j['questionsAnswered'] ?? 0;
    questionsCorrect = j['questionsCorrect'] ?? 0;
    bestCombo = j['bestCombo'] ?? 0;
    minutesStudied = j['minutesStudied'] ?? 0;
    askCount = j['askCount'] ?? 0;
    counterDay = j['counterDay'] ?? 0;
    dayLessons = j['dayLessons'] ?? 0;
    dayCorrect = j['dayCorrect'] ?? 0;
    dayCombo = j['dayCombo'] ?? 0;
    dayPerfect = j['dayPerfect'] ?? 0;
    dayMinutes = j['dayMinutes'] ?? 0;
    questsClaimed = Set<String>.from(j['questsClaimed'] ?? []);
    leagueWeek = j['leagueWeek'] ?? 0;
    leagueTier = j['leagueTier'] ?? 0;
    weekXp = j['weekXp'] ?? 0;
    lastLeagueResult = j['lastLeagueResult'];
    unitStats = {for (final e in Map<String, dynamic>.from(j['unitStats'] ?? {}).entries) e.key: List<int>.from(e.value)};
    notesRead = Set<String>.from(j['notesRead'] ?? []);
    planDone = Set<String>.from(j['planDone'] ?? []);
    examDate = j['examDate'] ?? '';
    hoursPerDay = ((j['hoursPerDay'] ?? 2) as num).toDouble();
    remindersOn = j['remindersOn'] ?? true;
    reminderMinute = j['reminderMinute'] ?? 18 * 60;
    restDays = Set<int>.from(j['restDays'] ?? []);
    oscarTurns = [for (final t in (j['oscarTurns'] ?? []) as List) Map<String, String>.from(t)];
    oscarMemory = List<String>.from(j['oscarMemory'] ?? []);
    oscarSession = j['oscarSession'] ?? 0;
  }

  Map<String, dynamic> toJson() => {
        'v': 1,
        'name': name,
        'onboarded': onboarded,
        'subjects': subjects,
        'dailyGoal': dailyGoal,
        'examMonth': examMonth,
        'themeMode': themeMode,
        'themeChosen': themeChosen,
        'sound': sound,
        'haptics': haptics,
        'autoUpdate': autoUpdate,
        'focus': focus,
        'reason': reason,
        'placement': placement,
        'xp': xp,
        'gems': gems,
        'hearts': hearts,
        'heartsAt': heartsAt,
        'unlimitedHearts': unlimitedHearts,
        'freezes': freezes,
        'doubleXpUntil': doubleXpUntil,
        'streak': streak,
        'longestStreak': longestStreak,
        'lastDay': lastDay,
        'activeDays': activeDays.toList(),
        'frozenDays': frozenDays.toList(),
        'pauseDays': pauseDays.toList(),
        'freezeEarnedAt': freezeEarnedAt,
        'streakNotice': streakNotice,
        'lastOpenDay': lastOpenDay,
        'ignoredDays': ignoredDays,
        'surpriseCount': surpriseCount,
        'anchor': anchor,
        'leaguesOn': leaguesOn,
        'mockScores': mockScores,
        'xpByDay': {for (final e in xpByDay.entries) '${e.key}': e.value},
        'nodes': nodes,
        'mastery': mastery,
        'srs': {for (final e in srs.entries) e.key: e.value.toJson()},
        'mistakes': mistakes,
        'chests': chests.toList(),
        'papersOpened': papersOpened.toList(),
        'lessonsDone': lessonsDone,
        'perfectLessons': perfectLessons,
        'questionsAnswered': questionsAnswered,
        'questionsCorrect': questionsCorrect,
        'bestCombo': bestCombo,
        'minutesStudied': minutesStudied,
        'askCount': askCount,
        'counterDay': counterDay,
        'dayLessons': dayLessons,
        'dayCorrect': dayCorrect,
        'dayCombo': dayCombo,
        'dayPerfect': dayPerfect,
        'dayMinutes': dayMinutes,
        'questsClaimed': questsClaimed.toList(),
        'leagueWeek': leagueWeek,
        'leagueTier': leagueTier,
        'weekXp': weekXp,
        'lastLeagueResult': lastLeagueResult,
        'unitStats': unitStats,
        'notesRead': notesRead.toList(),
        'planDone': planDone.where((k) => DateTime.tryParse(k.split('|').first)?.isAfter(DateTime.now().subtract(const Duration(days: 14))) ?? false).toList(),
        'examDate': examDate,
        'hoursPerDay': hoursPerDay,
        'remindersOn': remindersOn,
        'reminderMinute': reminderMinute,
        'restDays': restDays.toList(),
        'oscarTurns': oscarTurns,
        'oscarMemory': oscarMemory,
        'oscarSession': oscarSession,
      };

  void save({bool now = false}) {
    notifyListeners();
    _saveTimer?.cancel();
    _saveTimer = Timer(Duration(milliseconds: now ? 0 : 400), () async {
      final f = _file;
      if (f == null) return;
      try {
        final tmp = File('${f.path}.tmp');
        await tmp.writeAsString(jsonEncode(toJson()));
        await tmp.rename(f.path);
      } catch (e) {
        debugPrint('progress save failed: $e');
      }
    });
  }

  Future<void> reset() async {
    final keepTheme = themeMode;
    _load({'themeMode': keepTheme, 'themeChosen': themeChosen});
    save(now: true);
  }

  // ---------------- Day / streak ----------------
  void _rollDay() {
    final today = dayNumber();
    if (counterDay != today) {
      counterDay = today;
      dayLessons = dayCorrect = dayCombo = dayPerfect = dayMinutes = 0;
      questsClaimed = {};
    }
    // Fresh start after a few days away: say so kindly instead of shaming.
    if (lastOpenDay > 0 && today - lastOpenDay >= 3 && onboarded) {
      streakNotice = 'back:${today - lastOpenDay}';
    }
    if (lastOpenDay != today) {
      // A reminder day with no study counts as "ignored"; after 3 we back off to weekly.
      if (lastOpenDay > 0 && lastDay < today - 1 && remindersOn) {
        ignoredDays = min(30, ignoredDays + ((today - max(lastOpenDay, lastDay) - 1).clamp(0, 30) as int));
      }
      lastOpenDay = today;
    }
    // Streak breaks if a full day was missed, unless a planned pause or a freeze covers it.
    if (streak > 0 && lastDay > 0 && today - lastDay > 1) {
      var used = 0;
      var ok = true;
      for (var d = lastDay + 1; d < today; d++) {
        if (pauseDays.contains(d)) {
          frozenDays.add(d);
        } else if (freezes > 0) {
          frozenDays.add(d);
          freezes--;
          used++;
        } else {
          ok = false;
          break;
        }
      }
      if (ok) {
        lastDay = today - 1;
        if (used > 0) streakNotice = 'freeze:$used';
      } else {
        streakNotice = 'lost:$streak';
        streak = 0;
        freezeEarnedAt = 0;
      }
    }
  }

  /// Pauses so far this calendar month (max 2): planned rest that keeps the streak.
  int get pausesThisMonth {
    final now = DateTime.now();
    return pauseDays.where((d) {
      final x = dayDate(d);
      return x.year == now.year && x.month == now.month;
    }).length;
  }

  bool get pausedTomorrow => pauseDays.contains(dayNumber() + 1);

  bool togglePauseTomorrow() {
    final d = dayNumber() + 1;
    if (pauseDays.remove(d)) {
      save();
      return true;
    }
    if (pausesThisMonth >= 2) return false;
    pauseDays.add(d);
    save();
    return true;
  }

  String? takeNotice() {
    final n = streakNotice;
    if (n != null) {
      streakNotice = null;
      save();
    }
    return n;
  }

  /// The tiny daily minimum: one lesson or one review session keeps the streak.
  bool get streakSafe => doneToday;

  /// Bonus XP tapers once the student is far past the goal, so cramming isn't rewarded.
  bool get pastHealthyLimit => todayXp >= dailyGoal * 3;

  /// Suggest a break after about 50 minutes today.
  bool get needsBreak => dayMinutes >= 50;

  bool get doneToday => lastDay == dayNumber();
  int get todayXp => xpByDay[dayNumber()] ?? 0;
  bool get goalMet => todayXp >= dailyGoal;
  int get goalDays => xpByDay.values.where((v) => v >= dailyGoal).length;
  int get boardCorrect => unitStats.values.fold(0, (a, s) => a + (s.length > 3 ? s[3] : 0));
  int get unitsMastered => mastery.values.where((m) => m >= .8).length;
  bool get streakAtRisk => streak > 0 && !doneToday;

  /// Returns true if this completion started/extended the streak today.
  bool _touchStreak() {
    final today = dayNumber();
    if (lastDay == today) return false;
    // _rollDay has already reset the streak or bridged gaps with freezes.
    streak = lastDay == today - 1 ? streak + 1 : 1;
    lastDay = today;
    activeDays.add(today);
    ignoredDays = 0;
    longestStreak = max(longestStreak, streak);
    // Earn a freeze for every 7 days in a row (hold at most 2).
    if (streak - freezeEarnedAt >= 7) {
      freezeEarnedAt = streak;
      if (freezes < 2) {
        freezes++;
        streakNotice = 'earned';
      }
    }
    return true;
  }

  // ---------------- Hearts ----------------
  void _regenHearts() {
    if (hearts >= maxHearts || heartsAt == 0) return;
    final nowMin = DateTime.now().millisecondsSinceEpoch ~/ 60000;
    final gained = (nowMin - heartsAt) ~/ heartRegenMinutes;
    if (gained > 0) {
      hearts = min(maxHearts, hearts + gained);
      heartsAt = hearts >= maxHearts ? 0 : heartsAt + gained * heartRegenMinutes;
    }
  }

  Duration? get nextHeartIn {
    _regenHearts();
    if (hearts >= maxHearts || heartsAt == 0) return null;
    final nowMin = DateTime.now().millisecondsSinceEpoch ~/ 60000;
    return Duration(minutes: heartRegenMinutes - (nowMin - heartsAt));
  }

  bool get hasHearts => unlimitedHearts || hearts > 0;

  void loseHeart() {
    if (unlimitedHearts) return;
    _regenHearts();
    if (hearts > 0) {
      hearts--;
      if (heartsAt == 0) heartsAt = DateTime.now().millisecondsSinceEpoch ~/ 60000;
    }
    save();
  }

  void gainHeart([int n = 1]) {
    hearts = min(maxHearts, hearts + n);
    if (hearts >= maxHearts) heartsAt = 0;
    save();
  }

  bool buy(String item) {
    final cost = shopPrice(item);
    if (gems < cost) return false;
    switch (item) {
      case 'refill':
        if (hearts >= maxHearts) return false;
        hearts = maxHearts;
        heartsAt = 0;
      case 'freeze':
        if (freezes >= 2) return false;
        freezes++;
      case 'double':
        doubleXpUntil = DateTime.now().millisecondsSinceEpoch ~/ 1000 + 15 * 60;
      default:
        return false;
    }
    gems -= cost;
    save();
    return true;
  }

  static int shopPrice(String item) => switch (item) { 'refill' => 350, 'freeze' => 200, 'double' => 100, _ => 9999 };
  bool get doubleXp => doubleXpUntil > DateTime.now().millisecondsSinceEpoch ~/ 1000;

  // ---------------- Learning events ----------------
  int get accuracy => questionsAnswered == 0 ? 0 : (questionsCorrect * 100 ~/ questionsAnswered);

  void recordAnswer(String qid, String unit, bool correct, {bool board = false}) {
    _rollDay();
    final st = unitStats.putIfAbsent(unit, () => [0, 0, 0, 0]);
    st[0]++;
    if (correct) st[1]++;
    if (board) {
      st[2]++;
      if (correct) st[3]++;
    }
    questionsAnswered++;
    if (correct) {
      questionsCorrect++;
      dayCorrect++;
    }
    final s = srs.putIfAbsent(qid, () => SrsItem());
    s.seen++;
    final today = dayNumber();
    if (correct) {
      s.box = min(srsGaps.length - 1, s.box + 1);
      mistakes.remove(qid);
    } else {
      s.box = 0;
      s.wrong++;
      mistakes.remove(qid);
      mistakes.insert(0, qid);
      if (mistakes.length > 300) mistakes = mistakes.sublist(0, 300);
    }
    s.due = today + srsGaps[s.box];
    final m = mastery[unit] ?? .35;
    mastery[unit] = (m * .82 + (correct ? 1 : 0) * .18).clamp(0, 1);
  }

  void recordCombo(int combo) {
    bestCombo = max(bestCombo, combo);
    dayCombo = max(dayCombo, combo);
  }

  /// Applies a finished session. Returns the XP actually awarded and whether the streak grew.
  ({int xp, bool streakUp, int gems, int surprise}) finishSession({required String nodeId, required int baseXp, required bool perfect, required int seconds, bool countsAsLesson = true}) {
    _rollDay();
    _rollWeek();
    var gain = baseXp + (perfect ? 5 : 0);
    if (doubleXp) gain *= 2;
    if (pastHealthyLimit) gain = max(1, gain ~/ 2);
    xp += gain;
    weekXp += gain;
    final today = dayNumber();
    final wasMet = goalMet;
    xpByDay[today] = (xpByDay[today] ?? 0) + gain;
    if (nodeId.isNotEmpty) nodes[nodeId] = (nodes[nodeId] ?? 0) + 1;
    if (countsAsLesson) {
      lessonsDone++;
      dayLessons++;
    }
    if (perfect) {
      perfectLessons++;
      dayPerfect++;
    }
    final mins = max(1, (seconds / 60).round());
    minutesStudied += mins;
    dayMinutes += mins;
    var gemGain = 0;
    if (!wasMet && goalMet) gemGain += 10;
    gems += gemGain;
    // Unannounced small rewards now and then (variable, never needed to progress).
    var surprise = 0;
    final r = Random(today * 977 + lessonsDone * 31 + xp);
    if (countsAsLesson && lessonsDone > 2 && r.nextDouble() < .12) {
      surprise = 5 + r.nextInt(4) * 5;
      gems += surprise;
      surpriseCount++;
    }
    final up = _touchStreak();
    save();
    return (xp: gain, streakUp: up, gems: gemGain, surprise: surprise);
  }

  void recordMock(String subject, int pct) {
    final l = mockScores.putIfAbsent(subject, () => []);
    l.add(pct);
    if (l.length > 20) l.removeAt(0);
    save();
  }

  int nodeCount(String id) => nodes[id] ?? 0;
  bool nodeDone(String id) => (nodes[id] ?? 0) > 0;

  List<String> dueIds() {
    final today = dayNumber();
    return [for (final e in srs.entries) if (e.value.due <= today && e.value.seen > 0) e.key];
  }

  double unitMastery(String unit) => mastery[unit] ?? 0;

  /// The first board paper. CISCE usually starts ICSE in the third week of February.
  DateTime get examStart {
    final d = DateTime.tryParse(examDate);
    if (d != null) return d;
    final m = RegExp(r'^(\d{4})-(\d{2})').firstMatch(examMonth);
    return m == null ? DateTime(2027, 2, 15) : DateTime(int.parse(m[1]!), int.parse(m[2]!), 15);
  }

  int get daysToExam {
    final now = DateTime.now();
    return max(0, examStart.difference(DateTime(now.year, now.month, now.day)).inDays);
  }

  // ---------------- Oscar memory ----------------
  static final _selfFact = RegExp(r"\b(i am|i'm|im|i find|i struggle|i can't|i cannot|i don't understand|i always|i never|i want|i need|i like|i love|i hate|i prefer|i get confused|my (teacher|school|target|goal|weak|favourite|favorite|exam|marks|score|problem))\b", caseSensitive: false);

  /// Keeps what the student says about themselves so Oscar can personalise later answers.
  void rememberChat(String q, String a) {
    oscarTurns.add({'q': q, 'a': a.length > 4000 ? a.substring(0, 4000) : a, 's': '$oscarSession'});
    if (oscarTurns.length > 80) oscarTurns = oscarTurns.sublist(oscarTurns.length - 80);
    for (final sentence in q.split(RegExp(r'(?<=[.!?])\s+|\n'))) {
      final x = sentence.trim();
      if (x.length < 8 || x.length > 220 || !_selfFact.hasMatch(x)) continue;
      oscarMemory.removeWhere((m) => m.toLowerCase() == x.toLowerCase());
      oscarMemory.add(x);
    }
    if (oscarMemory.length > 40) oscarMemory = oscarMemory.sublist(oscarMemory.length - 40);
    save();
  }

  List<Map<String, String>> get currentChat => [for (final t in oscarTurns) if (t['s'] == '$oscarSession') t];

  void newChat() {
    oscarSession++;
    save();
  }

  int openChest(String id) {
    if (chests.contains(id)) return 0;
    chests.add(id);
    final r = Random(id.hashCode ^ xp);
    final g = 10 + r.nextInt(4) * 5;
    gems += g;
    save();
    return g;
  }

  // ---------------- League ----------------
  static int weekNumber([DateTime? t]) {
    final d = dayNumber(t);
    return (d + 3) ~/ 7; // weeks start on Monday
  }

  void _rollWeek() {
    final w = weekNumber();
    if (leagueWeek == 0) {
      leagueWeek = w;
      return;
    }
    if (w != leagueWeek) {
      final board = leaderboard(forWeek: leagueWeek, myXp: weekXp);
      final rank = board.indexWhere((r) => r.me) + 1;
      if (rank > 0 && rank <= 7 && weekXp > 0 && leagueTier < leagueTiers.length - 1) {
        leagueTier++;
        lastLeagueResult = 'promoted:${leagueTiers[leagueTier].name}:$rank';
        gems += 50;
      } else if (rank >= 26 && leagueTier > 0) {
        leagueTier--;
        lastLeagueResult = 'demoted:${leagueTiers[leagueTier].name}:$rank';
      } else {
        lastLeagueResult = 'stayed:${leagueTiers[leagueTier].name}:$rank';
      }
      leagueWeek = w;
      weekXp = 0;
    }
  }

  static const _names = [
    'Aarav', 'Ishita', 'Kabir', 'Ananya', 'Vihaan', 'Diya', 'Reyansh', 'Saanvi', 'Arjun', 'Myra', 'Advait', 'Kiara', 'Rohan', 'Aadhya',
    'Dhruv', 'Anika', 'Vivaan', 'Navya', 'Krish', 'Riya', 'Ayaan', 'Tara', 'Shaurya', 'Meera', 'Atharv', 'Zoya', 'Ishaan', 'Sara', 'Yash',
    'Pari', 'Neel', 'Avni', 'Kian', 'Mira', 'Om', 'Jiya', 'Laksh', 'Siya', 'Arnav', 'Prisha',
  ];

  /// A 30-learner weekly board. Rivals are simulated, seeded by week and tier,
  /// and their XP grows through the week so the race feels alive offline.
  List<Rival> leaderboard({int? forWeek, int? myXp}) {
    final w = forWeek ?? leagueWeek;
    final r = Random(w * 31 + leagueTier * 7);
    final now = DateTime.now();
    final weekStart = dayDate(w * 7 - 3);
    final elapsed = forWeek != null && forWeek != weekNumber() ? 1.0 : (now.toUtc().difference(weekStart).inMinutes / (7 * 24 * 60)).clamp(.02, 1.0);
    final names = [..._names]..shuffle(r);
    final list = <Rival>[];
    for (var i = 0; i < 29; i++) {
      final pace = (40 + leagueTier * 25) * (0.15 + r.nextDouble() * 1.7) * 7;
      final jitter = 0.85 + Random(w * 97 + i * 13 + dayNumber()).nextDouble() * 0.3;
      list.add(Rival(names[i % names.length], (pace * elapsed * jitter).round(), false, i % 8));
    }
    list.add(Rival(name.isEmpty ? 'You' : name, myXp ?? weekXp, true, -1));
    list.sort((a, b) => b.xp.compareTo(a.xp));
    return list;
  }

  int get leagueRank => leaderboard().indexWhere((r) => r.me) + 1;
  LeagueTier get tier => leagueTiers[leagueTier];
  int get daysLeftInWeek => 7 - ((dayNumber() + 3) % 7);

  // ---------------- Quests ----------------
  List<Quest> get dailyQuests {
    _rollDay();
    final r = Random(dayNumber());
    final xpGoal = [dailyGoal, dailyGoal + 10, dailyGoal * 2][r.nextInt(3)];
    final pool = <Quest>[
      Quest('xp', 'Earn $xpGoal XP', 'xp', xpGoal, todayXp, 10),
      Quest('lessons', 'Complete ${2 + r.nextInt(2)} lessons', 'nav-learn', 2 + Random(dayNumber() + 1).nextInt(2), dayLessons, 10),
      Quest('combo', 'Get ${5 + r.nextInt(2) * 5} in a row', 'streak', 5 + Random(dayNumber() + 2).nextInt(2) * 5, dayCombo, 15),
      Quest('correct', 'Answer ${15 + r.nextInt(3) * 5} questions right', 'check', 15 + Random(dayNumber() + 3).nextInt(3) * 5, dayCorrect, 10),
      Quest('perfect', 'Finish a lesson with no mistakes', 'star', 1, dayPerfect, 15),
      Quest('minutes', 'Study for 10 minutes', 'target', 10, dayMinutes, 10),
    ];
    final first = pool.first;
    final rest = pool.sublist(1)..shuffle(r);
    return [first, rest[0], rest[1]];
  }

  int claimQuest(Quest q) {
    final key = '${dayNumber()}:${q.id}';
    if (!q.done || questsClaimed.contains(key)) return 0;
    questsClaimed.add(key);
    gems += q.reward;
    save();
    return q.reward;
  }

  bool questClaimed(Quest q) => questsClaimed.contains('${dayNumber()}:${q.id}');

}
