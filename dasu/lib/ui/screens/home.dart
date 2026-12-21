import 'package:flutter_svg/flutter_svg.dart';
import 'package:material_ui/material_ui.dart';

import '../../data/content.dart';
import '../../data/progress.dart';
import '../../services/services.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';
import 'ask.dart';
import 'league.dart';
import 'learn.dart';
import 'papers.dart';
import 'plan.dart';
import '../../engine/planner.dart';
import 'practice.dart';
import 'profile.dart';
import 'shop.dart';

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _Tab {
  final String id, label, icon;
  const _Tab(this.id, this.label, this.icon);
}

const _tabs = [
  _Tab('learn', 'Learn', 'nav-learn'),
  _Tab('practice', 'Practice', 'nav-practice'),
  _Tab('papers', 'Papers', 'nav-papers'),
  _Tab('plan', 'Board plan', 'nav-plan'),
  _Tab('ask', 'Ask Dasu', 'nav-ask'),
  _Tab('league', 'Leagues', 'nav-league'),
  _Tab('quests', 'Quests', 'chest'),
  _Tab('shop', 'Shop', 'gem'),
  _Tab('profile', 'Profile', 'nav-profile'),
];

class _HomeShellState extends State<HomeShell> {
  final p = Progress.instance;
  String tab = 'learn';

