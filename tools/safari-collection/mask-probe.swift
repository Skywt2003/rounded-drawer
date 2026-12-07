import Foundation
import CoreGraphics

struct Model: Decodable { let name: String; let type: String; let width: Int; let height: Int; let dpr: Int }
let models = try JSONDecoder().decode([Model].self, from: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1])))
let base = URL(fileURLWithPath: "/Library/Developer/CoreSimulator/Profiles/DeviceTypes")
let density = 6
print("model,width,height,density,row,edge0Left,edge0Right,edge1Left,edge1Right,maskStatus")
for model in models {
    autoreleasepool {
        let dir = base.appendingPathComponent(model.name + ".simdevicetype/Contents/Resources")
        guard let profile = NSDictionary(contentsOf: dir.appendingPathComponent("profile.plist")) else {
            print("\(model.name),\(model.width),\(model.height),\(density),,,,,,profile-missing")
            return
        }
        guard let mask = profile["framebufferMask"] as? String else {
            print("\(model.name),\(model.width),\(model.height),\(density),,,,,,mask-not-declared")
            return
        }
        guard let doc = CGPDFDocument(dir.appendingPathComponent(mask + ".pdf") as CFURL), let page = doc.page(at: 1) else {
            print("\(model.name),\(model.width),\(model.height),\(density),,,,,,mask-missing")
            return
        }
        let rect = page.getBoxRect(.mediaBox), width = model.width*density, height = model.height*density
        guard let ctx = CGContext(data:nil,width:width,height:height,bitsPerComponent:8,bytesPerRow:width*4,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue) else {
            print("\(model.name),\(model.width),\(model.height),\(density),,,,,,raster-failed")
            return
        }
        ctx.scaleBy(x:CGFloat(width)/rect.width,y:CGFloat(height)/rect.height)
        ctx.translateBy(x:-rect.minX,y:-rect.minY)
        ctx.drawPDFPage(page)
        let pixels=ctx.data!.assumingMemoryBound(to:UInt8.self)
        func edge(_ y:Int,_ right:Bool)->Double {
            func alpha(_ x:Int)->Double { Double(pixels[(y*width+(right ? width-1-x:x))*4+3]) }
            var x=0
            while x<width/2 && alpha(x)<128 { x+=1 }
            if x==0 { return 0 }
            return (Double(x)-0.5+(128-alpha(x-1))/max(1,alpha(x)-alpha(x-1)))/Double(density)
        }
        for row in 0..<(100*density) {
            print("\(model.name),\(model.width),\(model.height),\(density),\(row),\(edge(row,false)),\(edge(row,true)),\(edge(height-1-row,false)),\(edge(height-1-row,true)),measured")
        }
    }
}
