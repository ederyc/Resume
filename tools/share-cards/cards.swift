// Renders the portfolio's share cards (1200x630 JPEG) and icons (PNG).
// usage:
//   swift cards.swift home    <src> <out.jpg>
//   swift cards.swift project <src> <out.jpg> <title> <subtitle> [anchorY 0..1]
//   swift cards.swift icon    <out.png> <size> [tile]
import AppKit
import CoreText

let fontsDir = URL(fileURLWithPath: CommandLine.arguments[0]).deletingLastPathComponent().appendingPathComponent("fonts")
func font(_ file: String, _ size: CGFloat) -> NSFont {
  let url = fontsDir.appendingPathComponent(file) as CFURL
  let descs = CTFontManagerCreateFontDescriptorsFromURL(url) as! [CTFontDescriptor]
  return CTFontCreateWithFontDescriptor(descs[0], size, nil) as NSFont
}
func hex(_ h: UInt32, _ a: CGFloat = 1) -> NSColor {
  NSColor(srgbRed: CGFloat((h >> 16) & 255) / 255, green: CGFloat((h >> 8) & 255) / 255, blue: CGFloat(h & 255) / 255, alpha: a)
}
let ink = hex(0x1E1A15), inkSoft = hex(0x574E42), gold = hex(0x8C5F10)
let paper = hex(0xF3EBDC), raised = hex(0xFBF7EF), lineStrong = hex(0xC9BCA4)

func canvas(_ w: Int, _ h: Int, _ draw: () -> Void) -> NSBitmapImageRep {
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8, samplesPerPixel: 4,
                             hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  rep.size = NSSize(width: w, height: h)
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  NSGraphicsContext.current!.imageInterpolation = .high
  draw()
  NSGraphicsContext.restoreGraphicsState()
  return rep
}

/// Draw an image to fill the rect (cover), keeping `anchorY` (0 = top, 1 = bottom) of the overflow.
func cover(_ path: String, in r: NSRect, anchorY: CGFloat) {
  guard let img = NSImage(contentsOfFile: path), let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    fatalError("can't read \(path)")
  }
  let iw = CGFloat(cg.width), ih = CGFloat(cg.height)
  let s = max(r.width / iw, r.height / ih)
  let dw = iw * s, dh = ih * s
  // AppKit's y goes up, so "keep the top" means pushing the overflow off the bottom
  let x = r.minX - (dw - r.width) / 2
  let y = r.minY - (dh - r.height) * (1 - anchorY)
  NSImage(cgImage: cg, size: NSSize(width: iw, height: ih)).draw(in: NSRect(x: x, y: y, width: dw, height: dh))
}

func text(_ s: String, _ f: NSFont, _ c: NSColor, at p: NSPoint, kern: CGFloat = 0) {
  NSAttributedString(string: s, attributes: [.font: f, .foregroundColor: c, .kern: kern]).draw(at: p)
}
func width(_ s: String, _ f: NSFont, kern: CGFloat = 0) -> CGFloat {
  NSAttributedString(string: s, attributes: [.font: f, .kern: kern]).size().width
}

func saveJPEG(_ rep: NSBitmapImageRep, _ out: String) {
  try! rep.representation(using: .jpeg, properties: [.compressionFactor: 0.86])!.write(to: URL(fileURLWithPath: out))
}
func savePNG(_ rep: NSBitmapImageRep, _ out: String) {
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: out))
}

let args = CommandLine.arguments
let W = 1200, H = 630
switch args[1] {
case "home":
  // The desk scene, with the name set on the plain wall at the upper left, like the hero.
  saveJPEG(canvas(W, H) {
    cover(args[2], in: NSRect(x: 0, y: 0, width: W, height: H), anchorY: 0.6)
    let x: CGFloat = 76
    text("PORTFOLIO", font("PlexMono-500.ttf", 20), gold, at: NSPoint(x: x + 2, y: 512), kern: 3)
    let name = font("Fraunces-600.ttf", 84)
    text("Eder Yepez", name, ink, at: NSPoint(x: x, y: 400))
    text("Cuevas", name, ink, at: NSPoint(x: x, y: 306))
    text("Game designer · AI prototyping", font("PlexSans-500.ttf", 28), inkSoft, at: NSPoint(x: x + 3, y: 258))
  }, args[3])

case "project":
  // The project's own screenshot, full bleed, with a paper label in the lower left.
  let anchor = args.count > 6 ? CGFloat(Double(args[6])!) : 0.5
  saveJPEG(canvas(W, H) {
    cover(args[2], in: NSRect(x: 0, y: 0, width: W, height: H), anchorY: anchor)
    let title = font("Fraunces-600.ttf", 54), sub = font("PlexSans-500.ttf", 22)
    let pad: CGFloat = 30, margin: CGFloat = 44
    let w = max(width(args[4], title), width(args[5], sub)) + pad * 2
    let h: CGFloat = 132
    let box = NSRect(x: margin, y: margin, width: w, height: h)
    NSGraphicsContext.saveGraphicsState()
    let shadow = NSShadow()
    shadow.shadowColor = hex(0x1E1A15, 0.35)
    shadow.shadowBlurRadius = 24
    shadow.shadowOffset = NSSize(width: 0, height: -8)
    shadow.set()
    raised.setFill()
    NSBezierPath(roundedRect: box, xRadius: 14, yRadius: 14).fill()
    NSGraphicsContext.restoreGraphicsState()
    text(args[4], title, ink, at: NSPoint(x: box.minX + pad, y: box.minY + 52))
    text(args[5], sub, inkSoft, at: NSPoint(x: box.minX + pad + 2, y: box.minY + 22))
  }, args[3])

case "icon":
  // An ink "E" in Fraunces on the paper color. `tile` adds rounded corners and a hairline
  // border, for browser tabs; the home-screen icon is full bleed (the OS rounds it).
  let size = Int(args[3])!, tile = args.count > 4
  let s = CGFloat(size)
  savePNG(canvas(size, size) {
    let r = NSRect(x: 0, y: 0, width: s, height: s)
    if tile {
      let inset = r.insetBy(dx: s * 0.03, dy: s * 0.03)
      let path = NSBezierPath(roundedRect: inset, xRadius: s * 0.19, yRadius: s * 0.19)
      paper.setFill()
      path.fill()
      lineStrong.setStroke()
      path.lineWidth = max(1, s * 0.045)
      path.stroke()
    } else {
      paper.setFill()
      r.fill()
    }
    // Center the letter by its actual outline, not its line box.
    let f = font("Fraunces-600.ttf", s * (tile ? 0.66 : 0.56))
    let line = CTLineCreateWithAttributedString(NSAttributedString(string: "E", attributes: [.font: f, .foregroundColor: ink]))
    let ctx = NSGraphicsContext.current!.cgContext
    let b = CTLineGetImageBounds(line, ctx)
    ctx.textPosition = CGPoint(x: (s - b.width) / 2 - b.minX, y: (s - b.height) / 2 - b.minY)
    CTLineDraw(line, ctx)
  }, args[2])

default:
  fatalError("unknown mode \(args[1])")
}