  @override
  void initState() {
    super.initState();
    if (!p.subjects.contains(p.focus) && p.subjects.isNotEmpty) p.focus = p.subjects.first;
    Future.delayed(const Duration(seconds: 3), () {
      if (p.autoUpdate) {
        Updater.instance.startAuto();
      } else {
        Updater.instance.check();
      }
    });
    Updater.instance.addListener(_onUpdate);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _leagueResult();
      _streakNotice();
    });
  }

  @override
  void dispose() {
    Updater.instance.removeListener(_onUpdate);
    super.dispose();
  }

  bool _shownUpdate = false;
  void _onUpdate() {
    final u = Updater.instance;
    // Tell the student once the new version has finished downloading.
    final readyNow = u.ready != null || (u.available != null && !p.autoUpdate);
    if (u.available != null && readyNow && !_shownUpdate && mounted) {
      _shownUpdate = true;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        duration: const Duration(seconds: 20),
        content: Text(u.ready != null ? 'Dasu ${u.available!.version} is downloaded and ready to install.' : 'Dasu ${u.available!.version} is available.'),
        action: SnackBarAction(label: u.ready != null ? 'RESTART' : 'UPDATE', onPressed: () => u.install()),
      ));
    }
    if (u.contentUpdated && mounted) {
      u.contentUpdated = false;
      setState(() {});
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('New lessons downloaded.')));
    }
  }

  void _leagueResult() {
    final r = p.lastLeagueResult;
    if (r == null) return;
    if (!p.leaguesOn) {
      p.lastLeagueResult = null;
      return;
    }
    p.lastLeagueResult = null;
    p.save();
    final parts = r.split(':');
    final pal = Dasu.of(context);
    showDialog(
      context: context,
      builder: (c) => Dialog(
        backgroundColor: pal.card,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            DIcon('league-${parts[1].toLowerCase()}', size: 110),
            const SizedBox(height: 12),
            Text(parts[0] == 'promoted' ? 'Promoted to ${parts[1]}!' : parts[0] == 'demoted' ? 'Back to ${parts[1]} League' : 'You stayed in ${parts[1]}', style: DasuText.h2(pal.ink), textAlign: TextAlign.center),
            const SizedBox(height: 8),
            Text('You finished #${parts[2]} last week.${parts[0] == 'promoted' ? ' +50 gems.' : ''}', style: DasuText.body2(pal.soft)),
            const SizedBox(height: 18),
            ChunkyButton(label: 'Continue', onTap: () => Navigator.pop(c)),
          ]),
        ),
      ),
    );
  }

  /// Kind, one-off streak messages: freeze used, freeze earned, welcome back, fresh start.
  void _streakNotice() {
    final n = p.takeNotice();
    final now = DateTime.now();
    String? title, body;
    var pose = 'wave';
    if (n != null && n.startsWith('freeze:')) {
      final k = int.parse(n.split(':')[1]);
      title = 'Streak safe';
      body = k == 1 ? 'You missed a day, so a streak freeze kicked in. Your ${p.streak}-day streak is safe.' : '$k streak freezes covered the days you missed. Your ${p.streak}-day streak is safe.';
      pose = 'happy';
    } else if (n == 'earned') {
      title = 'You earned a streak freeze';
      body = 'Seven days in a row. If you miss a day, the freeze will protect your streak automatically.';
      pose = 'cheer';
    } else if (n != null && n.startsWith('lost:')) {
      title = 'Fresh start';
      body = 'Your streak reset, but your best of ${p.longestStreak} days is kept forever. Let\'s restart small: one lesson today.';
      pose = 'determined';
    } else if (n != null && n.startsWith('back:')) {
      title = 'Welcome back${p.name.isEmpty ? '' : ', ${p.name}'}';
      body = 'No pressure. Start with one short lesson; Dasu saved your place.';
    } else if (now.weekday == DateTime.monday && p.lastLeagueResult == null && !p.doneToday && p.lessonsDone > 0) {
      title = 'New week, fresh start';
      body = 'Mondays are a good day to begin again. One lesson sets up the whole week.';
    } else if (now.day == 1 && !p.doneToday && p.lessonsDone > 0) {
      title = 'New month, fresh start';
      body = 'A new month is a clean page. ${p.daysToExam} days to boards; one lesson today is enough.';
    }
    if (title == null) return;
    final pal = Dasu.of(context);
    showDialog(
      context: context,
      builder: (c) => Dialog(
        backgroundColor: pal.card,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Mascot(pose: pose, size: 130),
            const SizedBox(height: 10),
            Text(title!, style: DasuText.h2(pal.ink), textAlign: TextAlign.center),
            const SizedBox(height: 8),
            Text(body!, style: DasuText.body2(pal.soft), textAlign: TextAlign.center),
            const SizedBox(height: 18),
            ChunkyButton(label: 'Let\'s go', onTap: () => Navigator.pop(c)),
          ]),
        ),
      ),
    );
  }

  void go(String t) => setState(() => tab = t);

  void pickSubject() {
    final pal = Dasu.of(context);
    final repo = ContentRepo.instance;
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: pal.card,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (c) => SafeArea(
        child: ConstrainedBox(
          constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * .8),
          child: StatefulBuilder(builder: (c, set) {
            return ListView(padding: const EdgeInsets.fromLTRB(20, 20, 20, 20), shrinkWrap: true, children: [
              Text('My subjects', style: DasuText.h2(pal.ink)),
              const SizedBox(height: 4),
              Text('Pick one to study. Tap + to add more subjects.', style: DasuText.body2(pal.soft)),
              const SizedBox(height: 14),
              for (final s in repo.subjects)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: TileCard(
                    selected: p.focus == s.id,
                    onTap: () {
                      if (!p.subjects.contains(s.id)) p.subjects.add(s.id);
                      p.focus = s.id;
                      p.save();
                      Navigator.pop(c);
                      setState(() => tab = 'learn');
                    },
                    child: Row(children: [
                      DIcon(s.icon, size: 40),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text(s.name, style: DasuText.h3(pal.ink)),
                          Text('${s.units.length} units · ${s.questionCount} questions', style: DasuText.small(pal.soft)),
                        ]),
                      ),
                      if (p.subjects.contains(s.id))
                        SizedBox(width: 52, child: DasuProgressBar(value: _subjectProgress(s), height: 10, color: s.color))
                      else
                        const Glyph('ui-add', color: DasuColors.brand),
                    ]),
                  ),
                ),
            ]);
          }),
        ),
      ),
    );
  }

  double _subjectProgress(SubjectMeta s) {
    var total = 0, done = 0;
    for (final u in s.units) {
      for (final l in u.lessons) {
        total++;
        if (p.nodeDone('${l.id}#L')) done++;
      }
    }
    return total == 0 ? 0 : done / total;
  }

  Widget _page() => switch (tab) {
        'learn' => LearnScreen(key: const ValueKey('learn'), subjectId: p.focus, onPickSubject: pickSubject),
        'practice' => PracticeScreen(onAsk: () => go('ask')),
        'papers' => const PapersScreen(),
        'plan' => const PlanScreen(),
        'ask' => const AskScreen(),
        'league' => const LeagueScreen(),
        'quests' => const QuestsScreen(),
        'shop' => const ShopScreen(),
        'profile' => const ProfileScreen(),
        _ => const SizedBox(),
      };

  @override
  Widget build(BuildContext context) {
    final w = MediaQuery.sizeOf(context).width;
    final pal = Dasu.of(context);
    final wide = w >= 900;
    final xwide = w >= 1180;
    return AnimatedBuilder(
      animation: p,
      builder: (context, _) {
        if (!wide) {
          final phoneTabs = ['learn', 'practice', 'papers', 'plan', 'ask']; // five, always labelled; profile lives in the top bar
          return Scaffold(
            body: SafeArea(
              bottom: false,
              child: Column(children: [
                if (tab != 'ask') _topBar(),
                if (tab != 'ask') Divider(height: 2, thickness: 2, color: pal.line),
                Expanded(child: _page()),
              ]),
            ),
            bottomNavigationBar: _BottomNav(tabs: [for (final id in phoneTabs) _tabs.firstWhere((t) => t.id == id)], current: tab, onTap: go),
          );
        }
        return Scaffold(
          body: Row(children: [
            _rail(xwide),
            VerticalDivider(width: 2, thickness: 2, color: pal.line),
            Expanded(child: _page()),
            if (xwide && tab != 'ask') ...[
              SizedBox(width: 370, child: SidePanel(onGo: go, onPickSubject: pickSubject, tab: tab)),
            ],
          ]),
        );
      },
    );
  }

  Widget _rail(bool labels) {
    final pal = Dasu.of(context);
    return SizedBox(
      width: labels ? 250 : 88,
      child: SafeArea(
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: labels ? 16 : 10, vertical: 22),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Padding(
              padding: EdgeInsets.only(left: labels ? 12 : 4, bottom: 26),
              child: Row(children: [
                SvgPicture.asset('assets/brand/icon-rounded.svg', width: 44, height: 44),
                if (labels) ...[const SizedBox(width: 10), SvgPicture.asset('assets/brand/wordmark-compact.svg', height: 34, semanticsLabel: 'dasu')],
              ]),
            ),
            for (final t in _tabs)
              Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Tooltip(
                  message: labels ? '' : t.label,
                  child: InkWell(
                    borderRadius: BorderRadius.circular(12),
                    onTap: () => go(t.id),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 180),
                      padding: EdgeInsets.symmetric(horizontal: labels ? 14 : 10, vertical: 9),
                      decoration: BoxDecoration(
                        color: tab == t.id ? (pal.dark ? DasuColors.brandNight : DasuColors.brandLight) : Colors.transparent,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: tab == t.id ? DasuColors.brand.withValues(alpha: .7) : Colors.transparent, width: 2),
                      ),
                      child: Row(children: [
                        DIcon(t.icon, size: 32),
                        if (labels) ...[
                          const SizedBox(width: 16),
                          Text(t.label.toUpperCase(), style: DasuText.button(tab == t.id ? pal.accent : pal.soft).copyWith(fontSize: 15)),
                        ],
                      ]),
                    ),
                  ),
                ),
              ),
          ]),
        ),
      ),
    );
  }

  Widget _topBar() {
    final s = ContentRepo.instance.subject(p.focus);
    return SizedBox(
      height: 58,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: Row(children: [
          InkWell(
            onTap: pickSubject,
            borderRadius: BorderRadius.circular(10),
            child: Padding(padding: const EdgeInsets.all(4), child: DIcon(s?.icon ?? 'subj-physics', size: 34)),
          ),
          const Spacer(),
          StatChip('nav-plan', '${daysToFirstPaper(p, ContentRepo.instance)} days', Dasu.of(context).ink, onTap: () => go('plan'), label: 'Days to the first board paper'),
          StatChip(p.streak > 0 ? 'streak' : 'streak-off', '${p.streak}', p.streak > 0 ? DasuColors.streak : DasuColors.mute, onTap: () => go('quests')),
          StatChip('gem', fmtNum(p.gems), DasuColors.purpleDark, onTap: () => go('shop')),
          StatChip(p.unlimitedHearts ? 'heart-infinite' : 'heart', p.unlimitedHearts ? '' : '${p.hearts}', DasuColors.red, onTap: () => go('shop')),
          Semantics(
            button: true,
            label: 'Profile',
            child: InkResponse(
              onTap: () => go('profile'),
              radius: 26,
              child: Container(
                width: 44,
                height: 44,
                margin: const EdgeInsets.only(left: 4),
                padding: const EdgeInsets.all(3),
                decoration: BoxDecoration(shape: BoxShape.circle, color: DasuColors.brandLight, border: Border.all(color: tab == 'profile' ? DasuColors.brand : Colors.transparent, width: 2)),
                child: SvgPicture.asset('assets/mascot/head.svg'),
              ),
            ),
          ),
        ]),
      ),
    );
  }
}

