import 'package:flutter_svg/flutter_svg.dart';
import 'package:material_ui/material_ui.dart';

import 'league.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../data/content.dart';
import '../../data/progress.dart';
import '../../services/services.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';
import 'shop.dart';

class _Badge {
  final String id, title, icon, how;
  final int have, need;
  const _Badge(this.id, this.title, this.icon, this.how, this.have, this.need);
  bool get earned => have >= need;
}

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  List<_Badge> _badges(Progress p) => [
        _Badge('streak', 'Wildfire', 'streak', 'Reach a 30 day streak', p.longestStreak, 30),
        _Badge('lessons', 'Scholar', 'nav-learn', 'Finish 50 lessons', p.lessonsDone, 50),
        _Badge('perfect', 'Sharpshooter', 'target', 'Finish 10 lessons with no mistakes', p.perfectLessons, 10),
        _Badge('xp', 'Sage', 'xp', 'Earn 5,000 XP', p.xp, 5000),
        _Badge('combo', 'Unstoppable', 'star', 'Get 20 answers right in a row', p.bestCombo, 20),
        _Badge('papers', 'Examiner', 'nav-papers', 'Open 5 official papers', p.papersOpened.length, 5),
        _Badge('oscar', 'Curious', 'oscar', 'Ask Dasu 10 questions', p.askCount, 10),
        _Badge('league', 'Champion', 'trophy', 'Reach the Diamond league', p.leagueTier, 7),
        _Badge('goal', 'Goal Getter', 'nav-plan', 'Hit your daily goal on 14 days', p.goalDays, 14),
        _Badge('board', 'Board Ready', 'node-trophy', 'Answer 300 board questions right', p.boardCorrect, 300),
        _Badge('notes', 'Bookworm', 'node-book', 'Read the notes of 25 units', p.notesRead.length, 25),
        _Badge('master', 'Grandmaster', 'crown', 'Master 20 units (80%+)', p.unitsMastered, 20),
        _Badge('time', 'Marathoner', 'node-dumbbell', 'Study for 10 hours in total', p.minutesStudied, 600),
        _Badge('ace', 'Ace', 'check', 'Answer 1,000 questions right', p.questionsCorrect, 1000),
      ];

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final p = Progress.instance;
    return ListenableBuilder(
      listenable: Listenable.merge([p, Updater.instance]),
      builder: (context, _) => ListView(padding: const EdgeInsets.fromLTRB(20, 20, 20, 60), children: [
        Constrained(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Container(
                width: 92,
                height: 92,
                decoration: BoxDecoration(color: const Color(0xFFFFE3CC), shape: BoxShape.circle, border: Border.all(color: DasuColors.fur, width: 3)),
                child: const Padding(padding: EdgeInsets.all(6), child: Mascot(pose: 'happy', size: 80, animate: false)),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(p.name.isEmpty ? 'Learner' : p.name, style: DasuText.h1(pal.ink)),
                  Text('ICSE Class 10 · ${p.tier.name} League', style: DasuText.body2(pal.soft)),
                  Text('${p.daysToExam} days to boards', style: DasuText.body2(DasuColors.fur)),
                ]),
              ),
            ]),
            const SectionTitle('Statistics'),
            LayoutBuilder(builder: (context, c) {
              final w = (c.maxWidth - 12) / 2;
              return Wrap(spacing: 12, runSpacing: 12, children: [
                _stat(context, w, 'streak', '${p.streak}', 'Day streak'),
                _stat(context, w, 'xp', fmtNum(p.xp), 'Total XP'),
                _stat(context, w, 'league-${p.tier.id}', p.tier.name, 'League', onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => Scaffold(appBar: AppBar(title: const Text('Leagues')), body: const LeagueScreen())))),
                _stat(context, w, 'target', '${p.accuracy}%', 'Accuracy'),
                _stat(context, w, 'nav-learn', '${p.lessonsDone}', 'Lessons'),
                _stat(context, w, 'crown', '${p.longestStreak}', 'Longest streak'),
              ]);
            }),
            const SectionTitle('Mastery by subject'),
            for (final s in ContentRepo.instance.subjects.where((s) => p.subjects.isEmpty || p.subjects.contains(s.id)))
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Row(children: [
                  DIcon(s.icon, size: 30),
                  const SizedBox(width: 10),
                  SizedBox(width: 110, child: Text(s.short, style: DasuText.body2(pal.ink))),
                  Expanded(child: DasuProgressBar(value: _subjectMastery(p, s), color: s.color, height: 12)),
                  const SizedBox(width: 10),
                  SizedBox(width: 44, child: Text('${(_subjectMastery(p, s) * 100).round()}%', style: DasuText.small(pal.soft), textAlign: TextAlign.right)),
                ]),
              ),
            SectionTitle('Achievements · ${_badges(p).where((b) => b.earned).length}/${_badges(p).length}'),
            TileCard(
              padding: EdgeInsets.zero,
              child: Column(children: [
                for (final b in _badges(p)) ...[
                  Padding(
                    padding: const EdgeInsets.all(14),
                    child: Row(children: [
                      Container(
                        width: 58,
                        height: 58,
                        decoration: BoxDecoration(color: b.earned ? const Color(0xFFFFF4CC) : pal.raised, borderRadius: BorderRadius.circular(14), border: Border.all(color: b.earned ? DasuColors.gold : pal.line, width: 2)),
                        child: Center(child: Opacity(opacity: b.earned ? 1 : .45, child: DIcon(b.icon, size: 36))),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text(b.title, style: DasuText.h3(pal.ink).copyWith(fontSize: 17)),
                          const SizedBox(height: 4),
                          DasuProgressBar(value: (b.have / b.need).clamp(0, 1).toDouble(), color: DasuColors.gold, height: 10),
                          const SizedBox(height: 4),
                          Text(b.earned ? 'Earned' : '${b.how} · ${b.have.clamp(0, b.need)}/${b.need}', style: DasuText.small(pal.soft)),
                        ]),
                      ),
                    ]),
                  ),
                  if (b != _badges(p).last) Divider(height: 1, color: pal.line, thickness: 2),
                ],
              ]),
            ),
            const SectionTitle('Streak calendar'),
            StreakCalendar(progress: p),
            const SectionTitle('Settings'),
            _Settings(),
          ]),
        ),
      ]),
    );
  }

  double _subjectMastery(Progress p, SubjectMeta s) {
    if (s.units.isEmpty) return 0;
    return s.units.map((u) => p.unitMastery(u.id)).fold(0.0, (a, b) => a + b) / s.units.length;
  }

  Widget _stat(BuildContext context, double w, String icon, String value, String label, {VoidCallback? onTap}) {
    final pal = Dasu.of(context);
    return SizedBox(
      width: w,
      child: TileCard(
        onTap: onTap,
        child: Row(children: [
          DIcon(icon, size: 30),
          const SizedBox(width: 10),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(value, style: DasuText.h3(pal.ink), overflow: TextOverflow.ellipsis),
              Text(label, style: DasuText.small(pal.soft)),
            ]),
          ),
        ]),
      ),
    );
  }
}

