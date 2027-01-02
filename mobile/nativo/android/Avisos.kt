package com.triggui.app

import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import expo.modules.notifications.notifications.model.NotificationAction
import expo.modules.notifications.notifications.model.NotificationBehaviorRecord
import expo.modules.notifications.service.NotificationsService
import expo.modules.notifications.service.delegates.ExpoPresentationDelegate
import expo.modules.notifications.service.interfaces.PresentationDelegate
import java.io.File
import kotlin.concurrent.thread
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import expo.modules.notifications.notifications.model.Notification as Aviso

/**
 * El aviso, en Android, trae el libro adentro (2 de enero de 2027). Cerrado: su primera línea y su dibujito. Abierto: la página, con su color y su letra, y un botón que pasa la que sigue ahí mismo, sin abrir la app, hasta la portada.
 * Al tocarlo, la app abre en la página que se está viendo. expo-notifications programa y entrega; aquí solo se viste. Si algo falta (una imagen, un dato), sale como siempre: con su texto.
 * Lo pone plugins/conAtajos.js, con más prioridad que el de la biblioteca: es el que recibe los avisos.
 */
class Avisos : NotificationsService() {
  override fun getPresentationDelegate(context: Context): PresentationDelegate = Presenta(context)

  override fun onReceive(context: Context, intent: Intent?) {
    if (intent?.action != PASA) { super.onReceive(context, intent); return }
    val espera = goAsync()
    thread { try { Presenta(context).pasa(intent.getStringExtra("cual") ?: "", intent.getIntExtra("hoja", 0)) } catch (e: Exception) { Log.w("Triggui", "no se pasó la página", e) } finally { espera.finish() } }
  }

  companion object { const val PASA = "com.triggui.app.PASA" }
}

/** Con el que la biblioteca pone los suyos; los distingue por su etiqueta. */
private const val NUMERO = 0

private class Presenta(context: Context) : ExpoPresentationDelegate(context) {
  private val sistema get() = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  /** Nunca se juntan dos: si el de antes sigue ahí, llega el nuevo y el otro se va. */
  override fun presentNotification(notification: Aviso, behavior: NotificationBehaviorRecord?) {
    val este = notification.notificationRequest.identifier
    if (behavior?.shouldPresentAlert != false && datos(notification)?.has("u") == true) try {
      sistema.activeNotifications.filter { it.tag != null && it.tag != este && it.id == NUMERO }.forEach { NotificationManagerCompat.from(context).cancel(it.tag, it.id) }
    } catch (e: Exception) { Log.w("Triggui", "el de antes se queda", e) }
    super.presentNotification(notification, behavior)
  }

  override suspend fun createNotification(notification: Aviso, notificationBehavior: NotificationBehaviorRecord?): Notification {
    val base = super.createNotification(notification, notificationBehavior)
    return try { viste(notification, base, 0) ?: base } catch (e: Exception) { Log.w("Triggui", "sale con su texto", e); base }
  }

  private suspend fun deFabrica(aviso: Aviso): Notification = super.createNotification(aviso, null)

  /** «Pasa la página»: el mismo aviso, con la que sigue. No vuelve a sonar ni a asomarse. */
  fun pasa(cual: String, hoja: Int) = runBlocking {
    val puesto = sistema.activeNotifications.firstOrNull { it.tag == cual && it.id == NUMERO } ?: return@runBlocking
    val aviso = getNotification(puesto) ?: return@runBlocking
    viste(aviso, deFabrica(aviso), hoja)?.let { NotificationManagerCompat.from(context).notify(cual, NUMERO, it) }
  }

  private fun datos(aviso: Aviso): JSONObject? = aviso.notificationRequest.content.body
  private fun lista(d: JSONObject, k: String): List<String> = d.optJSONArray(k)?.let { a -> (0 until a.length()).map { a.optString(it) } } ?: emptyList()
  private fun hay(ruta: String?): Boolean = !ruta.isNullOrEmpty() && File(ruta).exists()
  private fun imagen(ruta: String?): Bitmap? = if (hay(ruta)) BitmapFactory.decodeFile(ruta, BitmapFactory.Options().apply { inPreferredConfig = Bitmap.Config.RGB_565 }) else null

  /** El aviso con la hoja [n] a la vista (la primera es la 0). Después de la última sale la portada, y dice qué libro era. Sus imágenes vienen así: el sello, cada hoja y, al final, la portada. */
  private fun viste(aviso: Aviso, base: Notification, n: Int): Notification? {
    val d = datos(aviso) ?: return null
    val g = lista(d, "g")
    if (g.size < 3) return null
    val textos = lista(d, "p")
    val hojas = g.size - 2
    val vista = imagen(g.getOrNull(n + 1)) ?: return null
    val sello = imagen(g[0])
    val fin = n >= hojas
    val es = d.optString("i") != "en"
    val kids = d.optString("u").contains("/kids/")
    val titulo = if (fin) d.optString("b") else aviso.notificationRequest.content.title
    val dice = if (fin) d.optString("a") else textos.getOrNull(n) ?: aviso.notificationRequest.content.text
    val abajo = if (fin) dice else if (es) "Treinta segundos." else "Thirty seconds."
    val abre = NotificationsService.createNotificationResponseIntent(context, aviso, NotificationAction("pag-" + (n + 1), null, true))

    return NotificationCompat.Builder(context, base).apply {
      clearActions()
      setContentTitle(titulo); setContentText(dice); setContentIntent(abre)
      if (sello != null) setLargeIcon(sello)
      setStyle(NotificationCompat.BigPictureStyle().bigPicture(vista).bigLargeIcon(null as Bitmap?).setBigContentTitle(titulo).setSummaryText(abajo))
      setVisibility(NotificationCompat.VISIBILITY_PUBLIC); setCategory(NotificationCompat.CATEGORY_RECOMMENDATION); setOnlyAlertOnce(n > 0); setNumber(1)
      // Desde Android 8 el sonido es del canal; antes, del aviso. Y nombrarlo aquí hace que se quede adentro: lo demás lo busca por su nombre, y al construir se tira lo que nadie usa
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) setSound(Uri.parse("android.resource://${context.packageName}/${R.raw.pagina}"))
      if (!fin && hay(g.getOrNull(n + 2))) {
        val dicho = if (n + 1 < hojas) (if (es) "Pasa la página" else "Turn the page") else if (kids) (if (es) "¿Qué cuento es?" else "Which story is it?") else (if (es) "¿Qué libro es?" else "Which book is it?")
        addAction(0, dicho, sigue(aviso, n + 1))
      } else addAction(0, if (es) "Ábrelo" else "Open it", abre)
    }.build()
  }

  private fun sigue(aviso: Aviso, n: Int): PendingIntent {
    val cual = aviso.notificationRequest.identifier
    val va = Intent(Avisos.PASA, Uri.parse("triggui://aviso/$cual/$n"), context, Avisos::class.java).putExtra("cual", cual).putExtra("hoja", n)
    return PendingIntent.getBroadcast(context, 0, va, PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0))
  }
}
