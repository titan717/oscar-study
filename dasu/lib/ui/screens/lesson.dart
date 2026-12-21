import 'dart:async';
import 'dart:math';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart' hide Step;

import '../../data/content.dart';
import '../../data/progress.dart';
import '../../engine/engine.dart';
import '../../services/services.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';
import 'ask.dart';
import 'complete.dart';

class LessonScreen extends StatefulWidget {
  final Session session;
  const LessonScreen({super.key, required this.session});

  static Future<void> open(BuildContext context, Session s) async {
    if (s.steps.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Nothing to practise here yet. Try another unit.')));
      return;
    }
    final p = Progress.instance;
    if (s.usesHearts && !p.hasHearts) {
      await showOutOfHearts(context);
      if (!p.hasHearts) return;
    }
    if (!context.mounted) return;
    await Navigator.of(context).push(PageRouteBuilder(
      pageBuilder: (_, a, b) => LessonScreen(session: s),
      transitionsBuilder: (_, a, b, child) => SlideTransition(position: Tween(begin: const Offset(0, 1), end: Offset.zero).animate(CurvedAnimation(parent: a, curve: Curves.easeOutCubic)), child: child),
      transitionDuration: const Duration(milliseconds: 380),
    ));
  }

  @override
  State<LessonScreen> createState() => _LessonScreenState();
}

enum _Phase { answering, correct, wrong }

class _LessonScreenState extends State<LessonScreen> {
  final p = Progress.instance;
  late final List<Step> queue = [...widget.session.steps];
  late final int total = widget.session.steps.length;
  final started = DateTime.now();
  final _focus = FocusNode();
  int index = 0;
  int doneCount = 0;
  int correct = 0;
  int answered = 0;
  int combo = 0;
  int shake = 0;
  bool hadMistake = false;
  _Phase phase = _Phase.answering;
  final Set<String> missed = {};
  Timer? _timer;
  int? secondsLeft;

  // Answer state per question type
  String? choice;
  final List<String> picked = [];
  List<String> bank = [];
  final numCtl = TextEditingController();
  final numFocus = FocusNode();
  // match
  // Pairs are tracked by index so two answers with the same text never get stuck.
  List<int> left = [], right = [];
  int? selLeft, selRight;
  final Set<int> matchedRight = {};
  final Set<int> matched = {};
  String? flashWrong;
  int matchMistakes = 0;
  bool skipped = false;

  Step get step => queue[index];

