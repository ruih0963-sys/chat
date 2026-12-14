import Cocoa
import WebKit

final class Desktop: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    var window: NSWindow!
    var container: NSView!
    var views: [WKWebView] = []
    var buttons: [NSButton] = []
    var selected = 0
    let names = ["Acheron", "Ashveil"]
    let urls = ["https://ruih0963-sys.github.io/chat/", "https://ruih0963-sys.github.io/eunoia/"]
    let pink = NSColor(calibratedRed: 0.98, green: 0.91, blue: 0.95, alpha: 1)

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.regular)
        let root = NSView(frame: NSRect(x: 0, y: 0, width: 1150, height: 780))
        root.wantsLayer = true
        root.layer?.backgroundColor = pink.cgColor
        window = NSWindow(contentRect: root.frame, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Amoret"
        window.minSize = NSSize(width: 750, height: 520)
        window.isReleasedWhenClosed = false
        window.contentView = root

        let sidebar = NSStackView()
        sidebar.orientation = .vertical
        sidebar.alignment = .leading
        sidebar.spacing = 12
        sidebar.translatesAutoresizingMaskIntoConstraints = false
        let title = NSTextField(labelWithString: "Amoret")
        title.font = .systemFont(ofSize: 23, weight: .semibold)
        title.textColor = NSColor(calibratedRed: 0.48, green: 0.26, blue: 0.39, alpha: 1)
        sidebar.addArrangedSubview(title)
        for (i, name) in names.enumerated() {
            let button = NSButton(title: name, target: self, action: #selector(switchSite(_:)))
            button.tag = i
            button.bezelStyle = .rounded
            button.controlSize = .large
            button.translatesAutoresizingMaskIntoConstraints = false
            button.widthAnchor.constraint(equalToConstant: 126).isActive = true
            sidebar.addArrangedSubview(button)
            buttons.append(button)
        }
        let reload = NSButton(title: "重新加载", target: self, action: #selector(reloadCurrent))
        reload.bezelStyle = .rounded
        sidebar.addArrangedSubview(reload)
        root.addSubview(sidebar)

        container = NSView()
        container.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(container)
        NSLayoutConstraint.activate([
            sidebar.topAnchor.constraint(equalTo: root.topAnchor, constant: 24),
            sidebar.leadingAnchor.constraint(equalTo: root.leadingAnchor, constant: 16),
            sidebar.widthAnchor.constraint(equalToConstant: 132),
            container.leadingAnchor.constraint(equalTo: sidebar.trailingAnchor, constant: 16),
            container.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            container.topAnchor.constraint(equalTo: root.topAnchor),
            container.bottomAnchor.constraint(equalTo: root.bottomAnchor)
        ])

        for (i, address) in urls.enumerated() {
            let config = WKWebViewConfiguration()
            config.websiteDataStore = .default()
            config.mediaTypesRequiringUserActionForPlayback = []
            config.defaultWebpagePreferences.allowsContentJavaScript = true
            let web = WKWebView(frame: .zero, configuration: config)
            web.navigationDelegate = self
            web.uiDelegate = self
            web.translatesAutoresizingMaskIntoConstraints = false
            web.pageZoom = i == 0 ? 1.0 : 0.85
            container.addSubview(web)
            NSLayoutConstraint.activate([
                web.leadingAnchor.constraint(equalTo: container.leadingAnchor),
                web.trailingAnchor.constraint(equalTo: container.trailingAnchor),
                web.topAnchor.constraint(equalTo: container.topAnchor),
                web.bottomAnchor.constraint(equalTo: container.bottomAnchor)
            ])
            views.append(web)
            web.load(URLRequest(url: URL(string: address)!))
        }
        showSite(0)
        setupMenu()
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }
    func setupMenu() {
        let bar = NSMenu()
        let app = NSMenuItem()
        bar.addItem(app)
        let menu = NSMenu()
        menu.addItem(withTitle: "退出 Amoret", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        app.submenu = menu
        let edit = NSMenuItem()
        bar.addItem(edit)
        let edits = NSMenu(title: "编辑")
        for (title, action, key) in [("撤销", "undo:", "z"), ("剪切", "cut:", "x"), ("复制", "copy:", "c"), ("粘贴", "paste:", "v"), ("全选", "selectAll:", "a")] {
            edits.addItem(withTitle: title, action: Selector(action), keyEquivalent: key)
        }
        edit.submenu = edits
        NSApp.mainMenu = bar
    }
    @objc func switchSite(_ sender: NSButton) { showSite(sender.tag) }
    func showSite(_ index: Int) {
        selected = index
        for (i, web) in views.enumerated() { web.isHidden = i != index }
        for (i, button) in buttons.enumerated() { button.state = i == index ? .on : .off }
        window.title = "Amoret — " + names[index]
        window.makeFirstResponder(views[index])
    }
    @objc func reloadCurrent() {
        let alert = NSAlert()
        alert.messageText = "重新加载当前网站？"
        alert.informativeText = "正在生成的回复或通话可能中断。不会主动清除本地数据。"
        alert.addButton(withTitle: "重新加载")
        alert.addButton(withTitle: "取消")
        if alert.runModal() == .alertFirstButtonReturn { views[selected].reload() }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { false }
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        window.makeKeyAndOrderFront(nil)
        return true
    }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
        if navigationAction.shouldPerformDownload { decisionHandler(.download); return }
        if navigationAction.targetFrame?.isMainFrame == false { decisionHandler(.allow); return }
        if url.scheme == "https", url.host == "ruih0963-sys.github.io" {
            if navigationAction.targetFrame == nil { webView.load(navigationAction.request); decisionHandler(.cancel) }
            else { decisionHandler(.allow) }
            return
        }
        if url.scheme == "blob" || url.scheme == "data" || url.scheme == "about" { decisionHandler(.allow); return }
        if navigationAction.navigationType == .linkActivated || navigationAction.targetFrame == nil {
            if ["https", "http", "mailto"].contains(url.scheme ?? "") { NSWorkspace.shared.open(url) }
        }
        decisionHandler(.cancel)
    }
    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(navigationResponse.canShowMIMEType ? .allow : .download)
    }
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = suggestedFilename
        panel.beginSheetModal(for: window) { result in completionHandler(result == .OK ? panel.url : nil) }
    }
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.canChooseFiles = true
        panel.canChooseDirectories = parameters.allowsDirectories
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.resolvesAliases = true
        panel.beginSheetModal(for: window) { result in
            completionHandler(result == .OK ? panel.urls : nil)
        }
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = NSAlert(); alert.messageText = message; alert.addButton(withTitle: "确定")
        alert.beginSheetModal(for: window) { _ in completionHandler() }
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = NSAlert(); alert.messageText = message; alert.addButton(withTitle: "确定"); alert.addButton(withTitle: "取消")
        alert.beginSheetModal(for: window) { result in completionHandler(result == .alertFirstButtonReturn) }
    }
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let alert = NSAlert(); alert.messageText = prompt; alert.addButton(withTitle: "确定"); alert.addButton(withTitle: "取消")
        let field = NSTextField(frame: NSRect(x: 0, y: 0, width: 300, height: 26)); field.stringValue = defaultText ?? ""; alert.accessoryView = field
        alert.beginSheetModal(for: window) { result in completionHandler(result == .alertFirstButtonReturn ? field.stringValue : nil) }
    }
}
let app = NSApplication.shared
let delegate = Desktop()
app.delegate = delegate
app.run()
