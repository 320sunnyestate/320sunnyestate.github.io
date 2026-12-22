// Reads faint or slanted writing (watermarks) inside photos.
// Usage: wm <file with photo addresses> [workers] [angles, e.g. "0,40,-40"]
// For each photo: download, shrink to 1600 px, then for each angle rotate the picture so that text
// written at that slant becomes level, raise the contrast (faint white or grey watermarks stand out),
// and run Apple's Vision text recognition. Prints one JSON line per photo: {"u": address, "t": {"40": "text", ...}}.
import Foundation
import Vision
import ImageIO
import CoreImage

let args = CommandLine.arguments
let urls = try! String(contentsOfFile: args[1], encoding: .utf8).split(separator: "\n").map(String.init).filter { !$0.isEmpty }
let workers = args.count > 2 ? Int(args[2])! : 4
let angles: [Double] = (args.count > 3 ? args[3] : "0,40,-40").split(separator: ",").map { Double($0)! }
let out = FileHandle.standardOutput
let lock = NSLock()
let ctx = CIContext(options: [.useSoftwareRenderer: false])
let session = URLSession(configuration: {
    let c = URLSessionConfiguration.ephemeral
    c.timeoutIntervalForRequest = 60
    c.urlCache = nil
    c.httpAdditionalHeaders = ["User-Agent": "Mozilla/5.0 (Macintosh) Chrome/124"]
    return c
}())

func emit(_ d: [String: Any]) {
    let data = try! JSONSerialization.data(withJSONObject: d)
    lock.lock(); out.write(data); out.write("\n".data(using: .utf8)!); lock.unlock()
}

func fetch(_ s: String) -> Data? {
    guard let u = URL(string: s) ?? URL(string: s.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? "") else { return nil }
    let sem = DispatchSemaphore(value: 0)
    var result: Data? = nil
    session.dataTask(with: u) { d, r, _ in
        if let h = r as? HTTPURLResponse, h.statusCode == 200 { result = d }
        sem.signal()
    }.resume()
    sem.wait()
    return result
}

func read(_ img: CGImage) -> String {
    let req = VNRecognizeTextRequest()
    req.recognitionLevel = .accurate
    req.usesLanguageCorrection = false
    req.minimumTextHeight = 0.012
    let h = VNImageRequestHandler(cgImage: img, options: [:])
    try? h.perform([req])
    return (req.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: " | ")
}

func variants(_ base: CGImage, angle: Double) -> [CGImage] {
    var ci = CIImage(cgImage: base)
    if angle != 0 {
        ci = ci.transformed(by: CGAffineTransform(rotationAngle: CGFloat(-angle * .pi / 180)))
        ci = ci.transformed(by: CGAffineTransform(translationX: -ci.extent.origin.x, y: -ci.extent.origin.y))
    }
    var outImgs: [CGImage] = []
    // 1) strong contrast: makes faint white/grey overlays visible against the photo
    if let f = CIFilter(name: "CIColorControls") {
        f.setValue(ci, forKey: kCIInputImageKey)
        f.setValue(2.2, forKey: kCIInputContrastKey)
        f.setValue(0.0, forKey: kCIInputSaturationKey)
        if let o = f.outputImage, let cg = ctx.createCGImage(o, from: o.extent) { outImgs.append(cg) }
    }
    return outImgs
}

let q = OperationQueue()
q.maxConcurrentOperationCount = workers
for u in urls {
    q.addOperation {
        autoreleasepool {
            var data: Data? = nil
            for _ in 0..<3 { data = fetch(u); if data != nil { break } }
            guard let d = data, let src = CGImageSourceCreateWithData(d as CFData, nil) else { emit(["u": u, "e": "download"]); return }
            let opts: [CFString: Any] = [kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceThumbnailMaxPixelSize: 1600, kCGImageSourceCreateThumbnailWithTransform: true]
            guard let base = CGImageSourceCreateThumbnailAtIndex(src, 0, opts as CFDictionary) else { emit(["u": u, "e": "decode"]); return }
            var texts: [String: String] = [:]
            for a in angles {
                let t = variants(base, angle: a).map { read($0) }.filter { !$0.isEmpty }.joined(separator: " | ")
                if !t.isEmpty { texts[String(Int(a))] = t }
            }
            emit(["u": u, "t": texts])
        }
    }
}
q.waitUntilAllOperationsAreFinished()
