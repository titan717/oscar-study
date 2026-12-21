import 'package:flutter_svg/flutter_svg.dart';
import 'package:material_ui/material_ui.dart';

import '../../data/progress.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';

const _avatarColors = [DasuColors.brand, DasuColors.purple, DasuColors.fur, DasuColors.teal, DasuColors.red, DasuColors.gold, DasuColors.green, Color(0xFFFF86D0)];

class LeagueScreen extends StatelessWidget {
  const LeagueScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final p = Progress.instance;
    return ListenableBuilder(
      listenable: p,
      builder: (context, _) {
        final board = p.leaderboard();
        final tier = p.tier;
        final last = p.leagueTier >= leagueTiers.length - 1;
        return ListView(padding: const EdgeInsets.fromLTRB(16, 20, 16, 60), children: [
          Constrained(
            child: Column(children: [
              SizedBox(
                height: 84,
                child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                  for (var i = 0; i < leagueTiers.length; i++)
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 3),
                      child: Opacity(
                        opacity: i <= p.leagueTier ? 1 : .35,
                        child: i == p.leagueTier
                            ? PopIn(child: DIcon('league-${leagueTiers[i].id}', size: 72))
                            : DIcon(i > p.leagueTier ? 'lock' : 'league-${leagueTiers[i].id}', size: i > p.leagueTier ? 28 : 40),
                      ),
                    ),
                ]),
              ),
              const SizedBox(height: 8),
              Text('${tier.name} League', style: DasuText.h1(pal.ink)),
              const SizedBox(height: 4),
              Text(
                last ? 'You are in the top league. Stay in the top 10 to keep it.' : 'Top 7 move up to ${leagueTiers[p.leagueTier + 1].name}',
                style: DasuText.body2(pal.soft),
              ),
              const SizedBox(height: 4),
              Text('${p.daysLeftInWeek} ${p.daysLeftInWeek == 1 ? 'day' : 'days'} left', style: DasuText.stat(DasuColors.gold)),
              if (p.lastLeagueResult != null) ...[
                const SizedBox(height: 12),
                TileCard(child: Row(children: [const Mascot(pose: 'trophy', size: 56, animate: false), const SizedBox(width: 12), Expanded(child: Text(p.lastLeagueResult!, style: DasuText.body2(pal.ink)))])),
              ],
              const SizedBox(height: 16),
              Divider(color: pal.line, thickness: 2),
              for (var i = 0; i < board.length; i++) ...[
                if (i == 7 && !last) _zone('PROMOTION ZONE', DasuColors.green, up: true),
                if (i == 25 && p.leagueTier > 0) _zone('DEMOTION ZONE', DasuColors.red, up: false),
                _row(context, i + 1, board[i]),
              ],
              const SizedBox(height: 20),
              Text('Your league is made of learners at a similar pace. XP from lessons, practice and papers all counts.', style: DasuText.small(pal.soft), textAlign: TextAlign.center),
            ]),
          ),
        ]);
      },
    );
  }

  Widget _zone(String label, Color c, {required bool up}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(children: [
          Icon(up ? Icons.arrow_upward_rounded : Icons.arrow_downward_rounded, color: c, size: 18),
          const SizedBox(width: 6),
          Text(label, style: DasuText.small(c).copyWith(fontWeight: FontWeight.w900, letterSpacing: 1)),
          const SizedBox(width: 6),
          Icon(up ? Icons.arrow_upward_rounded : Icons.arrow_downward_rounded, color: c, size: 18),
          const SizedBox(width: 10),
          Expanded(child: Divider(color: c.withValues(alpha: .4), thickness: 2)),
        ]),
      );

  Widget _row(BuildContext context, int rank, Rival r) {
    final pal = Dasu.of(context);
    final color = _avatarColors[r.avatar % _avatarColors.length];
    final rankColor = switch (rank) { 1 => DasuColors.gold, 2 => const Color(0xFFB8C4CC), 3 => const Color(0xFFD6884A), _ => pal.soft };
    return Container(
      margin: const EdgeInsets.symmetric(vertical: 2),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: r.me ? (pal.dark ? DasuColors.brandNight : DasuColors.brandLight) : Colors.transparent,
        borderRadius: BorderRadius.circular(14),
        border: r.me ? Border.all(color: DasuColors.brand, width: 2) : null,
      ),
      child: Row(children: [
        SizedBox(
          width: 34,
          child: rank <= 3
              ? Container(
                  width: 28,
                  height: 28,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: rankColor, shape: BoxShape.circle),
                  child: Text('$rank', style: DasuText.small(Colors.white).copyWith(fontWeight: FontWeight.w900)),
                )
              : Text('$rank', style: DasuText.stat(rankColor), textAlign: TextAlign.center),
        ),
        const SizedBox(width: 10),
        r.me
            ? CircleAvatar(radius: 22, backgroundColor: const Color(0xFFFFE3CC), child: Padding(padding: const EdgeInsets.all(3), child: SvgPicture.asset('assets/mascot/head.svg', width: 38)))
            : CircleAvatar(radius: 22, backgroundColor: color, child: Text(r.name.characters.first.toUpperCase(), style: DasuText.h3(Colors.white))),
        const SizedBox(width: 12),
        Expanded(child: Text(r.me ? 'You' : r.name, style: DasuText.body1(r.me ? DasuColors.brandDark : pal.ink).copyWith(fontWeight: FontWeight.w800), overflow: TextOverflow.ellipsis)),
        Text('${fmtNum(r.xp)} XP', style: DasuText.stat(pal.soft)),
      ]),
    );
  }
}
