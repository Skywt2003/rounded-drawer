import AVFoundation
import CoreVideo
import Foundation

// Track the native sheet's high luminance edge against the dark measurement background.
@main
struct SheetFrames {
    static func main() async throws {
        let asset = AVURLAsset(url: URL(fileURLWithPath: CommandLine.arguments[1]))
        guard let track = try await asset.loadTracks(withMediaType: .video).first else { return }
        let reader = try AVAssetReader(asset: asset)
        let output = AVAssetReaderTrackOutput(track: track,
            outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
        output.alwaysCopiesSampleData = false
        reader.add(output)
        reader.startReading()
        let web = CommandLine.arguments.contains("--web")
        let threshold: UInt8 = web ? 246 : 200
        var first: Double?
        print("time,top,width,height")
        while let sample = output.copyNextSampleBuffer(), let buffer = CMSampleBufferGetImageBuffer(sample) {
            let time = CMSampleBufferGetPresentationTimeStamp(sample).seconds
            if first == nil { first = time }
            CVPixelBufferLockBaseAddress(buffer, .readOnly)
            let pixels = CVPixelBufferGetBaseAddress(buffer)!.assumingMemoryBound(to: UInt8.self)
            let width = CVPixelBufferGetWidth(buffer), height = CVPixelBufferGetHeight(buffer)
            let stride = CVPixelBufferGetBytesPerRow(buffer)
            var top = -1
            for y in height / 3..<height {
                let xs = web ? [width / 8, width * 3 / 8, width / 2, width * 5 / 8, width * 7 / 8] : [width * 3 / 8, width / 2, width * 5 / 8]
                if xs.allSatisfy({ x in
                    let i = y * stride + x * 4
                    return pixels[i] > threshold && pixels[i + 1] > threshold && pixels[i + 2] > threshold
                }) {
                    top = y
                    break
                }
            }
            CVPixelBufferUnlockBaseAddress(buffer, .readOnly)
            print(String(format: "%.6f,%d,%d,%d", time - first!, top, width, height))
        }
    }
}
