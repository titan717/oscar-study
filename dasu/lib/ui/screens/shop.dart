import 'package:material_ui/material_ui.dart';

import '../../data/progress.dart';
import '../../services/services.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';

class ShopScreen extends StatelessWidget {
  const ShopScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final p = Progress.instance;
    return ListenableBuilder(
      listenable: p,
      builder: (context, _) => ListView(padding: const EdgeInsets.fromLTRB(20, 20, 20, 60), children: [
        Constrained(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Expanded(child: Text('Shop', style: DasuText.h1(pal.ink))),
              StatChip('gem', fmtNum(p.gems), DasuColors.brand),
            ]),
            const SizedBox(height: 4),
            Text('Spend gems you earn from lessons, chests and quests. No real money, ever.', style: DasuText.body2(pal.soft)),
            const SectionTitle('Hearts'),
            _item(
              context,
              icon: 'heart',
              title: 'Refill hearts',
              sub: p.hearts >= Progress.maxHearts ? 'Your hearts are full.' : 'Get all ${Progress.maxHearts} hearts back now. You have ${p.hearts}.',
              item: 'refill',
              enabled: p.hearts < Progress.maxHearts,
            ),
            const SizedBox(height: 10),
            TileCard(
              child: Row(children: [
                const DIcon('nav-practice', size: 52),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('Practise to earn hearts', style: DasuText.h3(pal.ink)),
                    Text('Every practice session gives one heart back, free.', style: DasuText.body2(pal.soft)),
                  ]),
                ),
              ]),
            ),
            const SectionTitle('Power-ups'),
            _item(context, icon: 'freeze', title: 'Streak freeze', sub: 'Keeps your streak if you miss a day. Equipped: ${p.freezes} of 2.', item: 'freeze', enabled: p.freezes < 2),
            const SizedBox(height: 10),
            _item(
              context,
              icon: 'xp',
              title: 'Double XP, 15 minutes',
              sub: p.doubleXp ? 'Active now. Go earn some XP.' : 'Every lesson in the next 15 minutes earns twice the XP.',
              item: 'double',
              enabled: !p.doubleXp,
            ),
          ]),
        ),
      ]),
    );
  }

  Widget _item(BuildContext context, {required String icon, required String title, required String sub, required String item, required bool enabled}) {
    final pal = Dasu.of(context);
    final p = Progress.instance;
    final price = Progress.shopPrice(item);
    final afford = p.gems >= price;
    return TileCard(
      child: Row(children: [
        DIcon(icon, size: 52),
        const SizedBox(width: 14),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(title, style: DasuText.h3(pal.ink)),
            const SizedBox(height: 2),
            Text(sub, style: DasuText.body2(pal.soft)),
          ]),
        ),
        const SizedBox(width: 10),
        SizedBox(
          width: 110,
          child: ChunkyButton(
            label: '$price',
            leading: const DIcon('gem', size: 20),
            color: enabled && afford ? pal.card : pal.locked,
            lip: pal.line,
            textColor: enabled && afford ? DasuColors.brand : pal.soft,
            height: 46,
            onTap: !enabled
                ? null
                : () {
                    if (!afford) {
                      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Not enough gems yet. Finish lessons and quests to earn more.')));
                      return;
                    }
                    if (p.buy(item)) {
                      Sfx.play('unlock');
                      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$title: done.')));
                    }
                  },
          ),
        ),
      ]),
    );
  }
}

class QuestsScreen extends StatelessWidget {
  const QuestsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final p = Progress.instance;
    return ListenableBuilder(
      listenable: p,
      builder: (context, _) {
        final now = DateTime.now();
        final hoursLeft = 24 - now.hour;
        return ListView(padding: const EdgeInsets.fromLTRB(20, 20, 20, 60), children: [
          Constrained(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(color: DasuColors.purple, borderRadius: BorderRadius.circular(18), boxShadow: const [BoxShadow(color: DasuColors.purpleDark, offset: Offset(0, 5))]),
                child: Row(children: [
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text('Daily quests', style: DasuText.h2(Colors.white)),
                      const SizedBox(height: 4),
                      Text('Finish quests to earn gems. New quests in $hoursLeft ${hoursLeft == 1 ? 'hour' : 'hours'}.', style: DasuText.body2(Colors.white)),
                    ]),
                  ),
                  const Mascot(pose: 'cheer', size: 90),
                ]),
              ),
              const SizedBox(height: 16),
              for (final q in p.dailyQuests) Padding(padding: const EdgeInsets.only(bottom: 10), child: QuestRow(q: q)),
              SectionTitle('Streak', trailing: Text('${p.streak} days', style: DasuText.stat(DasuColors.streak))),
              StreakCalendar(progress: p),
            ]),
          ),
        ]);
      },
    );
  }
}

