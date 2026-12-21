import 'dart:convert';

import 'package:file_selector/file_selector.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../data/content.dart';
import '../../data/progress.dart';
import '../../engine/planner.dart';
import '../../services/services.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';

class _Turn {
  final String q;
  String a = '';
  String step = '';
  List<Map<String, dynamic>> sources = [];
  String? error;
  bool done = false;
  final List<String> files;
  _Turn(this.q, this.files);
}

/// Ask Oscar: the AI tutor, streamed natively.
class AskScreen extends StatefulWidget {
  final String? prefill;
  final String? context;
  final bool pushed;
  const AskScreen({super.key, this.prefill, this.context, this.pushed = false});

  /// Opens a chat about a question the learner just answered.
  static Future<void> openAbout(BuildContext context, Question q, String? given) {
    final ctx = StringBuffer('The learner is in a Dasu lesson (ICSE Class 10). Question: ${q.q}');
    if (q.options.isNotEmpty) ctx.write('\nOptions: ${q.options.join(' | ')}');
    ctx.write('\nCorrect answer: ${q.answer}');
    if (given != null) ctx.write('\nLearner answered: $given');
    if (q.solution.isNotEmpty) ctx.write('\nBook solution: ${q.solution}');
    return openWith(context, given != null && given != q.answer ? 'Why is my answer wrong? Explain the correct answer step by step.' : 'Explain this question step by step.', about: ctx.toString());
  }

  static Future<void> openWith(BuildContext context, String prefill, {String? about}) {
    return Navigator.of(context).push(MaterialPageRoute(builder: (_) => AskScreen(prefill: prefill, context: about, pushed: true)));
  }

  @override
  State<AskScreen> createState() => _AskScreenState();
}

class _AskScreenState extends State<AskScreen> {
  final ctl = TextEditingController();
  final scroll = ScrollController();
  final turns = <_Turn>[];
  final files = <Map<String, String>>[];
  bool busy = false;

  static const starters = [
    ('nav-plan', 'Look at my progress and tell me what to study this week for the boards'),
    ('subj-physics', 'Explain the lens formula with a solved example'),
    ('subj-mathematics', 'How do I find the maturity value of a recurring deposit?'),
    ('subj-chemistry', 'Why does ammonia turn moist red litmus blue?'),
    ('subj-biology', 'Make me a quick revision table of the endocrine glands'),
    ('subj-history', 'Give me a 4 mark answer on the powers of the President'),
    ('subj-computer', 'Write a Java program to check a Niven number'),
  ];

  @override
  void initState() {
    super.initState();
    if (!widget.pushed) {
      for (final t in Progress.instance.currentChat) {
        turns.add(_Turn(t['q'] ?? '', const [])
          ..a = t['a'] ?? ''
          ..done = true);
      }
      if (turns.isNotEmpty) _toEnd();
    }
    if (widget.prefill != null) {
      ctl.text = widget.prefill!;
      if (widget.context != null) WidgetsBinding.instance.addPostFrameCallback((_) => _send());
    }
  }

  @override
  void dispose() {
    ctl.dispose();
    scroll.dispose();
    super.dispose();
  }

