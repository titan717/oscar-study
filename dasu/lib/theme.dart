import 'package:material_ui/material_ui.dart';

/// Dasu design tokens. Bright, flat, chunky: 2px borders, 4px "lip" shadows,
/// rounded corners and heavy rounded type, in the spirit of Duolingo.
class DasuColors {
  // Brand: the violet of the app icon. Used for every interactive and brand
  // moment (primary buttons, selection, links, active tab) so the app and its
  // logo read as one identity. Green is kept for "correct", orange for Dasu.
  static const brand = Color(0xFF6C4DF5);
  static const brandDark = Color(0xFF5236D6);
  static const brandLight = Color(0xFFEEE9FF);
  static const brandNight = Color(0xFF2B2452);
  static const fur = Color(0xFFFF8A2A);
  static const furDark = Color(0xFFE5701A);
  static const teal = Color(0xFF14B8A6);
  static const tealDark = Color(0xFF0B8F82);
  static const gold = Color(0xFFFFC800);
  static const goldDark = Color(0xFFE5A800);
  static const green = Color(0xFF58CC02);
  static const greenDark = Color(0xFF58A700);
  static const greenLight = Color(0xFFD7FFB8);
  static const red = Color(0xFFFF4B4B);
  static const redDark = Color(0xFFEA2B2B);
  static const redLight = Color(0xFFFFDFE0);
  static const sky = Color(0xFF1CB0F6);
  static const skyDark = Color(0xFF1899D6);
  static const skyLight = Color(0xFFDDF4FF);
  static const purple = Color(0xFFCE82FF);
  static const purpleDark = Color(0xFFA560E8);
  static const streak = Color(0xFFFF9600);
  static const ink = Color(0xFF3C3C3C);
  static const inkSoft = Color(0xFF777777);
  static const mute = Color(0xFFAFAFAF);
  static const line = Color(0xFFE5E5E5);
  static const snow = Color(0xFFF7F7F7);
  static const white = Color(0xFFFFFFFF);

  // Dark mode surfaces.
  static const night = Color(0xFF15132A);
  static const nightCard = Color(0xFF221F3D);
  static const nightLine = Color(0xFF3A3560);
  static const nightInk = Color(0xFFF1F7FB);
  static const nightSoft = Color(0xFFA9A4C8);

  static Color darken(Color c, [double amount = .16]) {
    final h = HSLColor.fromColor(c);
    return h.withLightness((h.lightness - amount).clamp(0.0, 1.0)).toColor();
  }

  static Color lighten(Color c, [double amount = .36]) {
    final h = HSLColor.fromColor(c);
    return h.withLightness((h.lightness + amount).clamp(0.0, .97)).toColor();
  }

  static Color hex(String s) {
    var h = s.replaceAll('#', '');
    if (h.length == 6) h = 'FF$h';
    return Color(int.tryParse(h, radix: 16) ?? 0xFF1CB0F6);
  }
}

/// Theme-aware palette helper: `Dasu.of(context).ink`.
class Dasu {
  final bool dark;
  const Dasu(this.dark);
  static Dasu of(BuildContext c) => Dasu(Theme.of(c).brightness == Brightness.dark);
  Color get bg => dark ? DasuColors.night : DasuColors.white;
  Color get card => dark ? DasuColors.nightCard : DasuColors.white;
  Color get raised => dark ? DasuColors.nightCard : DasuColors.snow;
  Color get line => dark ? DasuColors.nightLine : DasuColors.line;
  Color get ink => dark ? DasuColors.nightInk : DasuColors.ink;
  Color get soft => dark ? DasuColors.nightSoft : DasuColors.inkSoft;
  Color get mute => dark ? DasuColors.nightLine : DasuColors.mute;
  Color get locked => dark ? const Color(0xFF3A3560) : const Color(0xFFE5E5E5);
  /// Brand colour for text and icons, lightened in dark mode for contrast.
  Color get accent => dark ? const Color(0xFFB3A4FF) : DasuColors.brandDark;
  Color get lockedLip => dark ? const Color(0xFF2A2648) : const Color(0xFFCECECE);
}

class DasuText {
  static const display = 'Baloo';
  static const body = 'Nunito';
  static TextStyle h1(Color c) => TextStyle(fontFamily: display, fontWeight: FontWeight.w800, fontSize: 30, height: 1.1, color: c);
  static TextStyle h2(Color c) => TextStyle(fontFamily: display, fontWeight: FontWeight.w800, fontSize: 24, height: 1.15, color: c);
  static TextStyle h3(Color c) => TextStyle(fontFamily: body, fontWeight: FontWeight.w900, fontSize: 19, height: 1.2, color: c);
  static TextStyle body1(Color c) => TextStyle(fontFamily: body, fontWeight: FontWeight.w700, fontSize: 17, height: 1.45, color: c);
  static TextStyle body2(Color c) => TextStyle(fontFamily: body, fontWeight: FontWeight.w700, fontSize: 15, height: 1.4, color: c);
  static TextStyle small(Color c) => TextStyle(fontFamily: body, fontWeight: FontWeight.w700, fontSize: 13, height: 1.3, color: c);
  static TextStyle button(Color c) => TextStyle(fontFamily: body, fontWeight: FontWeight.w900, fontSize: 16, letterSpacing: .8, color: c);
  static TextStyle stat(Color c) => TextStyle(fontFamily: body, fontWeight: FontWeight.w900, fontSize: 16, color: c);
}

ThemeData buildTheme(Brightness b) {
  final dark = b == Brightness.dark;
  final p = Dasu(dark);
  final base = ThemeData(
    brightness: b,
    useMaterial3: true,
    fontFamily: DasuText.body,
    scaffoldBackgroundColor: p.bg,
    colorScheme: ColorScheme.fromSeed(seedColor: DasuColors.brand, brightness: b, surface: p.bg),
    splashFactory: NoSplash.splashFactory,
    highlightColor: Colors.transparent,
    hoverColor: dark ? Colors.white10 : const Color(0x0A000000),
  );
  return base.copyWith(
    textTheme: base.textTheme.apply(fontFamily: DasuText.body, bodyColor: p.ink, displayColor: p.ink),
    dividerColor: p.line,
    appBarTheme: AppBarTheme(backgroundColor: p.bg, foregroundColor: p.ink, elevation: 0, scrolledUnderElevation: 0, centerTitle: true),
    pageTransitionsTheme: const PageTransitionsTheme(builders: {
      TargetPlatform.android: FadeForwardsPageTransitionsBuilder(),
      TargetPlatform.linux: FadeForwardsPageTransitionsBuilder(),
      TargetPlatform.windows: FadeForwardsPageTransitionsBuilder(),
      TargetPlatform.macOS: FadeForwardsPageTransitionsBuilder(),
      TargetPlatform.iOS: FadeForwardsPageTransitionsBuilder(),
    }),
  );
}
