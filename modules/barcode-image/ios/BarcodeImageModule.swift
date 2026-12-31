import ExpoModulesCore
import Vision

/// Product barcodes of a saved photo, read on the device. expo-camera only finds QR codes in one on iOS.
/// The photo must be upright: its EXIF orientation is ignored.
public class BarcodeImageModule: Module {
  public func definition() -> ModuleDefinition {
    Name("BarcodeImage")

    // Types are named as in expo-camera.
    AsyncFunction("readBarcodes") { (url: URL) -> [[String: String]] in
      let types: [VNBarcodeSymbology: String] = [.ean13: "ean13", .ean8: "ean8", .upce: "upc_e"]
      let request = VNDetectBarcodesRequest()
      request.symbologies = Array(types.keys)
      #if targetEnvironment(simulator)
      // The simulator can't run the newer models.
      request.revision = VNDetectBarcodesRequestRevision1
      #endif
      try VNImageRequestHandler(url: url).perform([request])
      return (request.results ?? []).compactMap { barcode in
        guard let data = barcode.payloadStringValue, let type = types[barcode.symbology] else { return nil }
        return ["type": type, "data": data]
      }
    }
  }
}
