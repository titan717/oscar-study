import 'dart:math';

import 'package:flutter_svg/flutter_svg.dart';
import 'package:material_ui/material_ui.dart';

import '../../data/content.dart';
import '../../data/progress.dart';
import '../../engine/engine.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';
import 'lesson.dart';

/// Duolingo-style onboarding: no account, a few taps, then straight into a
/// real lesson. Everything stays on the device.
class OnboardingScreen extends StatefulWidget {
  final VoidCallback onDone;
  const OnboardingScreen({super.key, required this.onDone});
  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final p = Progress.instance;
  int step = 0;
  final name = TextEditingController();
  String reason = '';
  late Set<String> subjects = {
    for (final s in ContentRepo.instance.subjects)
      if (!s.optional) s.id
  };
  int goal = 20;
  String exam = '2027-02';
  String level = 'new';

  static const steps = 7;

  @override
  void dispose() {
    name.dispose();
    super.dispose();
  }

  bool get canGo => switch (step) { 1 => name.text.trim().isNotEmpty, 2 => reason.isNotEmpty, 3 => subjects.isNotEmpty, _ => true };

  String get speech => switch (step) {
        0 => '',
        1 => "Hi, I'm Dasu. What should I call you?",
        2 => 'Nice to meet you, ${name.text.trim()}. Why are you studying?',
        3 => 'Which subjects are you taking for ICSE?',
        4 => "What's your daily goal?",
        5 => 'When are your board exams?',
        6 => 'How much of the syllabus have you covered?',
        _ => '',
      };

