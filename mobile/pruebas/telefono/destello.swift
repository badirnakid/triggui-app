// Al abrir, ni un destello: desde que se ve el nombre sobre la noche, la pantalla no se aclara ni se oscurece para regresar en menos de 0.3 s, y el nombre no se apaga un instante.
// El nombre se reconoce por lo que es, letras blancas sobre negro: los colores de la página pasan por el mismo lugar, y no cuentan.
// El 2 de enero de 2027 se encontró así un destello blanco de cinco cuadros en iOS 26. Uso: xcrun swiftc -O destello.swift -o destello && ./destello video.mp4
import AVFoundation

let C = 6, F = 12
let asset = AVURLAsset(url: URL(fileURLWithPath: CommandLine.arguments[1]))
guard let pista = asset.tracks(withMediaType: .video).first, let lector = try? AVAssetReader(asset: asset) else { print("no se pudo leer el video"); exit(2) }
let salida = AVAssetReaderTrackOutput(track: pista, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
lector.add(salida); lector.startReading()

struct Cuadro { let t: Double; let zonas: [Double]; let nombre: Double }
var q: [Cuadro] = []
while let m = salida.copyNextSampleBuffer() {
  guard let b = CMSampleBufferGetImageBuffer(m) else { continue }
  CVPixelBufferLockBaseAddress(b, .readOnly)
  let w = CVPixelBufferGetWidth(b), h = CVPixelBufferGetHeight(b), fila = CVPixelBufferGetBytesPerRow(b)
  let p = CVPixelBufferGetBaseAddress(b)!.assumingMemoryBound(to: UInt8.self)
  func luz(_ x0: Int, _ y0: Int, _ x1: Int, _ y1: Int, _ cada: Int) -> Double {
    var s = 0.0, k = 0.0
    for y in stride(from: y0, to: y1, by: cada) { for x in stride(from: x0, to: x1, by: cada) { let i = y * fila + x * 4; s += 0.114 * Double(p[i]) + 0.587 * Double(p[i + 1]) + 0.299 * Double(p[i + 2]); k += 1 } }
    return k > 0 ? s / k : 0
  }
  /// Cuánto del lugar del nombre es blanco, de 0 a 255; si no hay negro alrededor, no es el nombre
  func letras(_ x0: Int, _ y0: Int, _ x1: Int, _ y1: Int) -> Double {
    var blancos = 0.0, negros = 0.0, k = 0.0
    for y in stride(from: y0, to: y1, by: 2) { for x in stride(from: x0, to: x1, by: 2) { let i = y * fila + x * 4, a = min(p[i], p[i + 1], p[i + 2]), b = max(p[i], p[i + 1], p[i + 2]); if a >= 170 { blancos += 1 }; if b < 48 { negros += 1 }; k += 1 } }
    return k > 0 && negros / k >= 0.2 ? blancos / k * 255 : 0
  }
  var z: [Double] = []
  for f in 0..<F { for c in 0..<C { z.append(luz(c * w / C, f * h / F, (c + 1) * w / C, (f + 1) * h / F, 8)) } }
  q.append(Cuadro(t: CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(m)), zonas: z, nombre: letras(w * 32 / 100, h / 2 - h * 14 / 1000, w * 68 / 100, h / 2 + h * 14 / 1000)))
  CVPixelBufferUnlockBaseAddress(b, .readOnly)
}

// Desde que el nombre se ve sobre la noche (sin contar la hora de arriba ni los renglones del nombre)
let fondo = (0..<(C * F)).filter { $0 / C >= 1 && $0 / C != F / 2 - 1 && $0 / C != F / 2 }
func noche(_ x: Cuadro) -> Bool { x.nombre >= 40 && fondo.reduce(0.0) { $0 + x.zonas[$1] } / Double(fondo.count) < 24 }
guard let desde = q.firstIndex(where: noche) else { print("en \(q.count) cuadros no se vio el nombre sobre la noche"); exit(3) }
let nivel = q[desde...].filter { $0.t - q[desde].t <= 0.6 && noche($0) }.map { $0.nombre }.max()!
let llego = q[desde...].firstIndex { $0.nombre >= nivel * 0.9 }!   // aparece poco a poco: desde que ya está completo

var mal: [String] = []
for i in desde..<q.count {
  var antes = (desde..<i).filter { q[i].t - q[$0].t <= 0.3 }, luego = (i + 1..<max(i + 1, q.count)).filter { q[$0].t - q[i].t <= 0.3 }
  if antes.isEmpty, i > desde { antes = [i - 1] }
  if luego.isEmpty, i + 1 < q.count { luego = [i + 1] }
  if !antes.isEmpty, !luego.isEmpty {
    var n = 0, tope = 0.0
    for k in 0..<(C * F) {
      let v = q[i].zonas[k], a = antes.map { q[$0].zonas[k] }, l = luego.map { q[$0].zonas[k] }
      let d = max(min(v - a.min()!, v - l.min()!), min(a.max()! - v, l.max()! - v))
      if d >= 14 { n += 1; tope = max(tope, d) }
    }
    if n * 4 >= C * F { mal.append(String(format: "%.2f s: destello en %d de %d zonas, hasta %.0f", q[i].t, n, C * F, tope)) }
  }
  if i > llego, q[i].nombre < nivel * 0.78, (i + 1..<max(i + 1, q.count)).contains(where: { q[$0].t - q[i].t <= 0.5 && abs(q[$0].nombre - nivel) <= nivel * 0.1 }) { mal.append(String(format: "%.2f s: el nombre se apaga (%.0f de %.0f)", q[i].t, q[i].nombre, nivel)) }
}
if mal.isEmpty { print(String(format: "limpio: %d cuadros, desde el nombre a los %.2f s", q.count - desde, q[desde].t)); exit(0) }
print(mal.prefix(12).joined(separator: "\n")); exit(1)
