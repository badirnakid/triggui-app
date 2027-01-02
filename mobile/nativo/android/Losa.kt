package com.triggui.app

import android.app.PendingIntent
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

/** «Ábreme un libro» en el panel que se jala de arriba, junto al wifi: un toque, y ya hay un libro abierto. La pone ahí quien quiera (el lápiz del panel); la app no lo pide. */
class Losa : TileService() {
  override fun onStartListening() {
    qsTile?.apply { state = Tile.STATE_INACTIVE; label = getString(R.string.atajo_libro); updateTile() }
  }

  override fun onClick() {
    if (isLocked) unlockAndRun { abre() } else abre()
  }

  @Suppress("DEPRECATION")
  private fun abre() {
    val va = Intent(Intent.ACTION_VIEW, Uri.parse("triggui:///?abre=uno&utm_source=app&utm_medium=panel&utm_campaign=atajo"), this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    if (Build.VERSION.SDK_INT >= 34) startActivityAndCollapse(PendingIntent.getActivity(this, 0, va, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
    else startActivityAndCollapse(va)
  }
}