class QuestRow extends StatelessWidget {
  final Quest q;
  final bool compact;
  const QuestRow({super.key, required this.q, this.compact = false});

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final p = Progress.instance;
    final claimed = p.questClaimed(q);
    final bar = Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text(q.title, style: DasuText.body2(pal.ink).copyWith(fontWeight: FontWeight.w900)),
      const SizedBox(height: 6),
      Stack(alignment: Alignment.center, children: [
        DasuProgressBar(value: (q.progress / q.goal).clamp(0, 1).toDouble(), color: DasuColors.gold, height: compact ? 14 : 18),
        Text('${q.progress.clamp(0, q.goal)} / ${q.goal}', style: DasuText.small(pal.soft).copyWith(fontSize: 11, fontWeight: FontWeight.w900)),
      ]),
    ]);
    final chest = GestureDetector(
      onTap: q.done && !claimed
          ? () {
              final g = p.claimQuest(q);
              if (g > 0) {
                Sfx.play('chest');
                ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('+$g gems')));
              }
            }
          : null,
      child: MouseRegion(
        cursor: q.done && !claimed ? SystemMouseCursors.click : SystemMouseCursors.basic,
        child: Opacity(opacity: q.done || claimed ? 1 : .6, child: DIcon(claimed ? 'chest-open' : 'chest', size: compact ? 34 : 44)),
      ),
    );
    final row = Row(children: [
      DIcon(q.icon, size: compact ? 30 : 40),
      const SizedBox(width: 12),
      Expanded(child: bar),
      const SizedBox(width: 12),
      chest,
    ]);
    if (compact) return Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: row);
    return TileCard(child: row);
  }
}

/// Month view of active (orange), frozen (blue) and missed days.
class StreakCalendar extends StatelessWidget {
  final Progress progress;
  const StreakCalendar({super.key, required this.progress});

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final now = DateTime.now();
    final first = DateTime(now.year, now.month, 1);
    final daysIn = DateTime(now.year, now.month + 1, 0).day;
    final lead = first.weekday % 7; // Sunday first
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return TileCard(
      child: Column(children: [
        Text('${months[now.month - 1]} ${now.year}', style: DasuText.h3(pal.ink)),
        const SizedBox(height: 10),
        Row(children: [for (final d in const ['S', 'M', 'T', 'W', 'T', 'F', 'S']) Expanded(child: Center(child: Text(d, style: DasuText.small(pal.mute).copyWith(fontWeight: FontWeight.w900))))]),
        const SizedBox(height: 6),
        GridView.count(
          crossAxisCount: 7,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 4,
          crossAxisSpacing: 4,
          children: [
            for (var i = 0; i < lead; i++) const SizedBox(),
            for (var d = 1; d <= daysIn; d++) _day(context, DateTime(now.year, now.month, d), now),
          ],
        ),
      ]),
    );
  }

  Widget _day(BuildContext context, DateTime date, DateTime now) {
    final pal = Dasu.of(context);
    final n = dayNumber(date);
    final active = progress.activeDays.contains(n);
    final frozen = progress.frozenDays.contains(n);
    final today = date.day == now.day;
    final color = active ? DasuColors.streak : frozen ? DasuColors.brand : Colors.transparent;
    return Container(
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: color,
        shape: BoxShape.circle,
        border: today && !active ? Border.all(color: DasuColors.streak, width: 2) : null,
      ),
      child: Text('${date.day}', style: DasuText.small(active || frozen ? Colors.white : (date.isAfter(now) ? pal.mute : pal.soft)).copyWith(fontWeight: FontWeight.w900)),
    );
  }
}
