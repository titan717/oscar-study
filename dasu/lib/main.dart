import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:pdfrx/pdfrx.dart';

import 'data/content.dart';
import 'data/progress.dart';
import 'services/notify.dart';
import 'services/services.dart';
import 'theme.dart';
import 'ui/screens/home.dart';
import 'ui/screens/onboarding.dart';
import 'ui/widgets/widgets.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Future.wait([
    ContentRepo.instance.init(),
    Progress.instance.init(),
    Updater.instance.init(),
  ]);
  unawaited(pdfrxFlutterInitialize().catchError((_) {}));
  unawaited(Notifier.instance.schedulePlan().catchError((_) {}));
  runApp(const DasuApp());
}

class DasuApp extends StatelessWidget {
  const DasuApp({super.key});

  @override
  Widget build(BuildContext context) {
    final p = Progress.instance;
    return ListenableBuilder(
      listenable: p,
      builder: (context, _) => MaterialApp(
        title: 'Dasu',
        debugShowCheckedModeBanner: false,
        navigatorKey: appNavigator,
        theme: buildTheme(Brightness.light),
        darkTheme: buildTheme(Brightness.dark),
        themeMode: switch (p.themeMode) { 'light' => ThemeMode.light, 'dark' => ThemeMode.dark, _ => ThemeMode.system },
        home: const _Root(),
      ),
    );
  }
}

class _Root extends StatefulWidget {
  const _Root();
  @override
  State<_Root> createState() => _RootState();
}

class _RootState extends State<_Root> {
  @override
  Widget build(BuildContext context) {
    final p = Progress.instance;
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 300),
      child: p.onboarded ? const HomeShell(key: ValueKey('home')) : OnboardingScreen(key: const ValueKey('onb'), onDone: () => setState(() {})),
    );
  }
}
