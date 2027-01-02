import ExpoModulesCore
import StoreKit

/// El plan de Triggui, con la App Store (C1164, 2 de enero de 2027): uno solo, que se renueva cada mes. StoreKit 2 revisa en el teléfono la firma de cada compra, y aquí solo se cree lo que viene firmado por Apple.
/// Lo que pase en la tienda nunca cierra la app ni la detiene: si algo falla, contesta que no sabe, y la página no cobra.
public class ComprasModule: Module {
  private var escucha: Task<Void, Never>?

  public func definition() -> ModuleDefinition {
    Name("TrigguiCompras")
    Events("cambio")

    // Lo que pasa fuera de la app también llega: una compra que aprobó un papá, una renovación, un reembolso
    OnCreate {
      self.escucha = Task.detached(priority: .background) { [weak self] in
        for await resultado in StoreKit.Transaction.updates {
          if case .verified(let compra) = resultado {
            await compra.finish()
            self?.sendEvent("cambio", [:])
          }
        }
      }
    }
    OnDestroy { self.escucha?.cancel() }

    // Cuánto cuesta, como lo dice la tienda: en su moneda y con sus signos. Sin plan en la tienda, o sin internet: nada
    AsyncFunction("precio") { (plan: String) async -> [String: Any]? in
      guard let producto = try? await Product.products(for: [plan]).first else { return nil }
      return ["precio": producto.displayPrice, "valor": NSDecimalNumber(decimal: producto.price).doubleValue]
    }

    AsyncFunction("miembro") { (plan: String) async -> [String: Any] in await Self.miembro(plan) }

    AsyncFunction("compra") { (plan: String) async -> String in
      do {
        guard let producto = try await Product.products(for: [plan]).first else { return "no_hay" }
        switch try await producto.purchase() {
        case .success(let resultado):
          guard case .verified(let compra) = resultado else { return "sin_firma" }
          await compra.finish()
          return "comprada"
        case .userCancelled: return "cancelada"
        case .pending: return "pendiente"
        @unknown default: return "error"
        }
      } catch { return "error" }
    }

    // «Ya soy miembro», en un teléfono nuevo: la App Store vuelve a decir qué tiene esta cuenta
    AsyncFunction("restaura") { (plan: String) async -> [String: Any] in
      try? await AppStore.sync()
      return await Self.miembro(plan)
    }
  }

  private static func miembro(_ plan: String) async -> [String: Any] {
    for await resultado in StoreKit.Transaction.currentEntitlements {
      guard case .verified(let compra) = resultado, compra.productID == plan, compra.revocationDate == nil else { continue }
      return ["si": true, "hasta": (compra.expirationDate?.timeIntervalSince1970 ?? 0) * 1000, "firma": resultado.jwsRepresentation]
    }
    return ["si": false]
  }
}
