package com.triggui.compras

import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClient.BillingResponseCode
import com.android.billingclient.api.BillingClient.ProductType
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.concurrent.atomic.AtomicBoolean

/**
 * El plan de Triggui, con Google Play (C1164, 2 de enero de 2027): uno solo, que se renueva cada mes.
 * Lo que pase en la tienda nunca cierra la app ni la detiene: si algo falla, contesta que no sabe, y la página no cobra.
 * Una compra se confirma (acknowledge) en cuanto llega: si no, Google la devuelve a los tres días.
 */
class ComprasModule : Module() {
  private var cliente: BillingClient? = null
  private var esperando: Promise? = null

  override fun definition() = ModuleDefinition {
    Name("TrigguiCompras")
    Events("cambio")

    // Cuánto cuesta, como lo dice la tienda: en su moneda y con sus signos. Sin plan en la tienda, o sin Google Play: nada
    AsyncFunction("precio") { plan: String, promesa: Promise ->
      val di = unaVez { promesa.resolve(it) }
      conTienda({ di(null) }) { tienda ->
        detalle(tienda, plan) { d ->
          val fase = oferta(d)?.pricingPhases?.pricingPhaseList?.lastOrNull()
          di(if (fase == null) null else mapOf("precio" to fase.formattedPrice, "valor" to fase.priceAmountMicros / 1_000_000.0))
        }
      }
    }

    AsyncFunction("miembro") { plan: String, promesa: Promise -> miembro(plan, unaVez { promesa.resolve(it) }) }

    // «Ya soy miembro», en un teléfono nuevo: Google Play dice qué tiene esta cuenta
    AsyncFunction("restaura") { plan: String, promesa: Promise -> miembro(plan, unaVez { promesa.resolve(it) }) }

    AsyncFunction("compra") { plan: String, promesa: Promise ->
      val di = unaVez { promesa.resolve(it) }
      conTienda({ di("error") }) { tienda ->
        detalle(tienda, plan) { d ->
          val ficha = oferta(d)?.offerToken
          val pantalla = appContext.currentActivity
          if (d == null || ficha == null) di("no_hay")
          else if (pantalla == null) di("error")
          else {
            esperando?.resolve("cancelada")
            esperando = promesa
            val pedido = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d).setOfferToken(ficha).build()
            pantalla.runOnUiThread {
              val abrio = tienda.launchBillingFlow(pantalla, BillingFlowParams.newBuilder().setProductDetailsParamsList(listOf(pedido)).build())
              if (abrio.responseCode != BillingResponseCode.OK) contesta(if (abrio.responseCode == BillingResponseCode.ITEM_ALREADY_OWNED) "comprada" else "error")
            }
          }
        }
      }
    }.runOnQueue(Queues.MAIN)

    OnDestroy {
      cliente?.endConnection()
      cliente = null
    }
  }

  /** La compra terminó: la que se pidió aquí, o una que se aprobó después (un pago en efectivo, un papá). */
  private val llega = PurchasesUpdatedListener { r: BillingResult, compras: List<Purchase>? ->
    when (r.responseCode) {
      BillingResponseCode.OK -> {
        val pagada = compras?.firstOrNull { it.purchaseState == Purchase.PurchaseState.PURCHASED }
        if (pagada != null) confirma(pagada) { contesta("comprada") } else contesta("pendiente")
      }
      BillingResponseCode.USER_CANCELED -> contesta("cancelada")
      BillingResponseCode.ITEM_ALREADY_OWNED -> contesta("comprada")
      else -> contesta("error")
    }
  }

  private fun contesta(que: String) {
    val quien = esperando
    esperando = null
    if (quien != null) quien.resolve(que) else if (que == "comprada") sendEvent("cambio", mapOf<String, Any>())
  }

  private fun confirma(compra: Purchase, sigue: () -> Unit) {
    val tienda = cliente
    if (compra.isAcknowledged || tienda == null) { sigue(); return }
    tienda.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(compra.purchaseToken).build()) { sigue() }   // si no se pudo, la próxima vez que abra se intenta otra vez
  }

  private fun miembro(plan: String, di: (Any?) -> Unit) {
    conTienda({ di(null) }) { tienda ->
      tienda.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(ProductType.SUBS).build()) { r, compras ->
        if (r.responseCode != BillingResponseCode.OK) di(null)
        else {
          val suya = compras.firstOrNull { it.products.contains(plan) && it.purchaseState == Purchase.PurchaseState.PURCHASED }
          if (suya == null) di(mapOf("si" to false))
          else confirma(suya) { di(mapOf("si" to true, "hasta" to 0, "firma" to suya.signature, "datos" to suya.originalJson)) }
        }
      }
    }
  }

  private fun detalle(tienda: BillingClient, plan: String, sigue: (ProductDetails?) -> Unit) {
    val cual = QueryProductDetailsParams.Product.newBuilder().setProductId(plan).setProductType(ProductType.SUBS).build()
    tienda.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(listOf(cual)).build()) { r, lista ->
      sigue(if (r.responseCode == BillingResponseCode.OK) lista.productDetailsList.firstOrNull() else null)
    }
  }

  /** El plan, sin promociones: el precio de siempre. */
  private fun oferta(d: ProductDetails?) = d?.subscriptionOfferDetails?.let { l -> l.firstOrNull { it.offerId == null } ?: l.firstOrNull() }

  /** Con Google Play conectado; si no hay, o no se deja, `no`. Se conecta una vez y se vuelve a conectar sola. */
  private fun conTienda(no: () -> Unit, si: (BillingClient) -> Unit) {
    val contexto = appContext.reactContext ?: return no()
    val tienda = cliente ?: BillingClient.newBuilder(contexto).setListener(llega)
      .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()).enableAutoServiceReconnection().build().also { cliente = it }
    if (tienda.isReady) return si(tienda)
    val ya = AtomicBoolean(false)
    try {
      tienda.startConnection(object : BillingClientStateListener {
        override fun onBillingSetupFinished(r: BillingResult) { if (ya.compareAndSet(false, true)) { if (r.responseCode == BillingResponseCode.OK) si(tienda) else no() } }
        override fun onBillingServiceDisconnected() { if (ya.compareAndSet(false, true)) no() }
      })
    } catch (e: Exception) { if (ya.compareAndSet(false, true)) no() }
  }

  /** Una promesa se contesta una vez: la tienda a veces avisa dos. */
  private fun unaVez(di: (Any?) -> Unit): (Any?) -> Unit { val ya = AtomicBoolean(false); return { x -> if (ya.compareAndSet(false, true)) di(x) } }
}