/// Right-hand panel on wide screens: stats, league, quests and the subject switcher.
class SidePanel extends StatelessWidget {
  final void Function(String) onGo;
  final VoidCallback onPickSubject;
  final String tab;
  const SidePanel({super.key, required this.onGo, required this.onPickSubject, this.tab = ''});
  @override
  Widget build(BuildContext context) {
    final p = Progress.instance;
    final pal = Dasu.of(context);
    final s = ContentRepo.instance.subject(p.focus);
    return ListView(padding: const EdgeInsets.fromLTRB(20, 22, 26, 30), children: [
      Row(children: [
        InkWell(onTap: onPickSubject, borderRadius: BorderRadius.circular(10), child: Padding(padding: const EdgeInsets.all(4), child: DIcon(s?.icon ?? 'subj-physics', size: 34))),
        const Spacer(),
        StatChip(p.streak > 0 ? 'streak' : 'streak-off', '${p.streak}', p.streak > 0 ? DasuColors.streak : DasuColors.mute, onTap: () => onGo('quests')),
        StatChip('gem', fmtNum(p.gems), DasuColors.purpleDark, onTap: () => onGo('shop')),
        StatChip(p.unlimitedHearts ? 'heart-infinite' : 'heart', p.unlimitedHearts ? '' : '${p.hearts}', DasuColors.red, onTap: () => onGo('shop')),
      ]),
      const SizedBox(height: 18),
      // The Plan tab already leads with the countdown.
      if (tab != 'plan') _panel(
        context,
        child: Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('${p.daysToExam} days to boards', style: DasuText.h3(pal.ink)),
              const SizedBox(height: 4),
              Text('ICSE 2027 starts in February. A little every day beats a lot in March.', style: DasuText.body2(pal.soft)),
            ]),
          ),
          const DIcon('target', size: 56),
        ]),
      ),
      _panel(
        context,
        onTap: () => onGo('league'),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [Expanded(child: Text('${p.tier.name} League', style: DasuText.h3(pal.ink))), Text('VIEW', style: DasuText.button(Dasu.of(context).accent).copyWith(fontSize: 13))]),
          const SizedBox(height: 10),
          Row(children: [
            DIcon('league-${p.tier.id}', size: 54),
            const SizedBox(width: 12),
            Expanded(child: Text(p.weekXp == 0 ? 'Finish a lesson to join this week\'s league.' : 'You\'re ranked #${p.leagueRank} with ${p.weekXp} XP this week.', style: DasuText.body2(pal.soft))),
          ]),
        ]),
      ),
      _panel(
        context,
        onTap: () => onGo('quests'),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [Expanded(child: Text('Daily quests', style: DasuText.h3(pal.ink))), Text('VIEW ALL', style: DasuText.button(Dasu.of(context).accent).copyWith(fontSize: 13))]),
          const SizedBox(height: 8),
          for (final q in p.dailyQuests) QuestRow(q: q, compact: true),
        ]),
      ),
      _panel(
        context,
        onTap: () => onGo('ask'),
        child: Row(children: [
          const Mascot(pose: 'wave', size: 70, animate: false),
          const SizedBox(width: 10),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Stuck? Ask Dasu', style: DasuText.h3(pal.ink)),
              const SizedBox(height: 2),
              Text('Your AI tutor explains any ICSE question step by step.', style: DasuText.body2(pal.soft)),
            ]),
          ),
        ]),
      ),
    ]);
  }

  Widget _panel(BuildContext context, {required Widget child, VoidCallback? onTap}) {
    final pal = Dasu.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: pal.line, width: 2)),
          child: child,
        ),
      ),
    );
  }
}