class _Settings extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final p = Progress.instance;
    final u = Updater.instance;
    void set(VoidCallback f) {
      f();
      p.save();
    }

    Widget group(List<Widget> rows) => Padding(
          padding: const EdgeInsets.only(bottom: 14),
          child: TileCard(
            padding: EdgeInsets.zero,
            child: Column(children: [
              for (var i = 0; i < rows.length; i++) ...[
                rows[i],
                if (i < rows.length - 1) Divider(height: 1, color: pal.line, thickness: 2),
              ]
            ]),
          ),
        );
    TextStyle t = DasuText.body1(pal.ink).copyWith(fontWeight: FontWeight.w800);
    TextStyle s = DasuText.small(pal.soft);

    return Column(children: [
      group([
        ListTile(
          title: Text('Your name', style: t),
          subtitle: Text(p.name.isEmpty ? 'Not set' : p.name, style: s),
          trailing: const Glyph('ui-edit'),
          onTap: () async {
            final c = TextEditingController(text: p.name);
            final v = await showDialog<String>(
              context: context,
              builder: (ctx) => AlertDialog(
                title: const Text('Your name'),
                content: TextField(controller: c, autofocus: true, maxLength: 24),
                actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')), TextButton(onPressed: () => Navigator.pop(ctx, c.text.trim()), child: const Text('Save'))],
              ),
            );
            if (v != null) set(() => p.name = v);
          },
        ),
        ListTile(
          title: Text('Daily goal', style: t),
          subtitle: Text('${p.dailyGoal} XP a day', style: s),
          trailing: DropdownButton<int>(
            value: const [10, 20, 30, 50].contains(p.dailyGoal) ? p.dailyGoal : 30,
            underline: const SizedBox(),
            items: const [DropdownMenuItem(value: 10, child: Text('Casual')), DropdownMenuItem(value: 20, child: Text('Regular')), DropdownMenuItem(value: 30, child: Text('Serious')), DropdownMenuItem(value: 50, child: Text('Intense'))],
            onChanged: (v) => set(() => p.dailyGoal = v ?? 30),
          ),
        ),
        ListTile(
          title: Text('Board exam', style: t),
          subtitle: Text('${p.daysToExam} days to go', style: s),
          trailing: DropdownButton<String>(
            value: const ['2027-02', '2027-03', '2028-02'].contains(p.examMonth) ? p.examMonth : '2027-02',
            underline: const SizedBox(),
            items: const [DropdownMenuItem(value: '2027-02', child: Text('Feb 2027')), DropdownMenuItem(value: '2027-03', child: Text('Mar 2027')), DropdownMenuItem(value: '2028-02', child: Text('Feb 2028'))],
            onChanged: (v) => set(() => p.examMonth = v ?? '2027-02'),
          ),
        ),
        ListTile(
          title: Text('My subjects', style: t),
          subtitle: Text('${p.subjects.length} chosen', style: s),
          trailing: const Glyph('ui-chevron'),
          onTap: () => _pickSubjects(context),
        ),
      ]),
      group([
        ListTile(
          title: Text('Appearance', style: t),
          trailing: SegmentedButton<String>(
            showSelectedIcon: false,
            segments: const [ButtonSegment(value: 'system', label: Text('Auto')), ButtonSegment(value: 'light', label: Text('Light')), ButtonSegment(value: 'dark', label: Text('Dark'))],
            selected: {p.themeMode},
            onSelectionChanged: (v) => set(() {
              p.themeMode = v.first;
              p.themeChosen = true;
            }),
          ),
        ),
        SwitchListTile(title: Text('Sound effects', style: t), value: p.sound, activeThumbColor: DasuColors.green, onChanged: (v) => set(() => p.sound = v)),
        SwitchListTile(title: Text('Vibration', style: t), value: p.haptics, activeThumbColor: DasuColors.green, onChanged: (v) => set(() => p.haptics = v)),
      ]),
      group([
        SwitchListTile(
          title: Text('Automatic updates', style: t),
          subtitle: Text('New versions and lessons download in the background. You choose when to restart.', style: s),
          value: p.autoUpdate,
          activeThumbColor: DasuColors.green,
          onChanged: (v) => set(() => p.autoUpdate = v),
        ),
        ListTile(
          title: Text('Check for updates', style: t),
          subtitle: Text(u.status ?? (u.ready != null ? 'Version ${u.available?.version} downloaded · tap Install' : u.downloading ? 'Downloading v${u.available?.version} in the background · ${((u.progress ?? 0) * 100).round()}%' : u.available != null ? 'Version ${u.available!.version} is available' : 'Dasu v${u.current} · lessons v${ContentRepo.instance.version}'), style: s),
          trailing: u.available != null
              ? FilledButton(onPressed: u.install, style: FilledButton.styleFrom(backgroundColor: DasuColors.green), child: Text(u.ready != null ? 'Install' : 'Update'))
              : const Glyph('ui-refresh'),
          onTap: () => u.check(silent: false).then((_) => p.autoUpdate ? u.downloadInBackground() : null),
        ),
        if (u.progress != null) Padding(padding: const EdgeInsets.all(14), child: DasuProgressBar(value: u.progress!, color: DasuColors.brand, height: 10)),
      ]),
      group([
        ListTile(
          title: Text('About Dasu', style: t),
          subtitle: Text('Made for ICSE Class 10. Answers powered by Oscar AI.', style: s),
          onTap: () => showAboutDialog(
            context: context,
            applicationName: 'Dasu',
            applicationVersion: 'v${u.current}',
            applicationIcon: SvgPicture.asset('assets/brand/icon-rounded.svg', width: 56),
            children: const [Text('Dasu turns the ICSE Class 10 syllabus into short, gamified lessons. Official CISCE specimen papers are included for practice. Dasu, your AI tutor (powered by Oscar), answers questions with the CISCE marking scheme in mind.')],
          ),
        ),
        ListTile(
          title: Text('Website and source code', style: t),
          trailing: const Glyph('ui-external'),
          onTap: () => launchUrl(Uri.parse('https://github.com/$repoSlug'), mode: LaunchMode.externalApplication),
        ),
        ListTile(
          title: Text('Reset progress', style: t.copyWith(color: DasuColors.red)),
          onTap: () async {
            final ok = await showDialog<bool>(
              context: context,
              builder: (ctx) => AlertDialog(
                title: const Text('Reset all progress?'),
                content: const Text('Your XP, streak, gems and lesson history will be erased. This cannot be undone.'),
                actions: [TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')), TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Reset', style: TextStyle(color: DasuColors.red)))],
              ),
            );
            if (ok == true) await p.reset();
          },
        ),
      ]),
    ]);
  }

  void _pickSubjects(BuildContext context) {
    final p = Progress.instance;
    final chosen = {...p.subjects};
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setS) {
          final pal = Dasu.of(ctx);
          return SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('My subjects', style: DasuText.h2(pal.ink)),
                const SizedBox(height: 10),
                Flexible(
                  child: ListView(shrinkWrap: true, children: [
                    for (final s in ContentRepo.instance.subjects)
                      CheckboxListTile(
                        value: chosen.contains(s.id),
                        secondary: DIcon(s.icon, size: 30),
                        title: Text(s.name, style: DasuText.body1(pal.ink)),
                        subtitle: s.optional ? Text('Group ${s.group == 'g3' ? 'III' : 'II'} elective', style: DasuText.small(pal.soft)) : null,
                        onChanged: (v) => setS(() => v == true ? chosen.add(s.id) : chosen.remove(s.id)),
                      ),
                  ]),
                ),
                const SizedBox(height: 10),
                ChunkyButton(
                  label: 'SAVE',
                  onTap: chosen.isEmpty
                      ? null
                      : () {
                          p.subjects = chosen.toList();
                          if (!p.subjects.contains(p.focus)) p.focus = p.subjects.first;
                          p.save();
                          Navigator.pop(ctx);
                        },
                ),
              ]),
            ),
          );
        },
      ),
    );
  }
}