  Future<void> _attach() async {
    final f = await openFile(acceptedTypeGroups: const [
      XTypeGroup(label: 'Photos and PDFs', extensions: ['png', 'jpg', 'jpeg', 'webp', 'pdf', 'txt'])
    ]);
    if (f == null) return;
    final bytes = await f.readAsBytes();
    if (bytes.length > 2000000) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('That file is over 2 MB. Try a smaller photo.')));
      return;
    }
    final ext = f.name.split('.').last.toLowerCase();
    final b64 = base64Encode(bytes);
    setState(() {
      if (ext == 'pdf') {
        files.add({'name': f.name, 'pdf': b64});
      } else if (ext == 'txt') {
        files.add({'name': f.name, 'text': utf8.decode(bytes, allowMalformed: true)});
      } else {
        files.add({'name': f.name, 'image': 'data:image/${ext == 'jpg' ? 'jpeg' : ext};base64,$b64'});
      }
    });
  }

  Future<void> _send([String? text]) async {
    final q = (text ?? ctl.text).trim();
    if ((q.isEmpty && files.isEmpty) || busy) return;
    final t = _Turn(q.isEmpty ? 'Solve the attached question.' : q, files.map((f) => f['name']!).toList());
    final history = <Map<String, String>>[
      for (final x in turns.where((x) => x.done && x.error == null)) ...[
        {'role': 'user', 'content': x.q},
        {'role': 'assistant', 'content': x.a},
      ]
    ];
    final sendFiles = List<Map<String, String>>.from(files);
    setState(() {
      turns.add(t);
      busy = true;
      ctl.clear();
      files.clear();
    });
    Progress.instance.askCount++;
    Progress.instance.save();
    _toEnd();
    final p = Progress.instance;
    await for (final e in Oscar.ask(t.q, history: history, context: widget.context, profile: studentProfile(p, ContentRepo.instance), memory: p.oscarMemory, files: sendFiles)) {
      if (!mounted) return;
      setState(() {
        switch (e.type) {
          case 'token':
            t.a += e.text;
            t.step = '';
          case 'step':
            t.step = e.text;
          case 'sources':
            t.sources = e.items;
          case 'error':
            t.error = e.text;
            t.done = true;
          case 'done':
            t.done = true;
        }
      });
      if (e.type == 'token') _toEnd();
      if (e.type == 'done' || e.type == 'error') break;
    }
    if (t.error == null && t.a.isNotEmpty) p.rememberChat(t.q, t.a);
    if (mounted) setState(() => busy = false);
  }

  void _toEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (scroll.hasClients) scroll.animateTo(scroll.position.maxScrollExtent, duration: const Duration(milliseconds: 200), curve: Curves.easeOut);
    });
  }

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final body = Column(children: [
      if (!widget.pushed) _header(pal),
      Expanded(
        child: turns.isEmpty ? _empty(pal) : ListView.builder(
          controller: scroll,
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
          itemCount: turns.length,
          itemBuilder: (_, i) => Constrained(max: 760, child: _turn(turns[i], pal)),
        ),
      ),
      _composer(pal),
    ]);
    if (!widget.pushed) return body;
    return Scaffold(
      backgroundColor: pal.bg,
      appBar: AppBar(
        backgroundColor: pal.bg,
        surfaceTintColor: Colors.transparent,
        title: Row(children: [const DIcon('oscar', size: 28), const SizedBox(width: 10), Text('Ask Oscar', style: DasuText.h3(pal.ink))]),
      ),
      body: body,
    );
  }

  Widget _header(Dasu pal) {
    final p = Progress.instance;
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 10, 8, 10),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: pal.line, width: 2))),
      child: Row(children: [
        const DIcon('oscar', size: 30),
        const SizedBox(width: 10),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Ask Oscar', style: DasuText.h3(pal.ink).copyWith(fontSize: 17)),
            Text('Knows your progress and remembers ${p.oscarMemory.length} things about you', style: DasuText.small(pal.soft), maxLines: 1, overflow: TextOverflow.ellipsis),
          ]),
        ),
        IconButton(tooltip: 'What Oscar remembers', onPressed: _memorySheet, icon: const DIcon('memory', size: 30)),
        IconButton(
          tooltip: 'New chat',
          onPressed: busy || turns.isEmpty
              ? null
              : () {
                  p.newChat();
                  setState(turns.clear);
                },
          icon: Icon(Icons.add_comment_rounded, color: busy || turns.isEmpty ? pal.line : DasuColors.brand, size: 28),
        ),
      ]),
    );
  }

  void _memorySheet() {
    final p = Progress.instance;
    showModalBottomSheet(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(builder: (ctx, set) {
        final pal = Dasu.of(ctx);
        return SafeArea(
          child: ConstrainedBox(
            constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(ctx).height * .75),
            child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(20, 0, 20, 24), children: [
              Row(children: [
                const DIcon('memory', size: 44),
                const SizedBox(width: 12),
                Expanded(child: Text('What Oscar remembers', style: DasuText.h2(pal.ink))),
              ]),
              const SizedBox(height: 8),
              Text('Oscar also sees your progress: syllabus done, weak topics, days left and today\'s plan. Tell Oscar about yourself, for example "I find circles hard" or "my target is 95%", and it will remember. Everything stays on this device and is sent only with your questions.', style: DasuText.small(pal.soft)),
              const SizedBox(height: 12),
              if (p.oscarMemory.isEmpty) Padding(padding: const EdgeInsets.all(12), child: Text('Nothing yet.', style: DasuText.body2(pal.soft))),
              for (final m in [...p.oscarMemory].reversed)
                Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.fromLTRB(14, 6, 4, 6),
                  decoration: BoxDecoration(color: pal.card, borderRadius: BorderRadius.circular(12), border: Border.all(color: pal.line, width: 2)),
                  child: Row(children: [
                    Expanded(child: Text(m, style: DasuText.body2(pal.ink))),
                    IconButton(
                      tooltip: 'Forget',
                      icon: const Icon(Icons.close_rounded, color: DasuColors.mute),
                      onPressed: () {
                        p.oscarMemory.remove(m);
                        p.save();
                        set(() {});
                        setState(() {});
                      },
                    ),
                  ]),
                ),
              if (p.oscarMemory.isNotEmpty || p.oscarTurns.isNotEmpty)
                TextButton(
                  onPressed: () {
                    p.oscarMemory.clear();
                    p.oscarTurns.clear();
                    p.newChat();
                    turns.clear();
                    set(() {});
                    setState(() {});
                  },
                  child: const Text('FORGET EVERYTHING', style: TextStyle(color: DasuColors.red, fontWeight: FontWeight.w900)),
                ),
            ]),
          ),
        );
      }),
    );
  }

  Widget _empty(Dasu pal) {
    return ListView(padding: const EdgeInsets.all(20), children: [
      Constrained(
        max: 760,
        child: Column(children: [
          const SizedBox(height: 10),
          const Mascot(pose: 'think', size: 130),
          const SizedBox(height: 12),
          Text('Ask Oscar anything', style: DasuText.h1(pal.ink), textAlign: TextAlign.center),
          const SizedBox(height: 6),
          Text('Your ICSE Class 10 tutor. Snap a photo of a question, attach a PDF, or just type. Answers follow the CISCE marking scheme.', style: DasuText.body2(pal.soft), textAlign: TextAlign.center),
          const SizedBox(height: 20),
          Wrap(spacing: 10, runSpacing: 10, alignment: WrapAlignment.center, children: [
            for (final s in starters)
              SizedBox(
                width: 330,
                child: TileCard(
                  onTap: () => _send(s.$2),
                  child: Row(children: [
                    DIcon(s.$1, size: 30),
                    const SizedBox(width: 12),
                    Expanded(child: Text(s.$2, style: DasuText.body2(pal.ink))),
                  ]),
                ),
              ),
          ]),
        ]),
      ),
    ]);
  }

  Widget _turn(_Turn t, Dasu pal) {
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Align(
        alignment: Alignment.centerRight,
        child: Container(
          margin: const EdgeInsets.only(left: 60, bottom: 12),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(color: DasuColors.brand, borderRadius: BorderRadius.circular(18).copyWith(bottomRight: const Radius.circular(4))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
            for (final f in t.files) Text('Attached: $f', style: DasuText.small(Colors.white70)),
            SelectableText(t.q, style: DasuText.body1(Colors.white)),
          ]),
        ),
      ),
      Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const DIcon('oscar', size: 34),
        const SizedBox(width: 10),
        Expanded(
          child: Container(
            margin: const EdgeInsets.only(bottom: 20),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: pal.card, borderRadius: BorderRadius.circular(18).copyWith(topLeft: const Radius.circular(4)), border: Border.all(color: pal.line, width: 2)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              if (t.error != null)
                Row(children: [
                  const DIcon('cross', size: 22),
                  const SizedBox(width: 8),
                  Expanded(child: Text(t.error!, style: DasuText.body2(DasuColors.red))),
                ])
              else if (t.a.isEmpty)
                Row(children: [
                  const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 3, color: DasuColors.teal)),
                  const SizedBox(width: 12),
                  Expanded(child: Text(t.step.isEmpty ? 'Oscar is thinking…' : t.step, style: DasuText.body2(pal.soft))),
                ])
              else
                MarkdownLite(t.a),
              if (t.done && t.sources.isNotEmpty) ...[
                const SizedBox(height: 10),
                Wrap(spacing: 6, runSpacing: 6, children: [
                  for (final s in t.sources.take(6))
                    ActionChip(
                      label: Text('${s['n'] ?? ''} ${(s['title'] ?? s['url'] ?? '').toString()}'.trim(), overflow: TextOverflow.ellipsis, style: DasuText.small(pal.soft)),
                      onPressed: s['url'] == null ? null : () => launchUrl(Uri.parse(s['url'])),
                      backgroundColor: pal.raised,
                      side: BorderSide(color: pal.line),
                    ),
                ]),
              ],
              if (t.done && t.error == null)
                Align(
                  alignment: Alignment.centerRight,
                  child: IconButton(
                    tooltip: 'Copy answer',
                    icon: Icon(Icons.copy_rounded, size: 18, color: pal.soft),
                    onPressed: () => Clipboard.setData(ClipboardData(text: t.a)),
                  ),
                ),
            ]),
          ),
        ),
      ]),
    ]);
  }

  Widget _composer(Dasu pal) {
    return Container(
      decoration: BoxDecoration(color: pal.bg, border: Border(top: BorderSide(color: pal.line, width: 2))),
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
      child: SafeArea(
        top: false,
        child: Constrained(
          max: 760,
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            if (files.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Wrap(spacing: 6, children: [
                  for (final f in files)
                    InputChip(label: Text(f['name']!, style: DasuText.small(pal.ink)), onDeleted: () => setState(() => files.remove(f))),
                ]),
              ),
            Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
              IconButton(tooltip: 'Attach a photo or PDF', onPressed: busy ? null : _attach, icon: Icon(Icons.add_photo_alternate_rounded, color: DasuColors.brand, size: 28)),
              Expanded(
                child: TextField(
                  controller: ctl,
                  minLines: 1,
                  maxLines: 5,
                  textInputAction: TextInputAction.send,
                  onSubmitted: (_) => _send(),
                  style: DasuText.body1(pal.ink),
                  decoration: InputDecoration(
                    hintText: 'Ask about any ICSE Class 10 topic',
                    hintStyle: DasuText.body1(pal.mute),
                    filled: true,
                    fillColor: pal.raised,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: pal.line, width: 2)),
                    focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: DasuColors.brand, width: 2)),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              SizedBox(
                width: 56,
                child: ChunkyButton(
                  label: '',
                  leading: busy
                      ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 3, color: Colors.white))
                      : const Icon(Icons.arrow_upward_rounded, color: Colors.white),
                  color: DasuColors.brand,
                  onTap: busy ? null : () => _send(),
                  height: 50,
                ),
              ),
            ]),
          ]),
        ),
      ),
    );
  }
}