  @override
  void initState() {
    super.initState();
    if (widget.session.seconds != null) {
      secondsLeft = widget.session.seconds;
      _timer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (!mounted) return;
        setState(() => secondsLeft = secondsLeft! - 1);
        if (secondsLeft! <= 0) {
          _timer?.cancel();
          _finish();
        }
      });
    }
    _prepare();
  }

  @override
  void dispose() {
    _timer?.cancel();
    _focus.dispose();
    numCtl.dispose();
    numFocus.dispose();
    super.dispose();
  }

  void _prepare() {
    choice = null;
    picked.clear();
    numCtl.clear();
    matched.clear();
    matchedRight.clear();
    selLeft = selRight = flashWrong = null;
    matchMistakes = 0;
    skipped = false;
    phase = _Phase.answering;
    final q = step.question;
    if (q == null) return;
    final r = Random(q.id.hashCode + index);
    if (q.type == 'fill' || q.type == 'order') {
      bank = [...q.options]..shuffle(r);
      if (q.type == 'order' && bank.join('|') == q.options.join('|') && bank.length > 1) bank = bank.reversed.toList();
    }
    if (q.type == 'mcq') bank = [...q.options]..shuffle(r);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      q.type == 'num' ? numFocus.requestFocus() : _focus.requestFocus();
    });
    if (q.type == 'match') {
      left = List.generate(q.pairs.length, (i) => i)..shuffle(r);
      right = List.generate(q.pairs.length, (i) => i)..shuffle(r);
    }
  }

  bool get canCheck {
    final q = step.question;
    if (q == null || skipped) return true;
    return switch (q.type) {
      'mcq' || 'tf' => choice != null,
      'fill' => choice != null,
      'num' => numCtl.text.trim().isNotEmpty,
      'order' => picked.length == q.options.length,
      'match' => matched.length == q.pairs.length,
      _ => false,
    };
  }

  bool _isCorrect(Question q) => skipped ? false : switch (q.type) {
        'mcq' || 'fill' => choice == q.answer,
        'tf' => choice == q.answer,
        'num' => checkNumeric(numCtl.text, q.answer),
        'order' => picked.join('\u0001') == q.options.join('\u0001'),
        'match' => matchMistakes == 0,
        _ => false,
      };

  void _check() {
    final q = step.question;
    if (q == null) {
      _next();
      return;
    }
    if (!canCheck) return;
    final ok = _isCorrect(q);
    final firstTry = !step.review;
    if (firstTry) answered++;
    if (firstTry) {
      marksMax += paperMarks(q);
      if (ok) marksGot += paperMarks(q);
    }
    p.recordAnswer(q.id, q.unit, ok, board: q.board);
    if (ok) {
      if (firstTry) correct++;
      combo++;
      p.recordCombo(combo);
      Sfx.play(const {3, 5, 10, 15, 20}.contains(combo) ? 'combo' : 'correct');
      Sfx.haptic();
    } else {
      hadMistake = true;
      combo = 0;
      shake++;
      missed.add(q.id);
      Sfx.play('wrong');
      Sfx.haptic(true);
      if (widget.session.usesHearts) p.loseHeart();
      // Re-queue the question at the end, like a good tutor would.
      if (widget.session.kind == SessionKind.lesson || widget.session.kind == SessionKind.practice) {
        queue.add(Step.q(q, review: true));
      }
    }
    setState(() => phase = ok ? _Phase.correct : _Phase.wrong);
    _focus.requestFocus();
  }

  Future<void> _next() async {
    if (phase == _Phase.wrong && widget.session.usesHearts && !p.hasHearts) {
      final refilled = await showOutOfHearts(context, midLesson: true);
      if (!refilled) {
        if (mounted) Navigator.of(context).pop();
        return;
      }
    }
    if (index + 1 >= queue.length) return _finish();
    setState(() {
      if (phase != _Phase.wrong || step.isCard) doneCount++;
      if (step.isCard) {}
      index++;
      _prepare();
    });
  }

  int marksGot = 0, marksMax = 0;
  bool _finished = false;
  void _finish() {
    if (_finished) return;
    _finished = true;
    _timer?.cancel();
    final secs = DateTime.now().difference(started).inSeconds;
    final s = widget.session;
    final acc = answered == 0 ? 1.0 : correct / answered;
    var base = switch (s.kind) {
      SessionKind.lesson => 10,
      SessionKind.test => 20,
      SessionKind.jump => 25,
      SessionKind.drill => max(5, correct * 2),
      SessionKind.mock => 30 + (acc * 30).round(),
      _ => 10,
    };
    if (s.kind == SessionKind.test) base += (acc * 10).round();
    final perfect = !hadMistake && answered > 0;
    var passed = true;
    if (s.kind == SessionKind.jump) {
      passed = acc >= .8;
      if (passed) _markUnitDone(s.nodeId);
    }
    // Practice earns a heart back, so hearts never block learning for long.
    if (s.kind == SessionKind.practice || s.kind == SessionKind.review || s.kind == SessionKind.mistakes) p.gainHeart();
    if (s.kind == SessionKind.mock && s.subject != null && answered >= 5) p.recordMock(s.subject!, (_mockMarks() * 100 / 80).round());
    final res = p.finishSession(
      nodeId: s.kind == SessionKind.jump ? '' : s.nodeId,
      baseXp: passed ? base : 5,
      perfect: perfect,
      seconds: secs,
      countsAsLesson: s.kind != SessionKind.drill,
    );
    Navigator.of(context).pushReplacement(MaterialPageRoute(
      builder: (_) => CompleteScreen(
        xp: res.xp,
        accuracy: acc,
        seconds: secs,
        streakUp: res.streakUp,
        gems: res.gems,
        surprise: res.surprise,
        canContinue: passed && s.kind == SessionKind.lesson,
        perfect: perfect,
        combo: p.dayCombo,
        title: s.kind == SessionKind.jump ? (passed ? 'You jumped ahead!' : 'Not quite yet') : (s.kind == SessionKind.mock ? 'Model paper: ${_mockMarks()}/80' : null),
        failed: !passed,
      ),
    ));
  }

  /// Marks out of 80. Questions left when time runs out score zero, as in the exam.
  int _mockMarks() {
    var total = 0;
    for (final st in queue) {
      if (st.question != null && !st.review) total += paperMarks(st.question!);
    }
    return total == 0 ? 0 : (marksGot * 80 / total).round();
  }

  void _markUnitDone(String unitId) async {
    final u = await ContentRepo.instance.unit(unitId);
    if (u == null) return;
    for (final l in u.lessons) {
      p.nodes['${l.id}#L'] = max(1, p.nodes['${l.id}#L'] ?? 0);
    }
    p.nodes['$unitId#P'] = max(1, p.nodes['$unitId#P'] ?? 0);
    p.nodes['$unitId#T'] = max(1, p.nodes['$unitId#T'] ?? 0);
    p.chests.add('$unitId#C');
    p.mastery[unitId] = max(p.mastery[unitId] ?? 0, .8);
    p.save();
  }

  Future<void> _quit() async {
    final pal = Dasu.of(context);
    final leave = await showModalBottomSheet<bool>(
      context: context,
      backgroundColor: pal.card,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (c) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 24, 24, 16),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            const Mascot(pose: 'sad', size: 110),
            const SizedBox(height: 12),
            Text('Wait, don\'t go!', style: DasuText.h2(pal.ink)),
            const SizedBox(height: 6),
            Text('You\'ll lose your progress in this lesson.', style: DasuText.body2(pal.soft), textAlign: TextAlign.center),
            const SizedBox(height: 20),
            ChunkyButton(label: 'Keep learning', color: DasuColors.brand, onTap: () => Navigator.pop(c, false)),
            const SizedBox(height: 8),
            TextButton(onPressed: () => Navigator.pop(c, true), child: Text('END SESSION', style: DasuText.button(DasuColors.red))),
          ]),
        ),
      ),
    );
    if (leave == true && mounted) Navigator.of(context).pop();
  }

  KeyEventResult _onKey(FocusNode n, KeyEvent e) {
    if (e is! KeyDownEvent) return KeyEventResult.ignored;
    final k = e.logicalKey;
    if (step.question?.type == 'num' && phase == _Phase.answering && k != LogicalKeyboardKey.escape) return KeyEventResult.ignored;
    if (k == LogicalKeyboardKey.enter || k == LogicalKeyboardKey.numpadEnter) {
      if (phase != _Phase.answering || step.isCard) {
        _next();
      } else if (canCheck) {
        _check();
      }
      return KeyEventResult.handled;
    }
    if (k == LogicalKeyboardKey.escape) {
      _quit();
      return KeyEventResult.handled;
    }
    final q = step.question;
    if (q != null && phase == _Phase.answering) {
      final digit = int.tryParse(k.keyLabel);
      if (digit != null && digit >= 1) {
        final opts = q.type == 'tf' ? ['T', 'F'] : (q.type == 'mcq' ? bank : (q.type == 'fill' ? bank : <String>[]));
        if (digit <= opts.length) {
          setState(() => choice = opts[digit - 1]);
          Sfx.play('tap');
          return KeyEventResult.handled;
        }
      }
    }
    return KeyEventResult.ignored;
  }

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    // Seeded by one step so the bar reads as progress from the first question.
    final progress = total == 0 ? 0.0 : ((doneCount + 1) / (total + 1)).clamp(0.0, 1.0);
    return Focus(
      focusNode: _focus,
      autofocus: true,
      onKeyEvent: _onKey,
      child: Scaffold(
        backgroundColor: pal.bg,
        body: SafeArea(
          child: Column(children: [
            Constrained(
              max: 1000,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(8, 10, 16, 6),
                child: Row(children: [
                  IconButton(onPressed: _quit, icon: Glyph('ui-close', color: pal.mute, size: 30), tooltip: 'Quit'),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Stack(clipBehavior: Clip.none, children: [
                      DasuProgressBar(value: progress, color: combo >= 5 ? DasuColors.streak : DasuColors.green),
                      if (combo >= 3)
                        Positioned(
                          left: 0,
                          top: -18,
                          child: PopIn(key: ValueKey(combo), child: Text('$combo IN A ROW', style: DasuText.small(DasuColors.streak).copyWith(fontWeight: FontWeight.w900))),
                        ),
                    ]),
                  ),
                  const SizedBox(width: 14),
                  if (secondsLeft != null)
                    Row(children: [const DIcon('target', size: 24), const SizedBox(width: 4), Text('${secondsLeft! ~/ 60}:${(secondsLeft! % 60).toString().padLeft(2, '0')}', style: DasuText.stat(Dasu.of(context).accent))])
                  else if (widget.session.usesHearts)
                    AnimatedBuilder(
                      animation: p,
                      builder: (_, __) => Row(children: [
                        DIcon(p.unlimitedHearts ? 'heart-infinite' : 'heart', size: 26),
                        const SizedBox(width: 4),
                        Text(p.unlimitedHearts ? '' : '${p.hearts}', style: DasuText.stat(DasuColors.red)),
                      ]),
                    )
                  else
                    const DIcon('xp', size: 24),
                ]),
              ),
            ),
            Expanded(
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 260),
                // Top-aligned so short questions sit under the progress bar like concept cards.
                layoutBuilder: (cur, prev) => Stack(alignment: Alignment.topCenter, children: [...prev, ?cur]),
                transitionBuilder: (c, a) => FadeTransition(opacity: a, child: SlideTransition(position: Tween(begin: const Offset(.06, 0), end: Offset.zero).animate(a), child: c)),
                child: KeyedSubtree(
                  key: ValueKey(index),
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
                    child: Constrained(max: 640, child: step.isCard ? _cardView(step.card!) : Shake(trigger: shake, child: _questionView(step.question!))),
                  ),
                ),
              ),
            ),
            _footer(),
          ]),
        ),
      ),
    );
  }

  // ---------------------------------------------------------------- Card
  Widget _cardView(TeachCard c) {
    final pal = Dasu.of(context);
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(color: DasuColors.purple.withValues(alpha: .18), borderRadius: BorderRadius.circular(8)),
          child: Text(widget.session.kind == SessionKind.mock ? 'MODEL PAPER' : 'NEW CONCEPT', style: DasuText.small(pal.dark ? DasuColors.purple : DasuColors.purpleDark).copyWith(fontWeight: FontWeight.w900, letterSpacing: 1)),
        ),
      ]),
      const SizedBox(height: 10),
      Text(c.title, style: DasuText.h2(pal.ink)),
      const SizedBox(height: 14),
      if (c.diagram != null) ...[Diagram(c.diagram!), const SizedBox(height: 16)],
      RichBody(c.body),
      const SizedBox(height: 10),
      Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
        Mascot(pose: widget.session.kind == SessionKind.mock ? 'determined' : 'read', size: 74),
        const SizedBox(width: 6),
        Expanded(child: Bubble(widget.session.kind == SessionKind.mock ? 'Read each question fully before answering. Calm and steady.' : _cheer(c.title, c.diagram != null))),
      ]),
    ]);
  }

  String _cheer(String seed, bool diagram) {
    if (diagram && seed.hashCode.abs() % 3 == 0) return 'Look at the diagram first. Pictures stick better.';
    const lines = ['Read it once, then try the questions. You\'ve got this.', 'Try to explain it in your own words.', 'This one comes up in board papers a lot.', 'Say the formula out loud. It helps.', 'Small steps. One idea at a time.'];
    return lines[seed.hashCode.abs() % lines.length];
  }

  /// A stem that trails off ("The SI unit of moment is") gets a blank so it reads as a question.
  String _stem(Question q) => q.type == 'mcq' && !RegExp(r'[?.:!)\]_]\s*$').hasMatch(q.q) ? '${q.q} ___' : q.q;

  /// Number badges hint at keyboard shortcuts, so they only show on desktop.
  bool get _keys => const {TargetPlatform.linux, TargetPlatform.macOS, TargetPlatform.windows}.contains(Theme.of(context).platform);

  // ---------------------------------------------------------------- Questions
  String _prompt(Question q) => switch (q.type) {
        'mcq' => 'Select the correct answer',
        'tf' => 'True or false?',
        'fill' => 'Fill in the blank',
        'num' => 'Work it out',
        'match' => 'Tap the matching pairs',
        'order' => 'Put these in the right order',
        _ => '',
      };

  Widget _questionView(Question q) {
    final pal = Dasu.of(context);
    final locked = phase != _Phase.answering;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      if (step.review)
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Row(children: [const DIcon('target', size: 20), const SizedBox(width: 6), Text('PREVIOUS MISTAKE', style: DasuText.small(DasuColors.streak).copyWith(fontWeight: FontWeight.w900, letterSpacing: .8))]),
        ),
      if (q.board && !step.review) _BoardRibbon(note: ContentRepo.instance.loadedUnit(q.unit)?.boardNote),
      // The question is the headline; the instruction is a quiet label above it.
      Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(_prompt(q).toUpperCase(), style: DasuText.small(pal.soft).copyWith(fontWeight: FontWeight.w900, letterSpacing: .8)),
            const SizedBox(height: 6),
            if (q.type != 'fill') Text(_stem(q), style: q.q.length > 140 ? DasuText.h3(pal.ink) : DasuText.h2(pal.ink).copyWith(fontSize: 22, height: 1.25)),
          ]),
        ),
        const SizedBox(width: 10),
        Mascot(pose: phase == _Phase.correct ? 'happy' : phase == _Phase.wrong ? 'sad' : 'think', size: 72),
      ]),
      const SizedBox(height: 20),
      switch (q.type) {
        'mcq' => _mcq(q, locked),
        'tf' => _tf(q, locked),
        'fill' => _fill(q, locked),
        'num' => _num(q, locked),
        'order' => _order(q, locked),
        'match' => _match(q, locked),
        _ => const SizedBox(),
      },
    ]);
  }

  Color? _optBorder(Question q, String o) {
    if (phase == _Phase.answering) return choice == o ? DasuColors.brand : null;
    if (o == q.answer) return DasuColors.green;
    if (o == choice) return DasuColors.red;
    return null;
  }

  Color? _optFill(Question q, String o) {
    final dark = Dasu.of(context).dark;
    if (phase == _Phase.answering) return null;
    if (o == q.answer) return dark ? const Color(0xFF203A12) : DasuColors.greenLight;
    if (o == choice) return dark ? const Color(0xFF3F1E21) : DasuColors.redLight;
    return null;
  }

  Widget _mcq(Question q, bool locked) {
    final pal = Dasu.of(context);
    return Column(children: [
      for (var i = 0; i < bank.length; i++)
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: TileCard(
            selected: choice == bank[i],
            border: _optBorder(q, bank[i]),
            fill: _optFill(q, bank[i]),
            onTap: locked ? null : () => setState(() => choice = bank[i]),
            child: Row(children: [
              Builder(builder: (_) {
                final c = _optBorder(q, bank[i]) ?? pal.line;
                final done = phase != _Phase.answering && (bank[i] == q.answer || bank[i] == choice);
                return AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  width: 30,
                  height: 30,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(shape: BoxShape.circle, color: done ? c : null, border: Border.all(color: c, width: 2)), // round: one answer
                  child: done
                      ? Glyph(bank[i] == q.answer ? 'ui-check' : 'ui-close', size: 20, color: Colors.white)
                      : (_keys ? Text('${i + 1}', style: DasuText.small(c == pal.line ? pal.soft : c)) : null),
                );
              }),
              const SizedBox(width: 14),
              Expanded(child: Text(bank[i], style: DasuText.body1(choice == bank[i] && phase == _Phase.answering ? DasuColors.brandText : bank[i] == q.answer && phase != _Phase.answering ? (pal.dark ? DasuColors.green : DasuColors.brandText) : pal.ink))),
            ]),
          ),
        ),
    ]);
  }

  Widget _tf(Question q, bool locked) {
    Widget tile(String v, String label, String icon) => Expanded(
          child: TileCard(
            selected: choice == v,
            border: _optBorder(q, v),
            fill: _optFill(q, v),
            onTap: locked ? null : () => setState(() => choice = v),
            padding: const EdgeInsets.symmetric(vertical: 22),
            child: Column(children: [DIcon(icon, size: 46), const SizedBox(height: 10), Text(label, style: DasuText.h3(Dasu.of(context).ink))]),
          ),
        );
    return Row(children: [tile('T', 'True', 'check'), const SizedBox(width: 14), tile('F', 'False', 'cross')]);
  }

  Widget _fill(Question q, bool locked) {
    final pal = Dasu.of(context);
    final parts = q.q.split('___');
    final filled = choice;
    final blankColor = phase == _Phase.answering ? DasuColors.brand : (phase == _Phase.correct ? DasuColors.green : DasuColors.red);
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Mascot(pose: phase == _Phase.correct ? 'happy' : phase == _Phase.wrong ? 'sad' : 'think', size: 76),
        const SizedBox(width: 8),
        Expanded(
          child: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: pal.line, width: 2)),
            child: Wrap(crossAxisAlignment: WrapCrossAlignment.center, runSpacing: 8, children: [
              Text(parts[0], style: DasuText.body1(pal.ink)),
              GestureDetector(
                onTap: locked ? null : () => setState(() => choice = null),
                child: Container(
                  margin: const EdgeInsets.symmetric(horizontal: 4),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  constraints: const BoxConstraints(minWidth: 70),
                  decoration: BoxDecoration(border: Border(bottom: BorderSide(color: blankColor, width: 3))),
                  child: Text(filled ?? ' ', textAlign: TextAlign.center, style: DasuText.body1(filled == null ? pal.soft : blankColor).copyWith(fontWeight: FontWeight.w900)),
                ),
              ),
              if (parts.length > 1) Text(parts.sublist(1).join('___'), style: DasuText.body1(pal.ink)),
            ]),
          ),
        ),
      ]),
      const SizedBox(height: 24),
      Center(
        child: Wrap(spacing: 10, runSpacing: 10, alignment: WrapAlignment.center, children: [
          for (final w in bank)
            Opacity(
              opacity: choice == w ? .25 : 1,
              child: TileCard(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                radius: 12,
                onTap: locked || choice == w ? null : () => setState(() => choice = w),
                child: Text(w, style: DasuText.body1(pal.ink)),
              ),
            ),
        ]),
      ),
    ]);
  }

  Widget _num(Question q, bool locked) {
    final pal = Dasu.of(context);
    final color = phase == _Phase.answering ? DasuColors.brand : (phase == _Phase.correct ? DasuColors.green : DasuColors.red);
    return Row(children: [
      Expanded(
        child: TextField(
          controller: numCtl,
          focusNode: numFocus,
          enabled: !locked,
          keyboardType: const TextInputType.numberWithOptions(decimal: true, signed: true),
          inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9.\-/,]'))],
          onChanged: (_) => setState(() {}),
          onSubmitted: (_) => phase == _Phase.answering ? _check() : _next(),
          style: DasuText.h2(pal.ink),
          textAlign: TextAlign.center,
          decoration: InputDecoration(
            hintText: 'Your answer',
            hintStyle: DasuText.h3(pal.mute),
            filled: true,
            fillColor: pal.raised,
            contentPadding: const EdgeInsets.symmetric(vertical: 18, horizontal: 16),
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: pal.line, width: 2)),
            disabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: color, width: 2)),
            focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: color, width: 2)),
          ),
        ),
      ),
      if ((q.unitLabel ?? '').isNotEmpty) ...[const SizedBox(width: 12), Text(q.unitLabel!, style: DasuText.h3(pal.soft))],
    ]);
  }

  Widget _order(Question q, bool locked) {
    final pal = Dasu.of(context);
    final remaining = [for (final b in bank) if (!picked.contains(b)) b];
    return Column(children: [
      Container(
        width: double.infinity,
        constraints: const BoxConstraints(minHeight: 70),
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: pal.line, width: 2), color: pal.raised),
        child: Column(children: [
          for (var i = 0; i < picked.length; i++)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: TileCard(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                radius: 12,
                border: phase == _Phase.answering ? null : (picked[i] == q.options[i] ? DasuColors.green : DasuColors.red),
                onTap: locked ? null : () => setState(() => picked.removeAt(i)),
                child: Row(children: [
                  Text('${i + 1}.', style: DasuText.body1(pal.soft)),
                  const SizedBox(width: 10),
                  Expanded(child: Text(picked[i], style: DasuText.body1(pal.ink))),
                ]),
              ),
            ),
          if (picked.isEmpty) Padding(padding: const EdgeInsets.all(14), child: Text('Tap the tiles below in order', style: DasuText.body2(pal.mute))),
        ]),
      ),
      const SizedBox(height: 18),
      for (final b in remaining)
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: TileCard(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            radius: 12,
            onTap: locked ? null : () => setState(() => picked.add(b)),
            child: Text(b, style: DasuText.body1(pal.ink)),
          ),
        ),
    ]);
  }

  void _tryMatch() {
    final q = step.question!;
    if (selLeft == null || selRight == null) return;
    final ok = q.pairs[selLeft!][1] == q.pairs[selRight!][1];
    if (ok) {
      matched.add(selLeft!);
      matchedRight.add(selRight!);
      Sfx.play('tap');
      selLeft = selRight = null;
      if (matched.length == q.pairs.length) Future.delayed(const Duration(milliseconds: 250), () => mounted ? _check() : null);
    } else {
      matchMistakes++;
      final a = selLeft, b = selRight;
      flashWrong = '$a|$b';
      Sfx.play('wrong');
      Sfx.haptic(true);
      Future.delayed(const Duration(milliseconds: 500), () {
        if (!mounted) return;
        setState(() {
          if (flashWrong == '$a|$b') flashWrong = null;
          selLeft = selRight = null;
        });
      });
    }
  }

  Widget _match(Question q, bool locked) {
    final pal = Dasu.of(context);
    Widget tile(int i, bool isLeft) {
      final text = q.pairs[i][isLeft ? 0 : 1];
      final done = isLeft ? matched.contains(i) : matchedRight.contains(i);
      final sel = isLeft ? selLeft == i : selRight == i;
      final wrong = flashWrong != null && (isLeft ? flashWrong!.startsWith('$i|') : flashWrong!.endsWith('|$i'));
      return Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: AnimatedOpacity(
          duration: const Duration(milliseconds: 300),
          opacity: done ? .35 : 1,
          child: TileCard(
            selected: sel,
            border: wrong ? DasuColors.red : (done ? DasuColors.green : null),
            fill: wrong ? (pal.dark ? const Color(0xFF3F1E21) : DasuColors.redLight) : null,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
            onTap: locked || done
                ? null
                : () => setState(() {
                      if (isLeft) {
                        selLeft = i;
                      } else {
                        selRight = i;
                      }
                      _tryMatch();
                    }),
            child: SizedBox(width: double.infinity, child: Text(text, textAlign: TextAlign.center, style: DasuText.body2(sel ? DasuColors.brandText : pal.ink))),
          ),
        ),
      );
    }

    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Expanded(child: Column(children: [for (final l in left) tile(l, true)])),
      const SizedBox(width: 12),
      Expanded(child: Column(children: [for (final r in right) tile(r, false)])),
    ]);
  }

  // ---------------------------------------------------------------- Footer
  String _praise() {
    const good = ['Nicely done!', 'Great job!', 'Excellent!', 'You nailed it!', 'Correct!', 'Brilliant!', 'Spot on!'];
    return good[(index + correct) % good.length];
  }

  String _answerText(Question q) => switch (q.type) {
        'tf' => q.answer == 'T' ? 'True' : 'False',
        'order' => q.options.asMap().entries.map((e) => '${e.key + 1}. ${e.value}').join('\n'),
        'match' => q.pairs.map((p) => '${p[0]} → ${p[1]}').join('\n'),
        'num' => '${q.answer}${(q.unitLabel ?? '').isEmpty ? '' : ' ${q.unitLabel}'}',
        _ => q.answer,
      };

  void _skip() {
    if (step.question == null) return;
    skipped = true;
    _check();
  }

  Widget _footer() {
    final pal = Dasu.of(context);
    final q = step.question;
    if (step.isCard || phase == _Phase.answering) {
      return Container(
        decoration: BoxDecoration(border: Border(top: BorderSide(color: pal.line, width: 2))),
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
        child: Constrained(
          max: 1000,
          child: Builder(builder: (context) {
            final wide = MediaQuery.sizeOf(context).width > 700;
            final main = ChunkyButton(label: step.isCard ? 'Continue' : 'Check', onTap: step.isCard ? _next : (canCheck ? _check : null));
            if (!wide) return main;
            return Row(children: [
              if (!step.isCard) SizedBox(width: 150, child: ChunkyButton.outline(label: 'Skip', onTap: _skip)),
              const Spacer(),
              SizedBox(width: 200, child: main),
            ]);
          }),
        ),
      );
    }
    final ok = phase == _Phase.correct;
    final color = ok ? DasuColors.green : DasuColors.red;
    final bg = pal.dark ? (ok ? const Color(0xFF1E2E14) : const Color(0xFF341D1F)) : (ok ? DasuColors.greenLight : DasuColors.redLight);
    final darkText = ok ? DasuColors.greenDark : DasuColors.redDark;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 1, end: 0),
      duration: const Duration(milliseconds: 260),
      curve: Curves.easeOutCubic,
      builder: (_, v, child) => Transform.translate(offset: Offset(0, 80 * v), child: child),
      child: Container(
        color: bg,
        padding: const EdgeInsets.fromLTRB(20, 18, 20, 20),
        child: Constrained(
          max: 1000,
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Container(width: 40, height: 40, decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle), alignment: Alignment.center, child: DIcon(ok ? 'check' : 'cross', size: 32)),
              const SizedBox(width: 12),
              Expanded(child: Text(ok ? _praise() : (q!.type == 'match' ? 'A few mix-ups' : 'Correct answer:'), style: DasuText.h3(darkText).copyWith(fontSize: 22))),
              if (q != null)
                TextButton.icon(
                  onPressed: () => AskScreen.openAbout(context, q, choice ?? (numCtl.text.isEmpty ? null : numCtl.text)),
                  icon: const DIcon('oscar', size: 22),
                  label: Text(ok ? 'WHY?' : 'ASK OSCAR', style: DasuText.button(darkText).copyWith(fontSize: 13)),
                ),
            ]),
            if (!ok && q!.type != 'match')
              Padding(padding: const EdgeInsets.only(top: 8, left: 2), child: Text(_answerText(q), style: DasuText.body1(darkText))),
            if (q != null && q.solution.isNotEmpty)
              ConstrainedBox(
                constraints: const BoxConstraints(maxHeight: 140),
                child: SingleChildScrollView(child: Padding(padding: const EdgeInsets.only(top: 6, left: 2), child: Text(q.solution, style: DasuText.body2(darkText.withValues(alpha: .9))))),
              ),
            const SizedBox(height: 14),
            ChunkyButton(label: ok ? 'Continue' : 'Got it', color: color, onTap: _next, sound: null),
          ]),
        ),
      ),
    );
  }
}

