import UIKit

@MainActor
final class SheetDemoController: UIViewController {
    private var cycle = 0
    private var isRunning = false

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(white: 0.25, alpha: 1)
        let button = UIButton(configuration: .filled())
        button.setTitle("Open Sheet", for: .normal)
        button.addTarget(self, action: #selector(openManually), for: .touchUpInside)
        button.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(button)
        NSLayoutConstraint.activate([
            button.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            button.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 48)
        ])
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard !isRunning, ProcessInfo.processInfo.arguments.contains("--record") else { return }
        isRunning = true
        scheduleCycle(after: 2)
    }

    private func scheduleCycle(after delay: TimeInterval) {
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
            self?.runCycle()
        }
    }

    private func runCycle() {
        guard cycle < 3 else { return }
        cycle += 1
        showSheet {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.3) { [weak self] in
                self?.dismiss(animated: true) {
                    self?.scheduleCycle(after: 1.2)
                }
            }
        }
    }

    @objc private func openManually() {
        showSheet(completion: nil)
    }

    private func showSheet(completion: (() -> Void)?) {
        let content = UIViewController()
        content.view.backgroundColor = .systemBackground
        content.navigationItem.title = "Sheet"
        content.navigationItem.rightBarButtonItem = UIBarButtonItem(
            systemItem: .close,
            primaryAction: UIAction { [weak self] _ in self?.dismiss(animated: true) }
        )
        let navigation = UINavigationController(rootViewController: content)
        navigation.modalPresentationStyle = .pageSheet
        if let sheet = navigation.sheetPresentationController {
            sheet.detents = [.medium()]
            sheet.prefersGrabberVisible = false
        }
        present(navigation, animated: true, completion: completion)
    }
}

@main
@MainActor
final class SheetDemoApp: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.overrideUserInterfaceStyle = .light
        window.rootViewController = SheetDemoController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}
