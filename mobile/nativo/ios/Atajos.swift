import AppIntents
import Foundation

/// «Ábreme un libro», sin abrir la app primero: se le dice a Siri, sale en la búsqueda del iPhone y se le puede poner al botón de acción. Nadie tiene que configurarlo.
/// Deja dicho qué abrir; App.js lo lee al empezar o, si la app ya estaba abierta, en ese momento (Settings). Las frases y los nombres en cada idioma: es.lproj y en.lproj.
@available(iOS 16.0, *)
struct AbremeUnLibro: AppIntent {
  static var title: LocalizedStringResource = "Ábreme un libro"
  static var description = IntentDescription("Triggui abre un libro que todavía no has abierto, en su primera página.")
  static var openAppWhenRun: Bool = true

  @MainActor
  func perform() async throws -> some IntentResult {
    UserDefaults.standard.set("triggui:///?abre=uno&utm_source=app&utm_medium=siri&utm_campaign=atajo", forKey: "triggui_abre")
    return .result()
  }
}

@available(iOS 16.0, *)
struct AtajosDeTriggui: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: AbremeUnLibro(),
      phrases: [
        "Ábreme un libro en \(.applicationName)",
        "Ábreme un libro con \(.applicationName)",
        "Abre un libro en \(.applicationName)",
        "Dame un libro en \(.applicationName)"
      ],
      shortTitle: "Ábreme un libro",
      systemImageName: "book"
    )
  }
}
