import ExpoModulesCore
import UIKit

/// El nombre con que abre la app es uno solo, el de la pantalla de arranque del iPhone: no se cambia por otro igual. Se queda, y App.js le pide dos cosas: que su fondo se vuelva
/// transparente, para que se vea el subrayado que se dibuja debajo, y que se desvanezca cuando la página ya está (2 de enero de 2027). Que no se quite solo antes de tiempo lo cuida AtajosAppDelegate.
public class AtajosModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Atajos")

    // Contesta si había nombre que dejar: al volver a pedir la página ya no lo hay, y App.js pone el suyo
    AsyncFunction("destapa") { () -> Bool in
      guard let tapa = Arranque.tapa else { return false }
      tapa.backgroundColor = .clear
      return true
    }.runOnQueue(.main)

    AsyncFunction("despide") { (milisegundos: Double) in
      guard let tapa = Arranque.tapa else { return }
      UIView.animate(withDuration: milisegundos / 1000, delay: 0, options: [.curveEaseOut]) { tapa.alpha = 0 }
    }.runOnQueue(.main)
  }
}

/// Lo que pone expo-splash-screen encima de lo que dibuja React: una vista con la imagen del nombre
enum Arranque {
  static weak var raiz: UIView?
  static var tapa: UIView? {
    raiz?.subviews.last(where: { vista in vista.subviews.contains(where: { $0 is UIImageView }) })
  }
}
