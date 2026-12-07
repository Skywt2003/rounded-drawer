import Foundation
import CoreGraphics

// Measure only the silhouette; do not copy CoreSimulator's original assets.
// Alpha-edge samples in logical points for each representative device.
let base = URL(fileURLWithPath: "/Library/Developer/CoreSimulator/Profiles/DeviceTypes")
let profiles: [(String, Int, Int)] = [
    ("iPhone Air",420,912), ("iPhone 17 Pro",402,874), ("iPhone 17 Pro Max",440,956),
    ("iPhone 15",393,852), ("iPhone 15 Plus",430,932), ("iPhone 13 Pro Max",428,926),
    ("iPhone 14",390,844), ("iPhone X",375,812), ("iPhone 13 mini",375,812),
    ("iPhone 11 Pro Max",414,896), ("iPhone 11",414,896),
    ("iPhone Duo (cover screen)",466,678), ("iPhone Duo (inner screen)",669,951)
]
let scale = 6
print("model,width,height,density,row,distanceLeft,distanceRight")
for (name, logicalWidth, logicalHeight) in profiles {
    autoreleasepool {
        let model = name.hasPrefix("iPhone Duo") ? "iPhone Duo" : name
        let dir = base.appendingPathComponent(model + ".simdevicetype/Contents/Resources")
        guard let p = NSDictionary(contentsOf: dir.appendingPathComponent("profile.plist")),
              let mask = p["framebufferMask"] as? String,
              let doc = CGPDFDocument(dir.appendingPathComponent((name == "iPhone Duo (inner screen)" ? "BF0DC480-5EE2-4EC1-B02B-C75E94759832" : mask) + ".pdf") as CFURL),
              let page = doc.page(at: 1) else { fatalError("Missing mask for \(name)") }
        let rect = page.getBoxRect(.mediaBox)
        let width = logicalWidth * scale, height = logicalHeight * scale
        guard let ctx = CGContext(data: nil, width: width, height: height,
            bitsPerComponent: 8, bytesPerRow: width*4, space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { fatalError("Cannot allocate bitmap") }
        ctx.scaleBy(x: CGFloat(width)/rect.width, y: CGFloat(height)/rect.height)
        ctx.translateBy(x: -rect.minX, y: -rect.minY)
        ctx.drawPDFPage(page)
        let pixels = ctx.data!.assumingMemoryBound(to: UInt8.self)
        func alpha(_ x: Int, _ y: Int) -> Double { Double(pixels[(y*width+x)*4+3]) }
        func edge(_ y: Int, mirrored: Bool) -> Double {
            func a(_ x: Int) -> Double { alpha(mirrored ? width-1-x : x, y) }
            var x=0
            while x<width/2 && a(x)<128 { x += 1 }
            if x==0 { return 0 }
            let fraction = (128-a(x-1))/max(1,a(x)-a(x-1))
            return (Double(x)-0.5+fraction)/Double(scale)
        }
        // CGContext's memory row 0 corresponds to one horizontal edge. The
        // uniform-radius profiles are symmetric; the opposite edge is also
        // sampled and the largest exclusion used to avoid clipping.
        for row in 0..<(scale*100) {
            let left=max(edge(row, mirrored:false), edge(height-1-row, mirrored:false))
            let right=max(edge(row, mirrored:true), edge(height-1-row, mirrored:true))
            print("\(name),\(logicalWidth),\(logicalHeight),\(scale),\(row),\(left),\(right)")
        }
    }
}
