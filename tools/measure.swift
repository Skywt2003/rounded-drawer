import AVFoundation
import CoreVideo
import Foundation

for f in CommandLine.arguments.dropFirst() {
  let url = URL(fileURLWithPath:f)
  let a = AVURLAsset(url:url)
  guard let t = a.tracks(withMediaType:.video).first else { continue }
  let r = try AVAssetReader(asset:a)
  let o = AVAssetReaderTrackOutput(track:t,outputSettings:[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA])
  o.alwaysCopiesSampleData=false
  r.add(o);r.startReading()
  var count=0, first:Double?=nil
  print("FILE,\(url.lastPathComponent)")
  while let s=o.copyNextSampleBuffer(), let pb=CMSampleBufferGetImageBuffer(s) {
    let timestamp=CMSampleBufferGetPresentationTimeStamp(s).seconds
    if first == nil {first=timestamp}
    CVPixelBufferLockBaseAddress(pb,.readOnly)
    let p=CVPixelBufferGetBaseAddress(pb)!.assumingMemoryBound(to:UInt8.self)
    let w=CVPixelBufferGetWidth(pb),h=CVPixelBufferGetHeight(pb),bytesPerRow=CVPixelBufferGetBytesPerRow(pb)
    var top = -1
    for y in 0..<h {
      let x=w/2, i=y*bytesPerRow+x*4
      let b=Int(p[i]),g=Int(p[i+1]),red=Int(p[i+2])
      if red>185 && g<120 && b>105 && red>g+70 && b>g+35 { top=y;break }
    }
    let left=w*9/10
    var fingerprint:UInt64=0
    for y in stride(from: h/10, to:h/2, by:5) {let i=y*CVPixelBufferGetBytesPerRow(pb)+left*4;fingerprint=(fingerprint &* 31) &+ UInt64(p[i]) &+ UInt64(p[i+1])}
    CVPixelBufferUnlockBaseAddress(pb,.readOnly)
    print(String(format:"%.4f,%d,%d,%llu",timestamp-first!,top,h,fingerprint))
    count += 1
  }
  print("END,\(count)")
}