  Future<void> _finish() async {
    p.name = name.text.trim();
    p.reason = reason;
    final order = ContentRepo.instance.subjects.map((s) => s.id).toList();
    p.subjects = subjects.toList()..sort((a, b) => order.indexOf(a).compareTo(order.indexOf(b)));
    p.dailyGoal = goal;
    p.examMonth = exam;
    p.placement = switch (level) { 'some' => 1, 'most' => 2, _ => 0 };
    p.focus = p.subjects.contains('physics') ? 'physics' : p.subjects.first;
    p.onboarded = true;
    p.save(now: true);
    // First lesson right away, before anything else, like Duolingo.
    final units = await ContentRepo.instance.units(p.focus);
    if (!mounted) return;
    final path = buildPath(units, p);
    PathNode? first;
    for (final u in path) {
      for (final n in u.nodes) {
        if (n.kind == NodeKind.lesson && first == null) first = n;
      }
    }
    widget.onDone();
    final node = first;
    if (node != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        final ctx = appNavigator.currentContext;
        if (ctx != null) LessonScreen.open(ctx, lessonSession(node, p));
      });
    }
  }

  void _next() {
    if (!canGo) return;
    if (step == steps - 1) {
      _finish();
    } else {
      setState(() => step++);
    }
  }

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    if (step == 0) return _welcome(pal);
    return Scaffold(
      backgroundColor: pal.bg,
      body: SafeArea(
        child: Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(8, 8, 20, 0),
            child: Constrained(
              max: 720,
              child: Row(children: [
                IconButton(onPressed: () => setState(() => step--), icon: Glyph('ui-back', color: pal.mute, size: 28)),
                const SizedBox(width: 6),
                Expanded(child: DasuProgressBar(value: step / (steps - 1))),
              ]),
            ),
          ),
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 20),
              child: Constrained(
                max: 720,
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                    Mascot(pose: step == 4 ? 'fire' : step == 6 ? 'think' : 'wave', size: 110),
                    const SizedBox(width: 8),
                    Expanded(child: Padding(padding: const EdgeInsets.only(bottom: 24), child: PopIn(key: ValueKey(step), child: Bubble(speech)))),
                  ]),
                  const SizedBox(height: 22),
                  AnimatedSwitcher(duration: const Duration(milliseconds: 220), child: KeyedSubtree(key: ValueKey(step), child: _body(pal))),
                ]),
              ),
            ),
          ),
          Container(
            decoration: BoxDecoration(border: Border(top: BorderSide(color: pal.line, width: 2))),
            padding: const EdgeInsets.all(16),
            child: Constrained(
              max: 720,
              child: ChunkyButton(label: step == steps - 1 ? 'START MY FIRST LESSON' : 'CONTINUE', onTap: canGo ? _next : null, color: canGo ? DasuColors.green : pal.locked, textColor: canGo ? Colors.white : pal.mute),
            ),
          ),
        ]),
      ),
    );
  }

  Widget _welcome(Dasu pal) {
    return Scaffold(
      backgroundColor: pal.bg,
      body: SafeArea(
        child: Center(
          child: Constrained(
            max: 460,
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(children: [
                const Spacer(),
                const PopIn(child: Mascot(pose: 'wave', size: 200)),
                const SizedBox(height: 18),
                SvgPicture.asset('assets/brand/wordmark-compact.svg', height: 58, semanticsLabel: 'dasu'),
                const SizedBox(height: 8),
                Text('The fun way to ace ICSE Class 10.', style: DasuText.h3(pal.soft), textAlign: TextAlign.center),
                const SizedBox(height: 6),
                Text('Bite-sized lessons, every subject, official papers and Dasu as your AI tutor.', style: DasuText.body2(pal.mute), textAlign: TextAlign.center),
                const Spacer(),
                ChunkyButton(label: 'GET STARTED', onTap: () => setState(() => step = 1)),
                const SizedBox(height: 12),
                Text('No account needed. Your progress stays on this device.', style: DasuText.small(pal.mute), textAlign: TextAlign.center),
              ]),
            ),
          ),
        ),
      ),
    );
  }

  Widget _option({required String label, String? sub, String? icon, required bool on, required VoidCallback onTap}) {
    final pal = Dasu.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: TileCard(
        selected: on,
        onTap: onTap,
        child: Row(children: [
          if (icon != null) ...[DIcon(icon, size: 34), const SizedBox(width: 14)],
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(label, style: DasuText.body1(on ? DasuColors.brandText : pal.ink).copyWith(fontWeight: FontWeight.w800)),
              if (sub != null) Text(sub, style: DasuText.small(pal.soft)),
            ]),
          ),
          if (on) const DIcon('check', size: 24),
        ]),
      ),
    );
  }

  Widget _body(Dasu pal) {
    switch (step) {
      case 1:
        return TextField(
          controller: name,
          autofocus: true,
          maxLength: 24,
          textCapitalization: TextCapitalization.words,
          onChanged: (_) => setState(() {}),
          onSubmitted: (_) => _next(),
          style: DasuText.h3(pal.ink),
          decoration: InputDecoration(
            hintText: 'Your first name',
            hintStyle: DasuText.h3(pal.mute),
            filled: true,
            fillColor: pal.raised,
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: pal.line, width: 2)),
            focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: DasuColors.brand, width: 2)),
          ),
        );
      case 2:
        return Column(children: [
          for (final r in const [
            ('boards', 'Score high in my boards', 'trophy'),
            ('basics', 'Get my basics strong', 'bulb'),
            ('revise', 'Revise before tests', 'target'),
            ('fun', 'Make studying fun', 'star'),
            ('habit', 'Build a daily study habit', 'streak'),
          ])
            _option(label: r.$2, icon: r.$3, on: reason == r.$1, onTap: () => setState(() => reason = r.$1)),
        ]);
      case 3:
        final subs = ContentRepo.instance.subjects;
        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          LayoutBuilder(builder: (context, box) {
            // Two columns on phones, more on wider screens.
            final cols = max(2, (box.maxWidth / 170).floor());
            final tile = (box.maxWidth - 10 * (cols - 1)) / cols;
            return Wrap(spacing: 10, runSpacing: 10, children: [
            for (final s in subs)
              SizedBox(
                width: tile,
                child: TileCard(
                  selected: subjects.contains(s.id),
                  onTap: () => setState(() => subjects.contains(s.id) ? subjects.remove(s.id) : subjects.add(s.id)),
                  child: Column(children: [
                    DIcon(s.icon, size: 52),
                    const SizedBox(height: 8),
                    Text(s.short, style: DasuText.body2(pal.ink).copyWith(fontWeight: FontWeight.w900), textAlign: TextAlign.center, maxLines: 1, overflow: TextOverflow.ellipsis),
                    Text(s.optional ? 'Elective' : 'Compulsory', style: DasuText.small(pal.soft)),
                  ]),
                ),
              ),
          ]);
          }),
          const SizedBox(height: 10),
          Text('You can change this any time in your profile.', style: DasuText.small(pal.soft)),
        ]);
      case 4:
        return Column(children: [
          for (final g in const [(10, 'Casual', '5 min a day'), (20, 'Regular', '10 min a day'), (30, 'Serious', '15 min a day'), (50, 'Intense', '25 min a day')])
            _option(label: g.$2, sub: '${g.$3} · ${g.$1} XP', on: goal == g.$1, onTap: () => setState(() => goal = g.$1)),
        ]);
      case 5:
        return Column(children: [
          for (final e in const [('2027-02', 'February–March 2027', 'Class 10 now'), ('2028-02', 'February–March 2028', 'Class 9 now, starting early')])
            _option(label: e.$2, sub: e.$3, icon: 'nav-papers', on: exam == e.$1, onTap: () => setState(() => exam = e.$1)),
        ]);
      case 6:
        return Column(children: [
          _option(label: "I'm just starting", sub: 'Begin from the first lesson', icon: 'nav-learn', on: level == 'new', onTap: () => setState(() => level = 'new')),
          _option(label: "I've covered some chapters", sub: 'Use "Jump here" tests to skip ahead', icon: 'nav-practice', on: level == 'some', onTap: () => setState(() => level = 'some')),
          _option(label: "I'm revising for boards", sub: 'More practice and full papers', icon: 'trophy', on: level == 'most', onTap: () => setState(() => level = 'most')),
        ]);
    }
    return const SizedBox();
  }
}
