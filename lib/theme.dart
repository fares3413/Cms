import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Identité visuelle « carnet de dégustation » :
/// porcelaine froide, encre de torréfaction, cerise de caféier, feuille de théier.
abstract final class Palette {
  static const porcelaine = Color(0xFFEEF0EB);
  static const torrefie = Color(0xFF2E211C);
  static const cerise = Color(0xFFA3243B);
  static const theier = Color(0xFF3F5E45);
  static const grainVert = Color(0xFFDCE2CF);
  static const papier = Color(0xFFF8F9F6);

  static const nuit = Color(0xFF1C1613);
  static const nuitSurface = Color(0xFF29201C);
  static const laitChaud = Color(0xFFEDE6E1);
  static const ceriseClaire = Color(0xFFE5768A);
  static const theierClair = Color(0xFF9CC2A3);
}

ThemeData buildTheme(Brightness brightness) {
  final dark = brightness == Brightness.dark;
  final scheme = ColorScheme(
    brightness: brightness,
    primary: dark ? Palette.ceriseClaire : Palette.cerise,
    onPrimary: dark ? Palette.nuit : Colors.white,
    secondary: dark ? Palette.theierClair : Palette.theier,
    onSecondary: dark ? Palette.nuit : Colors.white,
    tertiary: dark ? Palette.theierClair : Palette.theier,
    onTertiary: dark ? Palette.nuit : Colors.white,
    error: dark ? Palette.ceriseClaire : Palette.cerise,
    onError: dark ? Palette.nuit : Colors.white,
    surface: dark ? Palette.nuit : Palette.porcelaine,
    onSurface: dark ? Palette.laitChaud : Palette.torrefie,
    onSurfaceVariant:
        dark ? const Color(0xFFB9ADA6) : const Color(0xFF6B5D56),
    surfaceContainerLowest: dark ? Palette.nuit : Palette.papier,
    surfaceContainerLow: dark ? Palette.nuitSurface : Palette.papier,
    surfaceContainer: dark ? Palette.nuitSurface : const Color(0xFFE5E9DE),
    surfaceContainerHigh: dark ? const Color(0xFF332924) : Palette.grainVert,
    surfaceContainerHighest:
        dark ? const Color(0xFF3B302A) : const Color(0xFFD3DAC4),
    outline: dark ? const Color(0xFF5E504A) : const Color(0xFFB7B9AE),
    outlineVariant: dark ? const Color(0xFF41352F) : const Color(0xFFD6D9CF),
    primaryContainer: dark ? const Color(0xFF5A1624) : const Color(0xFFF3D9DE),
    onPrimaryContainer: dark ? Palette.laitChaud : const Color(0xFF4A0E1B),
    secondaryContainer:
        dark ? const Color(0xFF2C4331) : Palette.grainVert,
    onSecondaryContainer: dark ? Palette.laitChaud : Palette.torrefie,
  );

  final body = ThemeData(brightness: brightness).textTheme.apply(
        fontFamily: GoogleFonts.instrumentSans().fontFamily,
        bodyColor: scheme.onSurface,
        displayColor: scheme.onSurface,
      );
  TextStyle serif(TextStyle? base, double size, {double height = 1.15}) =>
      GoogleFonts.youngSerif(
        textStyle: base,
        fontSize: size,
        height: height,
        color: scheme.onSurface,
      );

  // Échelle typographique (rapport ≈ 1,25) : 13 · 15 · 18 · 22 · 28 · 36.
  final text = body.copyWith(
    displaySmall: serif(body.displaySmall, 36, height: 1.05),
    headlineMedium: serif(body.headlineMedium, 28, height: 1.1),
    headlineSmall: serif(body.headlineSmall, 22),
    titleLarge: serif(body.titleLarge, 18, height: 1.2),
    titleMedium: body.titleMedium
        ?.copyWith(fontSize: 15, fontWeight: FontWeight.w600),
    titleSmall: body.titleSmall
        ?.copyWith(fontSize: 13, fontWeight: FontWeight.w600),
    bodyLarge: body.bodyLarge?.copyWith(fontSize: 16, height: 1.5),
    bodyMedium: body.bodyMedium?.copyWith(fontSize: 14, height: 1.45),
    bodySmall: body.bodySmall?.copyWith(
      fontSize: 13,
      height: 1.4,
      color: scheme.onSurfaceVariant,
    ),
    labelLarge: body.labelLarge
        ?.copyWith(fontSize: 15, fontWeight: FontWeight.w600),
  );

  const radius = BorderRadius.all(Radius.circular(6));
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    textTheme: text,
    scaffoldBackgroundColor: scheme.surface,
    splashFactory: InkSparkle.splashFactory,
    appBarTheme: AppBarTheme(
      backgroundColor: scheme.surface,
      foregroundColor: scheme.onSurface,
      surfaceTintColor: Colors.transparent,
      scrolledUnderElevation: 0,
      centerTitle: false,
      titleTextStyle: serif(body.titleLarge, 20),
    ),
    dividerTheme: DividerThemeData(color: scheme.outlineVariant, space: 1),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(52),
        shape: const RoundedRectangleBorder(borderRadius: radius),
        textStyle: text.labelLarge,
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: scheme.onSurface,
        side: BorderSide(color: scheme.onSurface),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
        shape: const RoundedRectangleBorder(borderRadius: radius),
        textStyle: text.labelLarge,
      ),
    ),
    chipTheme: ChipThemeData(
      shape: const RoundedRectangleBorder(borderRadius: radius),
      side: BorderSide(color: scheme.outline),
      selectedColor: scheme.onSurface,
      secondarySelectedColor: scheme.onSurface,
      labelStyle: text.bodyMedium,
      secondaryLabelStyle: text.bodyMedium?.copyWith(color: scheme.surface),
      checkmarkColor: scheme.surface,
      showCheckmark: false,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: scheme.surfaceContainerLowest,
      border: OutlineInputBorder(
        borderRadius: radius,
        borderSide: BorderSide(color: scheme.outline),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: radius,
        borderSide: BorderSide(color: scheme.outline),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: radius,
        borderSide: BorderSide(color: scheme.onSurface, width: 1.6),
      ),
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: scheme.onSurface,
      contentTextStyle: text.bodyMedium?.copyWith(color: scheme.surface),
      actionTextColor: dark ? Palette.cerise : Palette.ceriseClaire,
      shape: const RoundedRectangleBorder(borderRadius: radius),
    ),
    progressIndicatorTheme: ProgressIndicatorThemeData(
      color: scheme.primary,
      linearTrackColor: scheme.surfaceContainerHigh,
    ),
    badgeTheme: BadgeThemeData(
      backgroundColor: scheme.primary,
      textColor: scheme.onPrimary,
    ),
  );
}