/// Phone tab bar: chunky 3D icons, a raised pill and a label for the active tab.
class _BottomNav extends StatelessWidget {
  final List<_Tab> tabs;
  final String current;
  final ValueChanged<String> onTap;
  const _BottomNav({required this.tabs, required this.current, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    return Container(
      decoration: BoxDecoration(
        color: pal.bg,
        border: Border(top: BorderSide(color: pal.line, width: 2)),
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 74,
          child: Row(children: [
            for (final t in tabs)
              Expanded(
                child: Semantics(
                  button: true,
                  selected: t.id == current,
                  label: t.label,
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () {
                      if (t.id != current) {
                        Sfx.play('tap');
                        Sfx.haptic();
                      }
                      onTap(t.id);
                    },
                    child: _NavItem(tab: t, on: t.id == current),
                  ),
                ),
              ),
          ]),
        ),
      ),
    );
  }
}

class _NavItem extends StatelessWidget {
  final _Tab tab;
  final bool on;
  const _NavItem({required this.tab, required this.on});
  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final fill = pal.dark ? DasuColors.brandNight : DasuColors.brandLight;
    final label = tab.label == 'Ask Dasu' ? 'Dasu' : tab.label;
    return Center(
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOutBack,
        padding: const EdgeInsets.fromLTRB(4, 5, 4, 4),
        margin: const EdgeInsets.symmetric(horizontal: 2),
        decoration: BoxDecoration(
          color: on ? fill : Colors.transparent,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: on ? DasuColors.brand : Colors.transparent, width: 2),
          boxShadow: on ? [BoxShadow(color: DasuColors.brand.withValues(alpha: .55), offset: const Offset(0, 3))] : null,
        ),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          AnimatedScale(
            scale: on ? 1.08 : 1.0,
            duration: const Duration(milliseconds: 260),
            curve: Curves.easeOutBack,
            child: DIcon(tab.icon, size: 30),
          ),
          Padding(
            padding: const EdgeInsets.only(top: 2),
            // Every tab is labelled; long labels scale down instead of clipping.
            child: FittedBox(fit: BoxFit.scaleDown, child: Text(label, maxLines: 1, softWrap: false, style: DasuText.small(on ? Dasu.of(context).accent : pal.soft).copyWith(fontSize: 12, fontWeight: FontWeight.w900, height: 1.1))),
          ),
        ]),
      ),
    );
  }
}