/// Renders the subset of Markdown Oscar produces: headings, lists, bold,
/// code blocks and tables, natively.
class MarkdownLite extends StatelessWidget {
  final String text;
  const MarkdownLite(this.text, {super.key});

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final base = DasuText.body2(pal.ink).copyWith(fontSize: 16, height: 1.5);
    final strong = pal.dark ? Colors.white : Colors.black;
    final out = <Widget>[];
    final lines = text.replaceAll(RegExp(r'\[(\d+)\]'), '').split('\n');
    var inCode = false;
    final code = StringBuffer();
    final table = <List<String>>[];

    void flushTable() {
      if (table.isEmpty) return;
      final rows = table.where((r) => !r.every((c) => RegExp(r'^:?-{2,}:?$').hasMatch(c.trim()))).toList();
      final cols = rows.map((r) => r.length).fold(0, (a, b) => a > b ? a : b);
      out.add(Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Table(
            defaultColumnWidth: const IntrinsicColumnWidth(),
            border: TableBorder.all(color: pal.line, width: 1.5, borderRadius: BorderRadius.circular(8)),
            children: [
              for (var i = 0; i < rows.length; i++)
                TableRow(
                  decoration: i == 0 ? BoxDecoration(color: pal.raised) : null,
                  children: [
                    for (var c = 0; c < cols; c++)
                      Padding(
                        padding: const EdgeInsets.all(8),
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 260),
                          child: Text.rich(TextSpan(style: i == 0 ? base.copyWith(fontWeight: FontWeight.w900) : base, children: RichBody.spans(c < rows[i].length ? rows[i][c].trim() : '', base, strong))),
                        ),
                      ),
                  ],
                ),
            ],
          ),
        ),
      ));
      table.clear();
    }

    for (final raw in lines) {
      final line = raw.trimRight();
      if (line.trimLeft().startsWith('```')) {
        if (inCode) {
          out.add(Container(
            width: double.infinity,
            margin: const EdgeInsets.symmetric(vertical: 6),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: pal.dark ? const Color(0xFF0E171B) : const Color(0xFFF4F6F8), borderRadius: BorderRadius.circular(10), border: Border.all(color: pal.line)),
            child: SelectableText(code.toString().trimRight(), style: TextStyle(fontFamily: 'monospace', fontSize: 14, color: pal.ink, height: 1.4)),
          ));
          code.clear();
        }
        inCode = !inCode;
        continue;
      }
      if (inCode) {
        code.writeln(raw);
        continue;
      }
      if (line.trimLeft().startsWith('|')) {
        table.add(line.trim().replaceAll(RegExp(r'^\||\|$'), '').split('|'));
        continue;
      }
      flushTable();
      if (line.trim().isEmpty) {
        out.add(const SizedBox(height: 6));
        continue;
      }
      final h = RegExp(r'^(#{1,4})\s+(.*)').firstMatch(line);
      if (h != null) {
        out.add(Padding(
          padding: const EdgeInsets.only(top: 8, bottom: 4),
          child: Text(h.group(2)!.replaceAll('**', ''), style: DasuText.h3(pal.ink).copyWith(fontSize: h.group(1)!.length <= 2 ? 19 : 17)),
        ));
        continue;
      }
      final li = RegExp(r'^(\s*)([-*•]|\d+[.)])\s+(.*)').firstMatch(line);
      if (li != null) {
        final indent = li.group(1)!.length * 6.0;
        final mark = RegExp(r'\d').hasMatch(li.group(2)!) ? li.group(2)! : '•';
        out.add(Padding(
          padding: EdgeInsets.only(left: indent, bottom: 3),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            SizedBox(width: 24, child: Text(mark, style: base.copyWith(fontWeight: FontWeight.w900, color: DasuColors.teal))),
            Expanded(child: Text.rich(TextSpan(style: base, children: RichBody.spans(li.group(3)!, base, strong)))),
          ]),
        ));
        continue;
      }
      out.add(Padding(
        padding: const EdgeInsets.only(bottom: 3),
        child: SelectableText.rich(TextSpan(style: base, children: RichBody.spans(line, base, strong))),
      ));
    }
    if (inCode && code.isNotEmpty) out.add(Text(code.toString(), style: TextStyle(fontFamily: 'monospace', color: pal.ink)));
    flushTable();
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: out);
  }
}
