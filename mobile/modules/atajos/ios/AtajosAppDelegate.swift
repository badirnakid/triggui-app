import ExpoModulesCore
import ExpoSplashScreen
import UIKit

/// Lo que sale al dejar el dedo en el ícono (UIApplicationShortcutItems, en app.json). Deja dicho qué abrir, en el mismo lugar que Siri (nativo/ios/Atajos.swift), y App.js lo lee.
public class AtajosAppDelegate: ExpoAppDelegateSubscriber {
  private var yaFue = false

  /// Detrás de todo, el mismo negro de la presentación (NOCHE, en App.js). De fábrica es blanco, y si al abrir se asoma un instante es un destello: pasó en iOS 26 (2 de enero de 2027).
  public func customizeRootView(_ rootView: UIView) {
    rootView.backgroundColor = UIColor(red: 5 / 255, green: 5 / 255, blue: 7 / 255, alpha: 1)
    Arranque.raiz = rootView
    // El nombre del teléfono no se quita solo: se queda hasta que App.js lo despida. App.js también lo pide, pero su aviso se forma detrás de lo que otras bibliotecas le preguntan al teléfono al abrir (los avisos leen el llavero),
    // y cuando eso tardaba, el nombre ya se había ido: de ahí el destello, y que se apagara un instante en uno de cada seis arranques (2 de enero de 2027).
    SplashScreenManager.shared.preventAutoHideCalled = true
  }

  public func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
    if let atajo = launchOptions?[.shortcutItem] as? UIApplicationShortcutItem { yaFue = deja(atajo) }
    return true
  }

  public func application(_ application: UIApplication, performActionFor shortcutItem: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
    // Con la app cerrada, el iPhone avisa dos veces: al abrirla y otra vez aquí
    if yaFue { yaFue = false; completionHandler(true); return }
    completionHandler(deja(shortcutItem))
  }

  private func deja(_ atajo: UIApplicationShortcutItem) -> Bool {
    guard let liga = atajo.userInfo?["u"] as? String else { return false }
    UserDefaults.standard.set(liga, forKey: "triggui_abre")
    return true
  }
}
