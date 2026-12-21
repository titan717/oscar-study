import 'package:material_ui/material_ui.dart';

import '../../data/progress.dart';
import '../../services/services.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';

class CompleteScreen extends StatefulWidget {
  final int xp, seconds, gems, combo, surprise;
  final double accuracy;
  final bool streakUp, perfect, failed, canContinue;
  final String? title;
  const CompleteScreen({super.key, required this.xp, required this.accuracy, required this.seconds, required this.streakUp, this.gems = 0, this.surprise = 0, this.canContinue = false, this.perfect = false, this.combo = 0, this.title, this.failed = false});
  @override
  State<CompleteScreen> createState() => _CompleteScreenState();
}

class _CompleteScreenState extends State<CompleteScreen> {
  int page = 0;
  @override
  void initState() {
    super.initState();
    Future.delayed(const Duration(milliseconds: 150), () => Sfx.play(widget.failed ? 'wrong' : 'complete'));
  }

  void _continue() {
    if (page == 0 && widget.streakUp) {
      setState(() => page = 1);
      Sfx.play('streak');
      return;
    }
    Navigator.of(context).pop();
  }

  void _keepGoing() {
    Progress.instance.continueNext = true;
    Navigator.of(context).pop();
    Progress.instance.save();
  }

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    return Scaffold(
      backgroundColor: pal.bg,
      body: SafeArea(
        child: Stack(children: [
          if (!widget.failed) Positioned.fill(child: Confetti(key: ValueKey(page), count: page == 0 ? 110 : 60)),
          Column(children: [
            Expanded(
              child: Center(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(24),
                  child: Constrained(max: 560, child: AnimatedSwitcher(duration: const Duration(milliseconds: 350), child: page == 0 ? _summary(pal) : _streak(pal))),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
              child: Constrained(
                max: 560,
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  ChunkyButton(label: 'Continue', color: page == 1 ? DasuColors.streak : DasuColors.green, onTap: _continue),
                  // Next step right away (an unfinished path pulls you back), unless it's break time.
                  if (widget.canContinue && !Progress.instance.needsBreak && (page == 1 || !widget.streakUp)) ...[
                    const SizedBox(height: 10),
                    ChunkyButton.outline(label: _nextLabel(), leading: const DIcon('nav-learn', size: 20), onTap: _keepGoing),
                  ],
                ]),
              ),
            ),
          ]),
        ]),
      ),
    );
  }

  Widget _summary(Dasu pal) {
    final acc = (widget.accuracy * 100).round();
    final mm = widget.seconds ~/ 60, ss = widget.seconds % 60;
    final title = widget.title ?? (widget.perfect ? 'Perfect lesson!' : acc >= 80 ? 'Lesson complete!' : 'Good effort!');
    final accLabel = acc >= 90 ? 'AMAZING' : acc >= 75 ? 'GREAT' : acc >= 50 ? 'GOOD' : 'KEEP GOING';
    return Column(key: const ValueKey('sum'), children: [
      PopIn(child: Mascot(pose: widget.failed ? 'determined' : (widget.perfect ? 'trophy' : 'cheer'), size: 200)),
      const SizedBox(height: 18),
      Text(title, textAlign: TextAlign.center, style: DasuText.h1(widget.failed ? pal.ink : DasuColors.goldDark)),
      if (widget.failed) Padding(padding: const EdgeInsets.only(top: 8), child: Text('Score 80% to skip ahead. Keep going through the lessons; you\'ll get there.', textAlign: TextAlign.center, style: DasuText.body2(pal.soft))),
      const SizedBox(height: 26),
      Row(children: [
        Expanded(child: PopIn(delayMs: 200, child: _stat('TOTAL XP', '${widget.xp}', DasuColors.gold, 'xp'))),
        const SizedBox(width: 12),
        Expanded(child: PopIn(delayMs: 380, child: _stat(accLabel, '$acc%', DasuColors.green, 'target'))),
        const SizedBox(width: 12),
        Expanded(child: PopIn(delayMs: 560, child: _stat(widget.seconds < 150 ? 'SPEEDY' : 'TIME', '$mm:${ss.toString().padLeft(2, '0')}', DasuColors.brand, 'streak'))),
      ]),
      if (widget.gems > 0) ...[
        const SizedBox(height: 18),
        PopIn(delayMs: 750, child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [const DIcon('gem', size: 28), const SizedBox(width: 8), Text('+${widget.gems} gems for hitting your daily goal', style: DasuText.body2(DasuColors.purpleDark))])),
      ],
      if (!widget.failed) _habitCards(pal),
    ]);
  }

  String _nextLabel() {
    final p = Progress.instance;
    final left = p.dailyGoal - p.todayXp;
    if (left > 0 && left <= 10) return 'One more lesson hits your goal';
    if (left > 0) return 'Keep going: next lesson';
    return 'Next lesson';
  }

  Widget _habitCards(Dasu pal) {
    final p = Progress.instance;
    final cards = <Widget>[];
    if (widget.surprise > 0) {
      cards.add(_note(pal, 'chest-open', 'Surprise! +${widget.surprise} gems', 'Dasu found these while you studied. ${_praise()}', DasuColors.purpleDark));
    }
    if (p.needsBreak) {
      cards.add(_note(pal, 'target', 'Time for a 10 minute break', 'You have studied ${p.dayMinutes} minutes today. A short break, water and a stretch help it stick.', DasuColors.green));
    } else if (p.pastHealthyLimit) {
      cards.add(_note(pal, 'xp', 'Goal smashed three times over', 'Bonus XP is halved from here, so rest is fine. Come back tomorrow and the review will be ready.', DasuColors.gold));
    } else if (!p.goalMet) {
      final left = p.dailyGoal - p.todayXp;
      cards.add(_note(pal, 'xp', '$left XP to today\'s goal', 'Streak safe for today. The goal is a bonus on top.', DasuColors.brand));
    }
    return Column(children: [for (final c in cards) Padding(padding: const EdgeInsets.only(top: 12), child: PopIn(delayMs: 820, child: c))]);
  }

  String _praise() {
    final acc = (widget.accuracy * 100).round();
    if (widget.perfect) return 'Not a single slip in that lesson.';
    if (widget.combo >= 5) return '${widget.combo} right in a row today.';
    if (acc >= 80) return '$acc% correct, a strong lesson.';
    return 'You kept going when it was hard.';
  }

  Widget _note(Dasu pal, String icon, String title, String body, Color c) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: c.withValues(alpha: pal.dark ? .18 : .08), borderRadius: BorderRadius.circular(16), border: Border.all(color: c.withValues(alpha: .45), width: 2)),
      child: Row(children: [
        DIcon(icon, size: 36),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(title, style: DasuText.h3(pal.ink).copyWith(fontSize: 16)),
            const SizedBox(height: 2),
            Text(body, style: DasuText.body2(pal.soft)),
          ]),
        ),
      ]),
    );
  }

  Widget _stat(String label, String value, Color color, String icon) {
    final pal = Dasu.of(context);
    return Container(
      decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(16), border: Border.all(color: color, width: 2)),
      child: Column(children: [
        Padding(padding: const EdgeInsets.symmetric(vertical: 6), child: Text(label, style: DasuText.small(Colors.white).copyWith(fontWeight: FontWeight.w900, letterSpacing: .6), maxLines: 1)),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(vertical: 14),
          decoration: BoxDecoration(color: pal.card, borderRadius: BorderRadius.circular(14)),
          child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            DIcon(icon, size: 22),
            const SizedBox(width: 6),
            Flexible(child: FittedBox(child: Text(value, style: DasuText.h3(color)))),
          ]),
        ),
      ]),
    );
  }

  Widget _streak(Dasu pal) {
    final p = Progress.instance;
    final today = dayNumber();
    final weekday = DateTime.now().weekday; // 1 = Monday
    const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    return Column(key: const ValueKey('streak'), children: [
      const PopIn(child: Mascot(pose: 'fire', size: 190)),
      const SizedBox(height: 6),
      PopIn(delayMs: 150, child: Text('${p.streak}', style: const TextStyle(fontFamily: DasuText.display, fontWeight: FontWeight.w800, fontSize: 96, height: 1, color: DasuColors.streak))),
      Text('day streak!', style: DasuText.h2(DasuColors.streak)),
      const SizedBox(height: 22),
      Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: pal.line, width: 2)),
        child: Column(children: [
          Row(mainAxisAlignment: MainAxisAlignment.spaceAround, children: [
            for (var i = 0; i < 7; i++)
              Builder(builder: (_) {
                final d = today - (weekday - 1) + i;
                final on = p.activeDays.contains(d);
                final frozen = p.frozenDays.contains(d);
                return Column(children: [
                  Text(labels[i], style: DasuText.small(d == today ? DasuColors.streak : pal.soft)),
                  const SizedBox(height: 6),
                  Container(
                    width: 30,
                    height: 30,
                    decoration: BoxDecoration(shape: BoxShape.circle, color: on ? DasuColors.streak : (frozen ? DasuColors.brand : pal.line)),
                    alignment: Alignment.center,
                    child: on ? const Icon(Icons.check_rounded, color: Colors.white, size: 20) : (frozen ? const DIcon('freeze', size: 18) : null),
                  ),
                ]);
              }),
          ]),
          const SizedBox(height: 14),
          Text(p.streak == 1 ? 'You started a streak. One lesson tomorrow keeps it alive.' : 'Streak safe for today. One lesson a day is all it takes.', textAlign: TextAlign.center, style: DasuText.body2(pal.soft)),
          const SizedBox(height: 10),
          Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            const DIcon('freeze', size: 22),
            const SizedBox(width: 6),
            Flexible(child: Text(p.freezes > 0 ? '${p.freezes} streak freeze${p.freezes == 1 ? '' : 's'} ready. Earn one every 7 days.' : 'Reach ${p.freezeEarnedAt + 7} days to earn a streak freeze.', style: DasuText.small(pal.soft))),
          ]),
        ]),
      ),
    ]);
  }
}
