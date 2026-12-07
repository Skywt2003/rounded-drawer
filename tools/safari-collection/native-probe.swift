import UIKit
@main
@MainActor final class NativeProbe: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        let controller = UIViewController()
        controller.view.backgroundColor = .systemBackground
        window.rootViewController = controller
        window.makeKeyAndVisible()
        self.window = window
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) {
            let s = window.screen
            let inset = window.safeAreaInsets
            let data: [String: Any] = [
                "systemVersion": UIDevice.current.systemVersion,
                "logicalWidth": s.bounds.width, "logicalHeight": s.bounds.height,
                "scale": s.scale, "nativeScale": s.nativeScale,
                "nativeWidth": s.nativeBounds.width, "nativeHeight": s.nativeBounds.height,
                "safeArea": ["top":inset.top, "bottom":inset.bottom, "left":inset.left, "right":inset.right],
            ]
            do {
                let out = try JSONSerialization.data(withJSONObject: data, options: [.prettyPrinted,.sortedKeys])
                let url = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("native.json")
                try out.write(to:url,options:.atomic)
            } catch { print(error) }
        }
        return true
    }
}