/// Out-of-hearts sheet. Returns true if the learner can continue.
Future<bool> showOutOfHearts(BuildContext context, {bool midLesson = false}) async {
  final p = Progress.instance;
  final pal = Dasu.of(context);
  final r = await showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    backgroundColor: pal.card,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
    builder: (c) => SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(24, 24, 24, 16),
        child: StatefulBuilder(builder: (c, set) {
          final next = p.nextHeartIn;
          return Column(mainAxisSize: MainAxisSize.min, children: [
            const DIcon('heart-empty', size: 90),
            const SizedBox(height: 10),
            Text('You ran out of hearts', style: DasuText.h2(pal.ink)),
            const SizedBox(height: 6),
            Text(
              next == null ? 'Hearts refill over time.' : 'Next heart in ${next.inHours}h ${next.inMinutes % 60}m. Practice and reviews never need hearts, and each one earns a heart back.',
              textAlign: TextAlign.center,
              style: DasuText.body2(pal.soft),
            ),
            const SizedBox(height: 20),
            ChunkyButton(
              label: 'Refill for ${Progress.shopPrice('refill')}',
              color: DasuColors.purpleDark,
              leading: const DIcon('gem', size: 22),
              onTap: p.gems >= Progress.shopPrice('refill') ? () => Navigator.pop(c, p.buy('refill')) : null,
            ),
            const SizedBox(height: 10),
            ChunkyButton(label: midLesson ? 'End lesson' : 'Practise to earn hearts', color: DasuColors.brand, onTap: () => Navigator.pop(c, false)),
          ]);
        }),
      ),
    ),
  );
  return r == true;
}


/// Marks a question written in the style of recurring board questions.
class _BoardRibbon extends StatelessWidget {
  final String? note;
  const _BoardRibbon({this.note});
  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Wrap(crossAxisAlignment: WrapCrossAlignment.center, spacing: 8, runSpacing: 4, children: [
        Container(
          padding: const EdgeInsets.fromLTRB(8, 4, 10, 4),
          decoration: BoxDecoration(
            color: pal.dark ? const Color(0xFF3B2A4F) : const Color(0xFFF3E8FF),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: const Color(0xFFB66DF0), width: 2),
          ),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            const DIcon('nav-papers', size: 18),
            const SizedBox(width: 6),
            Text('BOARD LIKELY', style: DasuText.small(const Color(0xFF9B4BD9)).copyWith(fontWeight: FontWeight.w900, letterSpacing: .8)),
          ]),
        ),
        if (note != null) Text(note!, style: DasuText.small(pal.soft).copyWith(fontWeight: FontWeight.w800)),
      ]),
    );
  }
}
