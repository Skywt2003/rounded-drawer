import Foundation
import CoreGraphics
import ImageIO

let args=CommandLine.arguments
let url=URL(fileURLWithPath:args[1])
guard let source=CGImageSourceCreateWithURL(url as CFURL,nil),let image=CGImageSourceCreateImageAtIndex(source,0,nil) else { fatalError("image") }
let w=image.width,h=image.height
let color=CGColorSpace(name:CGColorSpace.sRGB)!
let info=CGBitmapInfo.byteOrder32Big.rawValue | CGImageAlphaInfo.premultipliedLast.rawValue
let ctx=CGContext(data:nil,width:w,height:h,bitsPerComponent:8,bytesPerRow:w*4,space:color,bitmapInfo:info)!
ctx.draw(image,in:CGRect(x:0,y:0,width:w,height:h))
let data=ctx.data!.assumingMemoryBound(to:UInt8.self)
func pixel(_ x:Int,_ y:Int)->[Int] { let i=(y*w+x)*4;return [Int(data[i]),Int(data[i+1]),Int(data[i+2])] }
func emit(_ output:[String:Any]) { let d=try! JSONSerialization.data(withJSONObject:output,options:[.sortedKeys]);print(String(data:d,encoding:.utf8)!) }
let dpr=Double(args[2])!
if args[3]=="markers"{
    let pageTop=Double(args[4])!, x=Int(16*dpr),codeX=Int(23*dpr)
    var bands:[[String:Any]]=[], start:Int?=nil
    func isPink(_ y:Int)->Bool { let p=pixel(x,y);return p[0]>225 && p[1]<40 && p[2]>170 }
    for y in 0...h {
        if y<h && isPink(y) { if start==nil { start=y };continue }
        if let a=start {
            if Double(y-a)>=dpr*5 {
                let p=pixel(codeX,(a+y)/2)
                if p[1]>225 && p[2]<40 {
                    let i=Int((Double(p[0])/7).rounded())
                    if i>=0 && i<=35 && abs(p[0]-i*7)<=3 {
                        let docY=24+i*100
                        let top=Double(a)/dpr-Double(docY)+pageTop
                        bands.append(["index":i,"documentY":docY,"pixelY":a,"height":y-a,"viewportTop":top,"code":p])
                    }
                }
            }
            start=nil
        }
    }
    let vals=bands.compactMap{$0["viewportTop"] as? Double}.sorted()
    let consensus=vals.map{v in vals.filter{abs($0-v)<=1}.count}
    var best:Double?=nil;var count=0
    if let i=consensus.indices.max(by:{consensus[$0]<consensus[$1]}) {
        count=consensus[i]
        let good=vals.filter{abs($0-vals[i])<=1}
        best=good.reduce(0,+)/Double(good.count)
    }
    emit(["width":w,"height":h,"bands":bands,"consensusCount":count,"viewportTop":count>=2 ? (best as Any) : NSNull()])
} else if args[3]=="blue" {
    let rects=try! JSONSerialization.jsonObject(with:Data(args[4].utf8)) as! [String:[Double]]
    var counts:[String:Int]=[:]
    for (key,r) in rects {
        let x0=max(0,Int(r[0]*dpr)),y0=max(0,Int(r[1]*dpr)),x1=min(w,Int((r[0]+r[2])*dpr)),y1=min(h,Int((r[1]+r[3])*dpr))
        var n=0
        if x0<x1 && y0<y1 { for y in stride(from:y0,to:y1,by:2){for x in stride(from:x0,to:x1,by:2){
            let p=pixel(x,y);if p[0]<100 && p[1]>75 && p[1]<210 && p[2]>210{n+=1}
        }}}
        counts[key]=n
    }
    emit(["bluePixelCounts":counts])
} else if args[3]=="drawer" {
    let bounds=try! JSONSerialization.jsonObject(with:Data(args[4].utf8)) as! [String:Double]
    let top=bounds["top"]!,bottom=bounds["bottom"]!,left=bounds["left"]!,right=bounds["right"]!
    func white(_ x:Int,_ y:Int)->Bool{let p=pixel(x,y);return p.min()!>=246 && p.max()!-p.min()!<=8}
    let centerXs=Array(stride(from:Int((left+(right-left)*0.35)*dpr),to:Int((left+(right-left)*0.65)*dpr),by:max(1,Int(dpr*3))))
    let t0=max(0,Int((top-10)*dpr)),t1=min(h-2,Int((top+10)*dpr))
    var topY:Int?=nil
    if t0<=t1{ for y in t0...t1{let ratio=Double(centerXs.filter{white($0,y)}.count)/Double(centerXs.count);if ratio>0.85{topY=y;break}}}
    let sideY=min(h-1,max(0,Int((top+(bottom-top)*0.45)*dpr)))
    let mid=Int((left+right)*dpr/2)
    var leftX:Int?=nil,rightX:Int?=nil
    if white(mid,sideY){
        var x=mid
        while x>0 && white(x-1,sideY){x-=1};leftX=x
        x=mid
        while x<w-1 && white(x+1,sideY){x+=1};rightX=x+1
    }
    let b0=max(1,Int((bottom-7)*dpr)),b1=min(h-2,Int((bottom+7)*dpr))
    var edgeY:Int?=nil,contrast=0.0
    if b0<=b1{
        for y in b0...b1{
            let delta=centerXs.map{x->Double in
                let a=pixel(x,y-1),b=pixel(x,y+1)
                return Double(abs(a[0]-b[0])+abs(a[1]-b[1])+abs(a[2]-b[2]))/3
            }.reduce(0,+)/Double(centerXs.count)
            if delta>contrast {contrast=delta;edgeY=y}
        }
    }
    func val(_ v:Int?)->Any { v.map{Double($0)/dpr as Any} ?? NSNull() }
    let opticallyIdentified = contrast>=8 && edgeY != nil
    emit(["width":w,"height":h,"observedTop":val(topY),"observedLeft":val(leftX),"observedRight":val(rightX),
        "bottomEdgeCandidate":val(edgeY),"bottomEdgeContrast":contrast,"bottomEdgeOpticallyIdentified":opticallyIdentified,
        "observedBottomGap":opticallyIdentified ? Double(h-edgeY!)/dpr as Any:NSNull(),
        "sideSampleY":Double(sideY)/dpr,"expectedBounds":bounds])
} else {
    fatalError("unknown command")
}
