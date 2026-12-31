import SwiftUI
import AppKit
import Combine
import UserNotifications
import Darwin

let widgetDataDirectory = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".dsh/desk-widget", isDirectory: true)
let widgetEndpointURL = widgetDataDirectory.appendingPathComponent("endpoint.json")

extension Color {
    init(hex: UInt32, alpha: Double = 1) {
        let red = Double((hex >> 16) & 0xff) / 255.0
        let green = Double((hex >> 8) & 0xff) / 255.0
        let blue = Double(hex & 0xff) / 255.0
        self.init(.sRGB, red: red, green: green, blue: blue, opacity: alpha)
    }
}

let colorText = Color(hex: 0xEDF3FF)
let colorMuted = Color(hex: 0x8FA1C6)
let colorMutedDim = Color(hex: 0x6F83B2)
let colorBlue = Color(hex: 0x7F9DFF)
let colorMint = Color(hex: 0x64E2B0)
let colorAmber = Color(hex: 0xFFC56A)
let colorRed = Color(hex: 0xFF8794)
let colorIdle = Color(hex: 0x9BAAD2)

func toneColor(_ status: String) -> Color {
    switch status {
    case "waiting": return colorAmber
    case "blocked": return colorRed
    case "ready": return colorMint
    case "running": return colorBlue
    default: return colorIdle
    }
}

func widgetLog(_ message: String) {
    let milliseconds = Int(Date().timeIntervalSince1970 * 1000)
    let line = "[\(milliseconds)] \(message)\n"
    if !FileManager.default.fileExists(atPath: widgetDataDirectory.path) {
        try? FileManager.default.createDirectory(at: widgetDataDirectory, withIntermediateDirectories: true)
    }
    let logURL = widgetDataDirectory.appendingPathComponent("widget.log")
    let descriptor = open(logURL.path, O_WRONLY | O_CREAT | O_APPEND, 0o600)
    if descriptor >= 0 {
        _ = line.withCString { write(descriptor, $0, strlen($0)) }
        close(descriptor)
    }
    if let data = line.data(using: .utf8) {
        FileHandle.standardError.write(data)
    }
}

struct EndpointInfo: Decodable {
    let version: Int?
    let port: Int
    let token: String
    let hostPid: Int
    let profile: String?
    let startedAt: Double?
}

struct WidgetCounts: Decodable {
    let waiting: Int
    let blocked: Int
    let ready: Int
    let running: Int
    let seen: Int

    var attention: Int {
        waiting + blocked + ready
    }
}

struct WidgetSession: Decodable, Identifiable {
    let id: String
    let title: String
    let status: String
    let since: Double
    let updatedAt: Double?
    let completedAt: Double?
    let completedTurn: Int?
    let failed: Bool?
    let unread: Bool?
    let pending: [String]?
}

struct WidgetSnapshot: Decodable {
    let version: Int?
    let generatedAt: Double?
    let mood: String?
    let headline: String?
    let attention: Int?
    let counts: WidgetCounts?
    let sessions: [WidgetSession]?
    let bridgeReady: Bool?
    let listInitialized: Bool?
    let readsInitialized: Bool?
    let readsOk: Bool?
    let initialized: Bool?
    let pendingReadOk: Bool?
}

struct StatusMixItem: Identifiable {
    let id: String
    let glyph: String
    let label: String
    let tone: Color
    let count: Int
}

private let notifyWaitingKey = "dsh.deskWidget.notifyWaiting.v1"
private let notifyBlockedKey = "dsh.deskWidget.notifyBlocked.v1"
private let notifyReadyKey = "dsh.deskWidget.notifyReady.v1"
private let soundEnabledKey = "dsh.deskWidget.sound.v1"
private let coalesceEnabledKey = "dsh.deskWidget.coalesce.v1"
private let muteUntilKey = "dsh.deskWidget.muteUntil.v1"
private let manualReduceMotionKey = "dsh.deskWidget.manualReduceMotion.v1"

func loadEndpoint() -> EndpointInfo? {
    guard let data = try? Data(contentsOf: widgetEndpointURL) else { return nil }
    return try? JSONDecoder().decode(EndpointInfo.self, from: data)
}

func processIsAlive(_ pid: Int) -> Bool {
    guard pid > 0 else { return false }
    if kill(pid_t(pid), 0) == 0 { return true }
    return errno == EPERM
}

final class InstanceLock {
    private var fd: Int32 = -1

    init() {
        try? FileManager.default.createDirectory(at: widgetDataDirectory, withIntermediateDirectories: true)
        let path = widgetDataDirectory.appendingPathComponent("widget.lock").path
        fd = open(path, O_CREAT | O_RDWR, 0o600)
    }

    func acquire(waitSeconds: TimeInterval = 6.0) -> Bool {
        guard fd >= 0 else { return false }
        let deadline = Date().addingTimeInterval(waitSeconds)
        while Date() < deadline {
            if flock(fd, LOCK_EX | LOCK_NB) == 0 {
                ftruncate(fd, 0)
                let text = "\(getpid())\n"
                _ = text.withCString { write(fd, $0, strlen($0)) }
                return true
            }
            usleep(150_000)
        }
        return false
    }

    deinit {
        if fd >= 0 {
            flock(fd, LOCK_UN)
            close(fd)
        }
    }
}

final class AppModel: ObservableObject {
    @Published var snapshot: WidgetSnapshot?
    @Published var offline = false
    @Published var expanded = false {
        didSet {
            if oldValue != expanded { onLayoutChange?() }
        }
    }
    @Published var expansionEdge: WidgetExpansionEdge = .bottom
    @Published var showSeen = false
    @Published var dockSide: DockSide = .right
    @Published var notifyWaiting = true {
        didSet { defaults?.set(notifyWaiting, forKey: notifyWaitingKey) }
    }
    @Published var notifyBlocked = true {
        didSet { defaults?.set(notifyBlocked, forKey: notifyBlockedKey) }
    }
    @Published var notifyReady = true {
        didSet { defaults?.set(notifyReady, forKey: notifyReadyKey) }
    }
    @Published var soundEnabled = true {
        didSet { defaults?.set(soundEnabled, forKey: soundEnabledKey) }
    }
    @Published var coalesceEnabled = true {
        didSet { defaults?.set(coalesceEnabled, forKey: coalesceEnabledKey) }
    }
    @Published var muteUntil: Double = 0 {
        didSet { defaults?.set(muteUntil, forKey: muteUntilKey) }
    }
    @Published var manualReduceMotion = false {
        didSet { defaults?.set(manualReduceMotion, forKey: manualReduceMotionKey) }
    }
    @Published var showNotificationSettings = false
    @Published var focusGroup: String?

    var onLayoutChange: (() -> Void)?
    var onDragChanged: (() -> Void)?
    var onDragEnded: (() -> Void)?

    private var endpoint: EndpointInfo?
    private let defaults: UserDefaults?
    private let urlSession: URLSession
    private var timer: Timer?
    private var isFetching = false
    private var failures = 0
    private let processStartedAt = Date()
    private let notifiedDefaultsKey = "dsh.deskWidget.notified.v1"
    private var notified: Set<String>
    private var pendingNotifications = Set<String>()
    private var notificationRetryAfter: [String: Date] = [:]
    private var notificationFailureCounts: [String: Int] = [:]
    private var notifiedWaiting = Set<String>()
    private var pendingWaiting = Set<String>()
    private var waitingRetryAfter: [String: Date] = [:]
    private var pendingReadyKeys = Set<String>()
    private var readyBatchTimer: DispatchWorkItem?
    private var hasReceivedSnapshot = false
    private var focusGroupToken = 0

    init() {
        let preview = ProcessInfo.processInfo.arguments.contains("--preview")
        let store: UserDefaults? = preview ? nil : .standard
        self.defaults = store
        self.notifyWaiting = store?.object(forKey: notifyWaitingKey) as? Bool ?? true
        self.notifyBlocked = store?.object(forKey: notifyBlockedKey) as? Bool ?? true
        self.notifyReady = store?.object(forKey: notifyReadyKey) as? Bool ?? true
        self.soundEnabled = store?.object(forKey: soundEnabledKey) as? Bool ?? true
        self.coalesceEnabled = store?.object(forKey: coalesceEnabledKey) as? Bool ?? true
        self.muteUntil = store?.double(forKey: muteUntilKey) ?? 0
        self.manualReduceMotion = store?.bool(forKey: manualReduceMotionKey) ?? false
        let configuration = URLSessionConfiguration.ephemeral
        configuration.timeoutIntervalForRequest = 1.5
        configuration.timeoutIntervalForResource = 2.0
        configuration.requestCachePolicy = .reloadIgnoringLocalCacheData
        configuration.urlCache = nil
        self.urlSession = URLSession(configuration: configuration)
        let savedNotified = store?.stringArray(forKey: "dsh.deskWidget.notified.v1") ?? []
        let cleanedNotified = savedNotified.filter { !$0.hasPrefix("fixture-") }
        self.notified = Set(cleanedNotified)
        if let store, cleanedNotified.count != savedNotified.count {
            store.set(Array(self.notified), forKey: "dsh.deskWidget.notified.v1")
        }
    }

    func start() {
        endpoint = loadEndpoint()
        let newTimer = Timer(timeInterval: 0.6, repeats: true) { [weak self] _ in
            self?.tick()
        }
        RunLoop.main.add(newTimer, forMode: .common)
        timer = newTimer
        tick()
    }

    func applyPreviewSnapshot(_ value: WidgetSnapshot) {
        offline = false
        failures = 0
        hasReceivedSnapshot = true
        snapshot = value
    }

    func toggleExpanded() {
        expanded.toggle()
        if !expanded {
            showSeen = false
            showNotificationSettings = false
            clearFocusGroup()
        }
        widgetLog("toggle expanded=\(expanded)")
    }

    func collapseExpanded(reason: String) {
        guard expanded else { return }
        expanded = false
        showSeen = false
        showNotificationSettings = false
        clearFocusGroup()
        widgetLog("collapse expanded reason=\(reason)")
    }

    func openNotificationSettings() {
        if !expanded { expanded = true }
        clearFocusGroup()
        showNotificationSettings = true
    }

    func toggleMuteOneHour() {
        if isMuted {
            muteUntil = 0
        } else {
            muteUntil = Date().timeIntervalSince1970 + 3600
        }
        widgetLog("notification mute updated muted=\(isMuted)")
    }

    func resetNotificationSettings() {
        notifyWaiting = true
        notifyBlocked = true
        notifyReady = true
        soundEnabled = true
        coalesceEnabled = true
        muteUntil = 0
        widgetLog("notification settings reset to defaults")
    }

    func openGroup(_ group: String) {
        if !expanded { expanded = true }
        showNotificationSettings = false
        focusGroup = nil
        focusGroupToken += 1
        let token = focusGroupToken
        DispatchQueue.main.async { [weak self] in
            guard let self, self.expanded, self.focusGroupToken == token else { return }
            self.focusGroup = group
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [weak self] in
                guard let self, self.focusGroupToken == token else { return }
                if self.focusGroup == group { self.focusGroup = nil }
            }
        }
    }

    private func clearFocusGroup() {
        focusGroupToken += 1
        focusGroup = nil
    }

    var mood: String {
        guard !offline, let snapshot else { return "idle" }
        return snapshot.mood ?? "idle"
    }

    var headline: String {
        if offline { return "DSH 没连上" }
        if let snapshot, let headline = snapshot.headline { return headline }
        return "连接中…"
    }

    var overallTone: Color {
        guard !offline, snapshot != nil else { return colorIdle }
        return toneColor(mood)
    }

    var attention: Int {
        guard !offline, let snapshot else { return 0 }
        if let counts = snapshot.counts { return counts.attention }
        return snapshot.attention ?? 0
    }

    var isMuted: Bool {
        muteUntil > Date().timeIntervalSince1970
    }

    var mixItems: [StatusMixItem] {
        guard !offline, let snapshot else { return [] }
        let counts: WidgetCounts
        if let provided = snapshot.counts {
            counts = provided
        } else {
            let sessions = snapshot.sessions ?? []
            counts = WidgetCounts(
                waiting: sessions.filter { $0.status == "waiting" }.count,
                blocked: sessions.filter { $0.status == "blocked" }.count,
                ready: sessions.filter { $0.status == "ready" }.count,
                running: sessions.filter { $0.status == "running" }.count,
                seen: sessions.filter { $0.status == "seen" }.count
            )
        }
        let entries: [(String, String, String, Color, Int)] = [
            ("waiting", "?", "等你确认", colorAmber, counts.waiting),
            ("blocked", "!", "出错", colorRed, counts.blocked),
            ("ready", "✓", "新完成", colorMint, counts.ready),
            ("running", "▸", "进行中", colorBlue, counts.running),
        ]
        return entries.compactMap { key, glyph, label, tone, count in
            count > 0 ? StatusMixItem(id: key, glyph: glyph, label: label, tone: tone, count: count) : nil
        }
    }

    var statusHelp: String {
        if offline { return "DSH 没连上" }
        let items = mixItems
        if items.isEmpty { return headline }
        return items.map { "\($0.label) \($0.count)" }.joined(separator: "，")
            + " · 点一下\(expanded ? "收起" : "展开")活动盘"
    }

    var isLiveSnapshot: Bool {
        guard let snapshot, !offline else { return false }
        return (snapshot.initialized ?? true) && (snapshot.pendingReadOk ?? true)
    }

    private func tick() {
        if muteUntil > 0 && muteUntil <= Date().timeIntervalSince1970 {
            muteUntil = 0
        }
        if let fresh = loadEndpoint() {
            if endpoint?.token != fresh.token { widgetLog("endpoint token changed") }
            endpoint = fresh
        }
        if let endpoint, !processIsAlive(endpoint.hostPid) {
            widgetLog("DSH host process is gone; exiting")
            NSApp.terminate(nil)
            return
        }
        if endpoint == nil {
            if Date().timeIntervalSince(processStartedAt) > 8 {
                widgetLog("no endpoint file after 8s; exiting")
                exit(1)
            }
            return
        }
        refresh()
    }

    private func refresh() {
        guard !isFetching, let endpoint else { return }
        guard let url = URL(string: "http://127.0.0.1:\(endpoint.port)/state") else { return }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 1.5)
        request.setValue("Bearer \(endpoint.token)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        isFetching = true
        urlSession.dataTask(with: request) { [weak self] data, response, error in
            DispatchQueue.main.async {
                self?.finishFetch(data: data, response: response, error: error)
            }
        }.resume()
    }

    private func finishFetch(data: Data?, response: URLResponse?, error: Error?) {
        isFetching = false
        guard error == nil, let http = response as? HTTPURLResponse, http.statusCode == 200, let data else {
            registerFailure(error.map { $0.localizedDescription } ?? "HTTP error")
            return
        }
        do {
            let decoded = try JSONDecoder().decode(WidgetSnapshot.self, from: data)
            failures = 0
            if offline { offline = false }
            let listReady = decoded.listInitialized ?? decoded.initialized ?? true
            let pendingOk = decoded.pendingReadOk ?? true
            let waitingReady = listReady && pendingOk
            let baseline = !hasReceivedSnapshot && waitingReady
            if waitingReady { hasReceivedSnapshot = true }
            snapshot = decoded
            evaluateNotifications(decoded, baseline: baseline)
        } catch {
            registerFailure("decode: \(error)")
        }
    }

    private func registerFailure(_ reason: String) {
        failures += 1
        if failures == 1 {
            widgetLog("state fetch failed: \(reason)")
        }
        if failures >= 2 {
            offline = true
            snapshot = nil
        }
    }

    func evaluateNotifications(_ snapshot: WidgetSnapshot, baseline: Bool = false) {
        let arguments = ProcessInfo.processInfo.arguments
        let preview = arguments.contains("--preview")
        let qaRequested = arguments.contains("--qa-notify")
            || arguments.contains("--qa-notify-baseline")
            || arguments.contains("--qa-dry-run-notifications")
        if preview {
            if !(arguments.contains("--qa-notify") && arguments.contains("--qa-dry-run-notifications")) {
                return
            }
        } else if qaRequested {
            return
        }
        evaluateWaitingNotifications(snapshot, baseline: baseline)
        evaluateCompletionNotifications(snapshot)
    }

    private func waitingKinds(for session: WidgetSession) -> [String] {
        let known = Set((session.pending ?? []).filter { $0 == "approval" || $0 == "question" || $0 == "other" })
        return known.isEmpty ? ["other"] : known.sorted()
    }

    private func waitingKey(for session: WidgetSession) -> String {
        "\(session.id)#\(waitingKinds(for: session).joined(separator: "+"))"
    }

    private func waitingTitle(for session: WidgetSession) -> String {
        let kinds = waitingKinds(for: session)
        if kinds.contains("approval") { return "等你批准" }
        if kinds.contains("question") { return "等你回答" }
        return "等你确认"
    }

    private func waitingDataReady(_ snapshot: WidgetSnapshot) -> Bool {
        let listReady = snapshot.listInitialized ?? snapshot.initialized ?? true
        return listReady && (snapshot.pendingReadOk ?? true)
    }

    private func completionDataReady(_ snapshot: WidgetSnapshot) -> Bool {
        let initialized = snapshot.initialized ?? true
        return initialized && (snapshot.pendingReadOk ?? true) && (snapshot.readsOk ?? true)
    }

    private func evaluateWaitingNotifications(_ snapshot: WidgetSnapshot, baseline: Bool) {
        guard waitingDataReady(snapshot) else { return }
        var active = Set<String>()
        let now = Date()
        for session in snapshot.sessions ?? [] where session.status == "waiting" {
            let key = waitingKey(for: session)
            active.insert(key)
            if baseline {
                notifiedWaiting.insert(key)
                continue
            }
            if notifiedWaiting.contains(key) || pendingWaiting.contains(key) { continue }
            if let retryAfter = waitingRetryAfter[key], retryAfter > now { continue }
            if !notifyWaiting || isMuted {
                notifiedWaiting.insert(key)
                continue
            }
            pendingWaiting.insert(key)
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in
                self?.confirmWaitingNotification(key: key, sessionId: session.id)
            }
        }
        notifiedWaiting.formIntersection(active)
        let staleRetries = waitingRetryAfter.keys.filter { !active.contains($0) }
        for key in staleRetries { waitingRetryAfter.removeValue(forKey: key) }
    }

    private func confirmWaitingNotification(key: String, sessionId: String) {
        guard let snapshot else {
            pendingWaiting.remove(key)
            return
        }
        guard waitingDataReady(snapshot), let session = snapshot.sessions?.first(where: { $0.id == sessionId }) else {
            pendingWaiting.remove(key)
            return
        }
        guard session.status == "waiting", waitingKey(for: session) == key else {
            pendingWaiting.remove(key)
            return
        }
        if notifiedWaiting.contains(key) {
            pendingWaiting.remove(key)
            return
        }
        guard notifyWaiting, !isMuted else {
            pendingWaiting.remove(key)
            notifiedWaiting.insert(key)
            return
        }
        let title = waitingTitle(for: session)
        let body = "\(session.title)\n点一下，回到 DSH 处理"
        presentNotification(
            identifier: "wait-\(key)",
            title: title,
            body: body,
            sessionId: sessionId,
            kind: "waiting",
            turn: nil,
            onSuccess: { [weak self] in
                guard let self else { return }
                self.pendingWaiting.remove(key)
                self.notifiedWaiting.insert(key)
                self.notificationFailureCounts.removeValue(forKey: key)
                self.waitingRetryAfter.removeValue(forKey: key)
            },
            onFailure: { [weak self] in
                guard let self else { return }
                self.pendingWaiting.remove(key)
                if let delay = self.retryDelay(for: key) {
                    self.waitingRetryAfter[key] = Date().addingTimeInterval(delay)
                } else {
                    self.notifiedWaiting.insert(key)
                }
            }
        )
    }

    private func retryDelay(for key: String) -> TimeInterval? {
        let count = (notificationFailureCounts[key] ?? 0) + 1
        notificationFailureCounts[key] = count
        guard count <= 3 else { return nil }
        return 30 * pow(2, Double(count - 1))
    }

    private func evaluateCompletionNotifications(_ snapshot: WidgetSnapshot) {
        guard completionDataReady(snapshot) else { return }
        let now = Date()
        for session in snapshot.sessions ?? [] {
            guard session.status == "ready" || session.status == "blocked", let turn = session.completedTurn else { continue }
            let key = "\(session.id)#\(turn)"
            if notified.contains(key) || pendingNotifications.contains(key) || pendingReadyKeys.contains(key) { continue }
            if let retryAfter = notificationRetryAfter[key], retryAfter > now { continue }
            let enabled = session.status == "blocked" ? notifyBlocked : notifyReady
            if !enabled || isMuted {
                notified.insert(key)
                saveNotified()
                continue
            }
            if session.status == "ready" && coalesceEnabled {
                pendingReadyKeys.insert(key)
                if readyBatchTimer == nil {
                    let work = DispatchWorkItem { [weak self] in self?.flushReadyBatch() }
                    readyBatchTimer = work
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.85, execute: work)
                }
                continue
            }
            pendingNotifications.insert(key)
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.85) { [weak self] in
                self?.confirmNotification(sessionId: session.id, turn: turn, key: key)
            }
        }
    }

    private func confirmNotification(sessionId: String, turn: Int, key: String) {
        guard let snapshot, let session = snapshot.sessions?.first(where: { $0.id == sessionId }) else {
            pendingNotifications.remove(key)
            return
        }
        guard completionDataReady(snapshot) else {
            pendingNotifications.remove(key)
            return
        }
        guard session.status == "ready" || session.status == "blocked", session.completedTurn == turn else {
            pendingNotifications.remove(key)
            return
        }
        if notified.contains(key) {
            pendingNotifications.remove(key)
            return
        }
        let enabled = session.status == "blocked" ? notifyBlocked : notifyReady
        if !enabled || isMuted {
            pendingNotifications.remove(key)
            notified.insert(key)
            saveNotified()
            return
        }
        let isBlocked = session.status == "blocked"
        presentNotification(
            identifier: key,
            title: isBlocked ? "任务出错了" : "任务已完成",
            body: "\(session.title)\n" + (isBlocked ? "点一下，查看并处理" : "点一下，回到 DSH 那条对话"),
            sessionId: sessionId,
            kind: session.status,
            turn: turn,
            onSuccess: { [weak self] in
                guard let self else { return }
                self.pendingNotifications.remove(key)
                self.notified.insert(key)
                self.notificationFailureCounts.removeValue(forKey: key)
                self.notificationRetryAfter.removeValue(forKey: key)
                self.saveNotified()
            },
            onFailure: { [weak self] in
                guard let self else { return }
                self.pendingNotifications.remove(key)
                if let delay = self.retryDelay(for: key) {
                    self.notificationRetryAfter[key] = Date().addingTimeInterval(delay)
                } else {
                    self.notified.insert(key)
                    self.saveNotified()
                }
            }
        )
    }

    private func flushReadyBatch() {
        readyBatchTimer = nil
        let keys = pendingReadyKeys
        pendingReadyKeys.removeAll()
        guard let snapshot else { return }
        guard completionDataReady(snapshot) else { return }
        var fresh: [WidgetSession] = []
        for session in snapshot.sessions ?? [] {
            guard session.status == "ready", let turn = session.completedTurn else { continue }
            let key = "\(session.id)#\(turn)"
            guard keys.contains(key), !notified.contains(key) else { continue }
            fresh.append(session)
        }
        guard !fresh.isEmpty else { return }
        if !notifyReady || isMuted {
            for session in fresh {
                if let turn = session.completedTurn { notified.insert("\(session.id)#\(turn)") }
            }
            saveNotified()
            return
        }
        postReadyNotifications(fresh)
    }

    private func postReadyNotifications(_ sessions: [WidgetSession]) {
        let valid = sessions.filter { $0.status == "ready" && $0.completedTurn != nil }
        guard !valid.isEmpty else { return }
        let allKeys = valid.map { "\($0.id)#\($0.completedTurn ?? 0)" }
        for key in allKeys { pendingNotifications.insert(key) }
        if valid.count > 1 && coalesceEnabled {
            let titles = valid.prefix(3).map { $0.title }
            let joined = titles.joined(separator: " · ") + (valid.count > 3 ? " 等 \(valid.count) 个" : "")
            let anchor = valid[0]
            let identifier = "ready-batch-\(Int(Date().timeIntervalSince1970 * 1000))"
            presentNotification(
                identifier: identifier,
                title: "\(valid.count) 个任务已完成",
                body: "\(joined)\n点一下，查看新完成",
                sessionId: anchor.id,
                kind: "ready",
                turn: anchor.completedTurn,
                onSuccess: { [weak self] in
                    guard let self else { return }
                    for key in allKeys {
                        self.pendingNotifications.remove(key)
                        self.notified.insert(key)
                        self.notificationFailureCounts.removeValue(forKey: key)
                        self.notificationRetryAfter.removeValue(forKey: key)
                    }
                    self.saveNotified()
                },
                onFailure: { [weak self] in
                    guard let self else { return }
                    for key in allKeys {
                        self.pendingNotifications.remove(key)
                        if let delay = self.retryDelay(for: key) {
                            self.notificationRetryAfter[key] = Date().addingTimeInterval(delay)
                        } else {
                            self.notified.insert(key)
                        }
                    }
                    self.saveNotified()
                }
            )
        } else {
            for session in valid { postSingleReady(session) }
        }
    }

    private func postSingleReady(_ session: WidgetSession) {
        guard let turn = session.completedTurn else { return }
        let key = "\(session.id)#\(turn)"
        pendingNotifications.insert(key)
        presentNotification(
            identifier: key,
            title: "任务已完成",
            body: "\(session.title)\n点一下，回到 DSH 那条对话",
            sessionId: session.id,
            kind: "ready",
            turn: turn,
            onSuccess: { [weak self] in
                guard let self else { return }
                self.pendingNotifications.remove(key)
                self.notified.insert(key)
                self.notificationFailureCounts.removeValue(forKey: key)
                self.notificationRetryAfter.removeValue(forKey: key)
                self.saveNotified()
            },
            onFailure: { [weak self] in
                guard let self else { return }
                self.pendingNotifications.remove(key)
                if let delay = self.retryDelay(for: key) {
                    self.notificationRetryAfter[key] = Date().addingTimeInterval(delay)
                } else {
                    self.notified.insert(key)
                    self.saveNotified()
                }
            }
        )
    }

    private func saveNotified() {
        defaults?.set(Array(notified), forKey: notifiedDefaultsKey)
    }

    private func presentNotification(
        identifier: String,
        title: String,
        body: String,
        sessionId: String,
        kind: String,
        turn: Int?,
        onSuccess: @escaping () -> Void,
        onFailure: @escaping () -> Void
    ) {
        let arguments = ProcessInfo.processInfo.arguments
        if arguments.contains("--preview") && arguments.contains("--qa-dry-run-notifications") {
            widgetLog("notification dry-run: identifier=\(identifier) session=\(sessionId) kind=\(kind)")
            DispatchQueue.main.async { onSuccess() }
            return
        }
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = soundEnabled && !isMuted ? .default : nil
        content.threadIdentifier = "dsh-desk-widget"
        var userInfo: [String: Any] = ["sessionId": sessionId, "kind": kind]
        if let turn { userInfo["turn"] = turn }
        content.userInfo = userInfo
        let request = UNNotificationRequest(identifier: identifier, content: content, trigger: nil)
        UNUserNotificationCenter.current().add(request) { [weak self] error in
            DispatchQueue.main.async {
                guard self != nil else { return }
                if let error {
                    widgetLog("notification add failed: \(error.localizedDescription)")
                    onFailure()
                } else {
                    widgetLog("notification requested: identifier=\(identifier) session=\(sessionId) kind=\(kind)")
                    onSuccess()
                }
            }
        }
    }

    func openSession(sessionId: String) {
        if expanded {
            collapseExpanded(reason: "open-session")
        }
        guard let endpoint, let url = URL(string: "http://127.0.0.1:\(endpoint.port)/open") else { return }
        var request = URLRequest(url: url, timeoutInterval: 1.5)
        request.httpMethod = "POST"
        request.setValue("Bearer \(endpoint.token)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try? JSONSerialization.data(withJSONObject: ["sessionId": sessionId])
        urlSession.dataTask(with: request) { [weak self] _, response, error in
            if let error {
                widgetLog("open request failed: \(error.localizedDescription)")
                return
            }
            guard let http = response as? HTTPURLResponse else { return }
            DispatchQueue.main.async {
                if http.statusCode == 200 {
                    self?.activateDSH()
                } else {
                    widgetLog("open request HTTP \(http.statusCode)")
                }
            }
        }.resume()
    }

    private func activateDSH() {
        if let app = NSRunningApplication.runningApplications(withBundleIdentifier: "com.deepseek.dsh").first {
            _ = app.activate(options: [.activateAllWindows])
        }
        if let url = URL(string: "dsh://open") {
            _ = NSWorkspace.shared.open(url)
        }
    }

    deinit {
        timer?.invalidate()
        urlSession.invalidateAndCancel()
    }
}

struct PetClipSpec {
    let frameNames: [String]
    let durations: [Double]

    var total: Double {
        durations.reduce(0, +)
    }

    func frameName(at elapsed: Double) -> String {
        guard !frameNames.isEmpty else { return "pet_static_idle" }
        let span = max(total, 0.001)
        let t = max(0, elapsed).truncatingRemainder(dividingBy: span)
        var cursor = 0.0
        for (index, duration) in durations.enumerated() where index < frameNames.count {
            cursor += duration
            if t < cursor { return frameNames[index] }
        }
        return frameNames[min(frameNames.count, durations.count) - 1]
    }
}

final class PetMedia {
    static let shared = PetMedia()

    let idle = PetMedia.clip("idle", durations: Array(repeating: 0.14, count: 12))
    let running = PetMedia.clip("running", durations: [0.16, 0.21, 0.38, 0.32, 0.19])
    let waiting = PetMedia.clip("waiting", durations: [0.10, 0.11, 0.14, 0.30, 0.095, 0.22, 0.29, 0.20, 0.17])
    let ready = PetMedia.clip("ready", durations: [0.10, 0.09, 0.09, 0.095, 0.09, 0.09, 0.09, 0.095, 0.09, 0.095, 0.095, 0.105, 0.12])
    let blocked = PetMedia.clip("blocked", durations: [0.06, 0.075, 0.11, 0.115, 0.22, 0.14, 0.11, 0.10, 0.08, 0.055])
    let wave = PetMedia.clip("wave", durations: Array(repeating: 0.09, count: 10) + [0.095, 0.12])
    let blockedHold = PetMedia.clip("blockedHold", durations: [0.26, 0.36, 0.56, 0.42, 0.34, 0.30])

    private let staticFrames = [
        "idle": "pet_static_idle",
        "waiting": "pet_static_waiting",
        "running": "pet_static_running",
        "ready": "pet_static_ready",
        "blocked": "pet_static_blocked",
    ]
    private var cache: [String: NSImage] = [:]

    private init() {}

    private static func clip(_ name: String, durations: [Double]) -> PetClipSpec {
        PetClipSpec(
            frameNames: durations.indices.map { String(format: "pet_%@_%02d", name, $0) },
            durations: durations
        )
    }

    func staticFrame(for mood: String) -> String {
        staticFrames[mood] ?? "pet_static_idle"
    }

    func image(named name: String) -> NSImage? {
        if let cached = cache[name] { return cached }
        guard let url = Bundle.main.url(forResource: name, withExtension: "png"),
              let image = NSImage(contentsOf: url) else { return nil }
        cache[name] = image
        return image
    }
}

final class PetAnimator: ObservableObject {
    @Published private(set) var frameName = "pet_static_idle"

    private var timer: Timer?
    private var mood = "idle"
    private var offline = false
    private var manualReduceMotion = false
    private var sequenceStart = Date()
    private var lastReducedMotion = false
    private var started = false

    deinit {
        timer?.invalidate()
    }

    func update(mood: String, offline: Bool, manualReduceMotion: Bool) {
        let changed = mood != self.mood || offline != self.offline
        self.manualReduceMotion = manualReduceMotion
        if changed {
            self.mood = mood
            self.offline = offline
            sequenceStart = Date()
        }
        if !started {
            started = true
            let newTimer = Timer(timeInterval: 1.0 / 30.0, repeats: true) { [weak self] _ in
                self?.tick()
            }
            RunLoop.main.add(newTimer, forMode: .common)
            timer = newTimer
        }
        tick()
    }

    private func tick() {
        let reduce = manualReduceMotion || NSWorkspace.shared.accessibilityDisplayShouldReduceMotion
        if reduce != lastReducedMotion {
            lastReducedMotion = reduce
            if !reduce { sequenceStart = Date() }
        }
        let next: String
        if offline || reduce {
            next = PetMedia.shared.staticFrame(for: offline ? "idle" : mood)
        } else {
            let t = max(0, Date().timeIntervalSince(sequenceStart))
            switch mood {
            case "waiting":
                if t < PetMedia.shared.wave.total {
                    next = PetMedia.shared.wave.frameName(at: t)
                } else {
                    next = PetMedia.shared.waiting.frameName(at: t - PetMedia.shared.wave.total)
                }
            case "ready":
                if t < PetMedia.shared.ready.total {
                    next = PetMedia.shared.ready.frameName(at: t)
                } else {
                    let hold = 3.0
                    let cycle = hold + PetMedia.shared.wave.total
                    let local = (t - PetMedia.shared.ready.total).truncatingRemainder(dividingBy: cycle)
                    if local < hold {
                        next = PetMedia.shared.staticFrame(for: "ready")
                    } else {
                        next = PetMedia.shared.wave.frameName(at: local - hold)
                    }
                }
            case "blocked":
                if t < PetMedia.shared.blocked.total {
                    next = PetMedia.shared.blocked.frameName(at: t)
                } else {
                    next = PetMedia.shared.blockedHold.frameName(at: t - PetMedia.shared.blocked.total)
                }
            case "running":
                next = PetMedia.shared.running.frameName(at: t)
            default:
                next = PetMedia.shared.idle.frameName(at: t)
            }
        }
        if next != frameName { frameName = next }
    }
}

func clockText(_ milliseconds: TimeInterval, now: Date = Date()) -> String {
    let total = max(0, Int((now.timeIntervalSince1970 * 1000 - milliseconds) / 1000))
    let hours = total / 3600
    let minutes = (total % 3600) / 60
    let seconds = total % 60
    if hours > 0 {
        return String(format: "%d:%02d:%02d", hours, minutes, seconds)
    }
    return String(format: "%02d:%02d", minutes, seconds)
}

func relativeAge(_ milliseconds: TimeInterval, now: Date = Date()) -> String {
    let total = max(0, Int((now.timeIntervalSince1970 * 1000 - milliseconds) / 1000))
    if total < 60 { return "刚刚" }
    if total < 3600 { return "\(total / 60) 分钟前" }
    if total < 86400 { return "\(total / 3600) 小时前" }
    return "\(total / 86400) 天前"
}

func sessionMeta(_ session: WidgetSession, now: Date = Date()) -> String {
    let age = relativeAge(session.since, now: now)
    switch session.status {
    case "waiting":
        let pending = session.pending ?? []
        let label: String
        if pending.contains("approval") {
            label = "等你批准"
        } else if pending.contains("question") {
            label = "等你回答"
        } else {
            label = "等你确认"
        }
        return "\(label) · 已等 \(clockText(session.since, now: now))"
    case "blocked":
        return "执行出错 · \(age)"
    case "ready":
        return age
    case "running":
        return "已运行 \(clockText(session.since, now: now))"
    case "seen":
        return age
    default:
        return age
    }
}

let trayGroups: [(id: String, label: String)] = [
    ("waiting", "等你确认"),
    ("blocked", "出错"),
    ("ready", "新完成"),
    ("running", "进行中"),
]

struct TrayGroupModel: Identifiable {
    let id: String
    let label: String
    let tone: Color
    let items: [WidgetSession]
}

struct WidgetRootView: View {
    @ObservedObject var model: AppModel

    var body: some View {
        let dockLeft = model.dockSide == .left
        let keepsTop = model.expanded && model.expansionEdge == .top
        let verticalAlignment: VerticalAlignment = keepsTop ? .top : .bottom
        let horizontalAlignment: HorizontalAlignment = dockLeft ? .leading : .trailing
        HStack(alignment: verticalAlignment, spacing: widgetColumnSpacing) {
            if model.expanded && !dockLeft {
                ActivityTrayView(model: model)
                    .frame(width: widgetTraySize.width, height: widgetTraySize.height, alignment: .bottom)
            }
            PetColumnView(model: model)
                .frame(
                    width: widgetPetColumnSize.width,
                    height: widgetPetColumnSize.height,
                    alignment: dockLeft ? .bottomLeading : .bottomTrailing
                )
            if model.expanded && dockLeft {
                ActivityTrayView(model: model)
                    .frame(width: widgetTraySize.width, height: widgetTraySize.height, alignment: .bottom)
            }
        }
        .padding(widgetCanvasPadding)
        .frame(
            width: model.expanded ? widgetExpandedSize.width : widgetCollapsedSize.width,
            height: model.expanded ? widgetExpandedSize.height : widgetCollapsedSize.height,
            alignment: Alignment(horizontal: horizontalAlignment, vertical: verticalAlignment)
        )
        .preferredColorScheme(.dark)
        .background(Color.clear)
    }
}

struct PetColumnView: View {
    @ObservedObject var model: AppModel

    private var dockLeft: Bool { model.dockSide == .left }

    var body: some View {
        VStack(alignment: dockLeft ? .leading : .trailing, spacing: 2) {
            StatusCapsuleView(model: model)
            PetImageView(model: model)
                .frame(width: 190, height: 250)
                .contentShape(Rectangle())
                .gesture(
                    DragGesture(minimumDistance: 3)
                        .onChanged { _ in
                            model.onDragChanged?()
                        }
                        .onEnded { _ in
                            model.onDragEnded?()
                        }
                )
                .help("按住 DSH 桌面精灵拖动；松手会贴到所在屏幕最近的左边缘或右边缘")
        }
        .frame(
            width: widgetPetColumnSize.width,
            height: widgetPetColumnSize.height,
            alignment: dockLeft ? .bottomLeading : .bottomTrailing
        )
    }
}

struct StatusCapsuleView: View {
    @ObservedObject var model: AppModel
    @State private var hovering = false

    var body: some View {
        let items = model.mixItems
        let waiting = !model.offline && model.mood == "waiting"
        VStack(alignment: .leading, spacing: items.count > 1 ? 6 : 0) {
            Button {
                model.toggleExpanded()
            } label: {
                HStack(spacing: 8) {
                    Circle()
                        .fill(model.overallTone)
                        .frame(width: 7, height: 7)
                        .shadow(color: model.overallTone.opacity(0.55), radius: 4)
                    Text(model.headline)
                        .font(.system(size: 14.5, weight: .semibold))
                        .foregroundStyle(colorText)
                        .lineLimit(1)
                    Capsule()
                        .fill(Color.white.opacity(0.14))
                        .frame(width: 1, height: 18)
                    Image(systemName: "bell.fill")
                        .font(.system(size: 13, weight: .semibold))
                        .frame(width: 21, height: 21)
                        .foregroundStyle(model.expanded ? colorText : Color(hex: 0xC8D8FF))
                        .opacity(model.isMuted ? 0.34 : 1)
                    if model.expanded {
                        Image(systemName: "chevron.down")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(Color(hex: 0xB7C8ED))
                            .padding(.leading, 1)
                    }
                }
            }
            .buttonStyle(.plain)

            if items.count > 1 {
                HStack(spacing: 5) {
                    ForEach(items) { item in
                        Button {
                            model.openGroup(item.id)
                        } label: {
                            mixChip(item)
                        }
                        .buttonStyle(.plain)
                        .help("\(item.label) \(item.count) · 点击定位到活动盘分组")
                    }
                }
            }
        }
        .padding(.leading, 14)
        .padding(.trailing, 11)
        .padding(.vertical, 8)
        .background(
            RoundedRectangle(cornerRadius: 15, style: .continuous)
                .fill(
                    model.expanded
                        ? Color(hex: 0x1B2A4B).opacity(0.98)
                        : (hovering ? Color(hex: 0x1A2642).opacity(0.98) : Color(hex: 0x131B34).opacity(0.94))
                )
        )
        .overlay(
            RoundedRectangle(cornerRadius: 15, style: .continuous)
                .stroke(
                    waiting
                        ? colorAmber.opacity(0.44)
                        : (model.expanded ? colorBlue.opacity(0.52) : Color.white.opacity(hovering ? 0.24 : 0.13)),
                    lineWidth: 1
                )
        )
        .shadow(color: Color.black.opacity(hovering ? 0.38 : 0.32), radius: 14, x: 0, y: 9)
        .shadow(color: waiting ? colorAmber.opacity(0.16) : Color.clear, radius: 16)
        .contentShape(RoundedRectangle(cornerRadius: 15, style: .continuous))
        .onHover { hovering = $0 }
        .help(model.statusHelp)
        .fixedSize(horizontal: true, vertical: false)
    }

    private func mixChip(_ item: StatusMixItem) -> some View {
        HStack(spacing: 4) {
            Text(item.glyph)
                .font(.system(size: 10, weight: .heavy))
                .foregroundStyle(Color(hex: 0x101528))
                .frame(width: 14, height: 14)
                .background(Circle().fill(item.tone))
            Text(item.count > 99 ? "99+" : "\(item.count)")
                .font(.system(size: 11.5, weight: .bold))
                .monospacedDigit()
                .foregroundStyle(item.tone)
        }
        .padding(.leading, 4)
        .padding(.trailing, 6)
        .frame(height: 20)
        .background(
            RoundedRectangle(cornerRadius: 7, style: .continuous)
                .fill(item.tone.opacity(0.11))
        )
        .overlay(
            RoundedRectangle(cornerRadius: 7, style: .continuous)
                .stroke(item.tone.opacity(item.id == "running" ? 0.20 : 0.30), lineWidth: 1)
        )
        .opacity(item.id == "running" ? 0.82 : 1)
    }
}

struct PetImageView: View {
    @ObservedObject var model: AppModel
    @StateObject private var animator = PetAnimator()
    @State private var burstStart: Date?
    @State private var burstID = 0

    private var reduceMotion: Bool {
        model.manualReduceMotion || NSWorkspace.shared.accessibilityDisplayShouldReduceMotion
    }

    private var displayMood: String {
        model.offline ? "idle" : model.mood
    }

    var body: some View {
        ZStack(alignment: .bottom) {
            PetHaloView(mood: displayMood, reduceMotion: reduceMotion)
                .frame(width: 210, height: 210)
                .offset(y: -18)
                .allowsHitTesting(false)
            if let image = PetMedia.shared.image(named: animator.frameName) {
                Image(nsImage: image)
                    .resizable()
                    .interpolation(.high)
                    .frame(width: 272, height: 272)
                    .offset(y: 16)
            } else {
                RoundedRectangle(cornerRadius: 24)
                    .fill(Color(hex: 0x273766).opacity(0.7))
                    .frame(width: 190, height: 220)
                    .overlay(
                        Image(systemName: "questionmark.folder")
                            .font(.system(size: 40))
                            .foregroundStyle(colorMuted)
                    )
            }
            if let burstStart, !reduceMotion {
                CelebrationBurstView(start: burstStart)
                    .frame(width: 190, height: 250)
                    .allowsHitTesting(false)
            }
        }
        .frame(width: 190, height: 250, alignment: .bottom)
        .contentShape(Rectangle())
        .onAppear {
            syncAnimator()
            if displayMood == "ready" && !model.offline { startBurst() }
        }
        .onChange(of: model.mood) { _, newValue in
            syncAnimator()
            if newValue == "ready" && !model.offline { startBurst() }
        }
        .onChange(of: model.offline) { _, offline in
            syncAnimator()
            if offline { burstStart = nil }
        }
        .onChange(of: model.manualReduceMotion) { _, _ in
            syncAnimator()
            if reduceMotion { burstStart = nil }
        }
        .contextMenu {
            Button("通知设置…") { model.openNotificationSettings() }
            Button(model.isMuted ? "取消静音" : "静音 1 小时") { model.toggleMuteOneHour() }
            Button(model.manualReduceMotion ? "恢复动态效果" : "减少动态效果") {
                model.manualReduceMotion.toggle()
            }
            Divider()
            Button("退出 DSH 桌面精灵") { NSApplication.shared.terminate(nil) }
        }
        .help("按住 DSH 桌面精灵拖动；松手会贴到所在屏幕最近的左边缘或右边缘；右键可打开通知与动态效果设置")
    }

    private func syncAnimator() {
        animator.update(
            mood: model.offline ? "idle" : model.mood,
            offline: model.offline,
            manualReduceMotion: model.manualReduceMotion
        )
    }

    private func startBurst() {
        guard !reduceMotion else { return }
        burstID += 1
        let id = burstID
        burstStart = Date()
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.3) {
            if self.burstID == id { self.burstStart = nil }
        }
    }
}

struct PetHaloView: View {
    let mood: String
    let reduceMotion: Bool

    private var speed: Double {
        switch mood {
        case "waiting": return 2.8
        case "running": return 2.7
        case "ready": return 2.2
        case "blocked": return 1.9
        default: return 1.1
        }
    }

    private var strength: Double {
        mood == "idle" ? 0.05 : 0.12
    }

    var body: some View {
        let tone = toneColor(mood)
        TimelineView(.animation(minimumInterval: 1.0 / 20.0, paused: reduceMotion)) { context in
            let time = context.date.timeIntervalSinceReferenceDate
            let wave = reduceMotion ? 0.0 : sin(time * speed)
            Circle()
                .fill(
                    RadialGradient(
                        colors: [tone.opacity(strength + 0.05 * wave + 0.04), tone.opacity(0)],
                        center: .center,
                        startRadius: 4,
                        endRadius: 95
                    )
                )
                .frame(width: 196, height: 196)
                .blur(radius: 12)
                .scaleEffect(CGFloat(1.0 + 0.035 * wave))
                .opacity(mood == "idle" ? 0.45 : 0.65)
        }
    }
}

struct CelebrationBurstView: View {
    let start: Date
    private let colors: [Color] = [colorMint, Color(hex: 0xA7F2D5), colorAmber, colorBlue, colorText]

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 30.0)) { context in
            let elapsed = context.date.timeIntervalSince(start)
            if elapsed >= 0 && elapsed < 1.25 {
                let progress = min(max(elapsed / 1.1, 0), 1)
                ZStack {
                    ForEach(0..<14, id: \.self) { index in
                        let angle = Double(index) * (.pi * 2.0 / 14.0) + Double(index % 3) * 0.18
                        let distance = CGFloat(30 + (index % 5) * 9) + CGFloat(progress) * 38
                        let x = CGFloat(cos(angle)) * distance
                        let y = CGFloat(sin(angle)) * distance - CGFloat(progress) * 10
                        let size = CGFloat(4 + (index % 4))
                        Group {
                            if index % 3 == 0 {
                                Circle().fill(colors[index % colors.count])
                            } else {
                                RoundedRectangle(cornerRadius: 1.5)
                                    .fill(colors[index % colors.count])
                                    .rotationEffect(.degrees(Double(index * 37)))
                            }
                        }
                        .frame(width: size, height: size)
                        .offset(x: x, y: y)
                        .opacity(1 - progress)
                    }
                }
            }
        }
    }
}

struct ActivityTrayView: View {
    @ObservedObject var model: AppModel

    private var groups: [TrayGroupModel] {
        guard let sessions = model.snapshot?.sessions else { return [] }
        return trayGroups.compactMap { group in
            let items = sessions.filter { $0.status == group.id }
            if items.isEmpty { return nil }
            return TrayGroupModel(id: group.id, label: group.label, tone: toneColor(group.id), items: items)
        }
    }

    private var seenSessions: [WidgetSession] {
        model.snapshot?.sessions?.filter { $0.status == "seen" } ?? []
    }

    var body: some View {
        ZStack(alignment: .topTrailing) {
            RoundedRectangle(cornerRadius: 25, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [Color(hex: 0x17203F).opacity(0.95), Color(hex: 0x0C1225).opacity(0.96)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 25, style: .continuous)
                        .stroke(Color(hex: 0x9DB2FF).opacity(0.2), lineWidth: 1)
                )
                .shadow(color: Color.black.opacity(0.48), radius: 20, x: 0, y: 12)

            VStack(spacing: 0) {
                trayHeader
                ScrollViewReader { proxy in
                    ScrollView(.vertical, showsIndicators: true) {
                        VStack(alignment: .leading, spacing: 0) {
                            if model.snapshot == nil {
                                TrayOfflineView(offline: model.offline)
                            } else if groups.isEmpty && seenSessions.isEmpty {
                                TrayEmptyView()
                            } else {
                                ForEach(Array(groups.enumerated()), id: \.element.id) { index, group in
                                    if index > 0 {
                                        Rectangle()
                                            .fill(Color.white.opacity(0.055))
                                            .frame(height: 1)
                                            .padding(.top, 2)
                                    }
                                    TrayGroupView(
                                        group: group,
                                        model: model,
                                        highlighted: model.focusGroup == group.id
                                    )
                                    .id(group.id)
                                }
                                if !seenSessions.isEmpty {
                                    SeenSectionView(items: seenSessions, model: model)
                                }
                            }
                        }
                        .padding(.horizontal, 10)
                        .padding(.bottom, 6)
                    }
                    .onChange(of: model.focusGroup, initial: true) { _, newValue in
                        guard let newValue else { return }
                        withAnimation(.easeInOut(duration: 0.25)) {
                            proxy.scrollTo(newValue, anchor: .top)
                        }
                    }
                }
                trayFooter
            }
            if model.showNotificationSettings {
                NotificationSettingsView(model: model)
                    .padding(.top, 8)
                    .padding(.trailing, 10)
                    .transition(.opacity.combined(with: .scale(scale: 0.97, anchor: .topTrailing)))
            }
        }
        .animation(.easeOut(duration: 0.16), value: model.showNotificationSettings)
    }

    private var trayHeader: some View {
        HStack(alignment: .center, spacing: 9) {
            Text("活动")
                .font(.system(size: 21, weight: .bold))
                .foregroundStyle(colorText)
            Text("ACTIVITY")
                .font(.system(size: 10, weight: .semibold))
                .tracking(1.8)
                .foregroundStyle(Color(hex: 0x6F83B2))
            Spacer()
            HStack(spacing: 6) {
                Circle()
                    .fill(model.offline || !model.isLiveSnapshot ? colorIdle : colorMint)
                    .frame(width: 6, height: 6)
                Text(model.offline ? "重连中" : (model.snapshot == nil ? "连接中" : (model.isLiveSnapshot ? "实时" : "同步中")))
                    .font(.system(size: 11.5))
                    .foregroundStyle(Color(hex: 0x8EA1C9))
            }
            Button {
                model.showNotificationSettings.toggle()
            } label: {
                ZStack(alignment: .topTrailing) {
                    Image(systemName: model.isMuted ? "bell.slash.fill" : "bell.fill")
                        .font(.system(size: 12.5, weight: .semibold))
                        .foregroundStyle(model.showNotificationSettings ? colorText : Color(hex: 0xA9BBDF))
                        .frame(width: 27, height: 27)
                        .background(
                            RoundedRectangle(cornerRadius: 9, style: .continuous)
                                .fill(Color.white.opacity(model.showNotificationSettings ? 0.12 : 0.035))
                        )
                        .overlay(
                            RoundedRectangle(cornerRadius: 9, style: .continuous)
                                .stroke(Color.white.opacity(0.12), lineWidth: 1)
                        )
                    if model.isMuted {
                        Circle()
                            .fill(colorAmber)
                            .frame(width: 7, height: 7)
                            .offset(x: 1, y: -1)
                    }
                }
            }
            .buttonStyle(.plain)
            .help("通知设置")
        }
        .padding(.horizontal, 20)
        .padding(.top, 14)
        .padding(.bottom, 3)
    }

    private var trayFooter: some View {
        VStack(spacing: 0) {
            Rectangle()
                .fill(Color.white.opacity(0.06))
                .frame(height: 1)
            HStack(spacing: 6) {
                Image(systemName: "arrow.up.right.circle")
                    .font(.system(size: 13))
                Text("点一条，回到对应的 DSH 对话")
                    .font(.system(size: 12))
            }
            .foregroundStyle(Color(hex: 0x7F91BA))
            .padding(.top, 10)
            .padding(.bottom, 14)
        }
    }
}

struct NotificationSettingsView: View {
    @ObservedObject var model: AppModel

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 8) {
                Text("通知设置")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(colorText)
                Spacer()
                Button {
                    model.showNotificationSettings = false
                } label: {
                    Image(systemName: "xmark")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(Color(hex: 0x95A7CA))
                        .frame(width: 24, height: 24)
                        .background(RoundedRectangle(cornerRadius: 8).fill(Color.clear))
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 4)
            .padding(.bottom, 6)

            VStack(spacing: 2) {
                toggleRow(
                    title: "等你确认 / 回答",
                    subtitle: "有事情卡住时提醒我",
                    isOn: $model.notifyWaiting
                )
                toggleRow(
                    title: "出错",
                    subtitle: "任务执行失败时提醒我",
                    isOn: $model.notifyBlocked
                )
                toggleRow(
                    title: "新完成",
                    subtitle: "任务完成时提醒我",
                    isOn: $model.notifyReady
                )
                toggleRow(
                    title: "提示音",
                    subtitle: "系统通知是否带提示音",
                    isOn: $model.soundEnabled
                )
                toggleRow(
                    title: "合并短时间内的多条完成",
                    subtitle: "避免连续弹很多通知",
                    isOn: $model.coalesceEnabled
                )
            }

            HStack(spacing: 7) {
                Button(model.isMuted ? "取消静音" : "静音 1 小时") {
                    model.toggleMuteOneHour()
                }
                .buttonStyle(.plain)
                .font(.system(size: 12, weight: .semibold))
                .foregroundStyle(Color(hex: 0xC6D4F1))
                .frame(maxWidth: .infinity)
                .frame(height: 31)
                .background(
                    RoundedRectangle(cornerRadius: 9, style: .continuous)
                        .fill(Color.white.opacity(0.04))
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 9, style: .continuous)
                        .stroke(Color(hex: 0x9DB1FF).opacity(0.20), lineWidth: 1)
                )

                Button("恢复默认") {
                    model.resetNotificationSettings()
                }
                .buttonStyle(.plain)
                .font(.system(size: 12, weight: .semibold))
                .foregroundStyle(Color(hex: 0xC6D4F1))
                .frame(maxWidth: .infinity)
                .frame(height: 31)
                .background(
                    RoundedRectangle(cornerRadius: 9, style: .continuous)
                        .fill(Color.white.opacity(0.04))
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 9, style: .continuous)
                        .stroke(Color(hex: 0x9DB1FF).opacity(0.20), lineWidth: 1)
                )
            }
            .padding(.top, 9)
            .padding(.horizontal, 4)

            Text("切换立即生效，保存在本机。")
                .font(.system(size: 10.5))
                .foregroundStyle(Color(hex: 0x64769E))
                .padding(.top, 8)
                .padding(.horizontal, 4)
        }
        .padding(14)
        .frame(width: 296)
        .background(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [Color(hex: 0x18213F).opacity(0.985), Color(hex: 0x0D1429).opacity(0.985)],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
        )
        .overlay(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .stroke(Color(hex: 0xA1B6FF).opacity(0.25), lineWidth: 1)
        )
        .shadow(color: Color.black.opacity(0.52), radius: 26, x: 0, y: 12)
    }

    private func toggleRow(title: String, subtitle: String, isOn: Binding<Bool>) -> some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 1) {
                Text(title)
                    .font(.system(size: 12.8, weight: .semibold))
                    .foregroundStyle(Color(hex: 0xE1EAFF))
                Text(subtitle)
                    .font(.system(size: 11))
                    .foregroundStyle(Color(hex: 0x7D90B7))
            }
            Spacer(minLength: 4)
            Button {
                isOn.wrappedValue.toggle()
            } label: {
                ZStack(alignment: isOn.wrappedValue ? .trailing : .leading) {
                    Capsule()
                        .fill(isOn.wrappedValue ? colorBlue.opacity(0.85) : Color(hex: 0x8497C4).opacity(0.30))
                        .frame(width: 36, height: 21)
                    Circle()
                        .fill(Color.white)
                        .frame(width: 15, height: 15)
                        .padding(3)
                        .shadow(color: Color.black.opacity(0.28), radius: 2, y: 2)
                }
                .animation(.easeOut(duration: 0.16), value: isOn.wrappedValue)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(title)
            .accessibilityValue(isOn.wrappedValue ? "开" : "关")
        }
        .padding(.horizontal, 4)
        .padding(.vertical, 7)
    }
}

struct TrayGroupView: View {
    let group: TrayGroupModel
    @ObservedObject var model: AppModel
    var highlighted: Bool = false

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 8) {
                Circle()
                    .fill(group.tone)
                    .frame(width: 7, height: 7)
                    .shadow(color: group.tone.opacity(0.35), radius: 3)
                Text(group.label)
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(group.tone)
                Text("\(group.items.count)")
                    .font(.system(size: 10.5, weight: .bold))
                    .foregroundStyle(group.tone)
                    .padding(.horizontal, 6)
                    .padding(.vertical, 1)
                    .background(Capsule().fill(group.tone.opacity(0.14)))
                Spacer()
            }
            .padding(.horizontal, 10)
            .padding(.top, 8)
            .padding(.bottom, 5)

            ForEach(group.items) { item in
                TaskRowView(session: item) {
                    model.openSession(sessionId: item.id)
                }
            }
        }
        .background(
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(highlighted ? group.tone.opacity(0.11) : Color.clear)
        )
        .animation(.easeInOut(duration: 0.22), value: highlighted)
    }
}

struct TaskRowView: View {
    let session: WidgetSession
    let onTap: () -> Void
    @State private var hovering = false

    var body: some View {
        Button(action: onTap) {
            HStack(alignment: .center, spacing: 10) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(session.title)
                        .font(.system(size: session.status == "seen" ? 13.5 : 14.5, weight: session.status == "seen" ? .regular : .medium))
                        .foregroundStyle(session.status == "seen" ? Color(hex: 0xB0BEDB) : colorText)
                        .lineLimit(2)
                        .multilineTextAlignment(.leading)
                    Text(sessionMeta(session))
                        .font(.system(size: 11.8))
                        .foregroundStyle(Color(hex: 0x8698C0))
                        .lineLimit(1)
                }
                Spacer(minLength: 4)
                Image(systemName: "chevron.right")
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(Color(hex: 0x6F84B6))
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .frame(maxWidth: .infinity, alignment: .leading)
            .contentShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            .background(
                RoundedRectangle(cornerRadius: 12, style: .continuous)
                    .fill(hovering ? Color.white.opacity(0.06) : Color.clear)
            )
        }
        .buttonStyle(.plain)
        .onHover { hovering = $0 }
        .opacity(session.status == "seen" ? 0.58 : 1)
    }
}

struct SeenSectionView: View {
    let items: [WidgetSession]
    @ObservedObject var model: AppModel

    var body: some View {
        VStack(spacing: 0) {
            Button {
                withAnimation(.easeInOut(duration: 0.16)) {
                    model.showSeen.toggle()
                }
            } label: {
                HStack(spacing: 8) {
                    Circle()
                        .fill(Color(hex: 0x5E6D94))
                        .frame(width: 7, height: 7)
                    Text("已看过")
                        .font(.system(size: 12.5, weight: .semibold))
                        .foregroundStyle(Color(hex: 0x8193BA))
                    Text("\(items.count)")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(Color(hex: 0x8193BA))
                    Text("不用管了")
                        .font(.system(size: 11.5))
                        .foregroundStyle(Color(hex: 0x5F7096))
                        .padding(.leading, 2)
                    Spacer()
                    Image(systemName: model.showSeen ? "chevron.up" : "chevron.down")
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(Color(hex: 0x8193BA))
                }
                .padding(.horizontal, 12)
                .padding(.vertical, 9)
                .background(
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .fill(Color.white.opacity(0.02))
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .stroke(Color.white.opacity(0.06), lineWidth: 1)
                )
            }
            .buttonStyle(.plain)
            .padding(.horizontal, 10)
            .padding(.top, 8)
            .padding(.bottom, 6)

            if model.showSeen {
                ForEach(items) { item in
                    TaskRowView(session: item) {
                        model.openSession(sessionId: item.id)
                    }
                }
            }
        }
    }
}

struct TrayEmptyView: View {
    var body: some View {
        VStack(spacing: 4) {
            Text("z z")
                .font(.system(size: 42, weight: .bold))
                .tracking(5)
                .foregroundStyle(colorBlue.opacity(0.9))
                .padding(.bottom, 3)
            Text("现在很安静")
                .font(.system(size: 18, weight: .semibold))
                .foregroundStyle(colorText)
            Text("有新动静，DSH 桌面精灵会提醒你。")
                .font(.system(size: 13))
                .foregroundStyle(Color(hex: 0x8EA3CC))
        }
        .frame(maxWidth: .infinity)
        .padding(.top, 70)
        .padding(.bottom, 70)
    }
}

struct TrayOfflineView: View {
    let offline: Bool

    var body: some View {
        VStack(spacing: 6) {
            Image(systemName: "wifi.exclamationmark")
                .font(.system(size: 30, weight: .semibold))
                .foregroundStyle(colorMuted)
                .padding(.bottom, 4)
            Text(offline ? "小鲸鱼连不上 DSH" : "正在游过来…")
                .font(.system(size: 18, weight: .semibold))
                .foregroundStyle(colorText)
            Text(offline ? "插件重连后会自动恢复。" : "正在找本机的会话状态。")
                .font(.system(size: 13))
                .foregroundStyle(Color(hex: 0x8EA3CC))
        }
        .frame(maxWidth: .infinity)
        .padding(.top, 75)
        .padding(.bottom, 75)
    }
}

final class WidgetWindowController {
    let model: AppModel
    let panel: NSPanel
    private let hosting: NSHostingView<WidgetRootView>
    private var moveObserver: NSObjectProtocol?
    private var screenObserver: NSObjectProtocol?
    private var mouseDownMonitor: Any?
    private var outsideMouseDownMonitor: Any?
    private var isProgrammatic = false
    private var dragStartOrigin: NSPoint?
    private var dragStartMouse: NSPoint?
    private var isDragging = false
    private let anchorXKey = "dsh.deskWidget.anchorX.v1"
    private let anchorYKey = "dsh.deskWidget.anchorY.v1"
    private let dockSideKey = "dsh.deskWidget.dockSide.v2"
    private let edgeMargin: CGFloat = widgetEdgeMargin

    init(model: AppModel) {
        self.model = model
        let initialRect = NSRect(origin: .zero, size: widgetCollapsedSize)
        self.panel = NSPanel(
            contentRect: initialRect,
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        self.hosting = NSHostingView(rootView: WidgetRootView(model: model))
        configurePanel()
        model.onLayoutChange = { [weak self] in
            self?.layoutForCurrentSize()
        }
        model.onDragChanged = { [weak self] in
            self?.handleDrag()
        }
        model.onDragEnded = { [weak self] in
            self?.finishDrag()
        }
        mouseDownMonitor = NSEvent.addLocalMonitorForEvents(matching: .leftMouseDown) { [weak self] event in
            guard let self, event.window === self.panel else { return event }
            if self.model.expanded {
                let point = self.panel.convertPoint(toScreen: event.locationInWindow)
                if !WidgetGeometry.isPointOnExpandedSurface(
                    point,
                    windowFrame: self.panel.frame,
                    side: self.model.dockSide,
                    edge: self.model.expansionEdge
                ) {
                    self.dismissForOutsideClick(at: point, source: "window-blank")
                    return event
                }
            }
            self.dragStartOrigin = self.panel.frame.origin
            self.dragStartMouse = NSEvent.mouseLocation
            self.isDragging = false
            return event
        }
        moveObserver = NotificationCenter.default.addObserver(
            forName: NSWindow.didMoveNotification,
            object: panel,
            queue: .main
        ) { [weak self] _ in
            guard let self, !self.isProgrammatic else { return }
            self.saveCurrentPlacement(frame: self.panel.frame, side: self.model.dockSide)
        }
        screenObserver = NotificationCenter.default.addObserver(
            forName: NSApplication.didChangeScreenParametersNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            self?.handleScreenChange()
        }
        placeAtSavedOrFallback()
        panel.orderFrontRegardless()
    }

    deinit {
        if let moveObserver {
            NotificationCenter.default.removeObserver(moveObserver)
        }
        if let screenObserver {
            NotificationCenter.default.removeObserver(screenObserver)
        }
        if let mouseDownMonitor {
            NSEvent.removeMonitor(mouseDownMonitor)
        }
        if let outsideMouseDownMonitor {
            NSEvent.removeMonitor(outsideMouseDownMonitor)
        }
    }

    private func configurePanel() {
        panel.isFloatingPanel = true
        panel.level = .floating
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .ignoresCycle]
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.hidesOnDeactivate = false
        panel.isMovableByWindowBackground = false
        panel.isReleasedWhenClosed = false
        panel.titleVisibility = .hidden
        panel.titlebarAppearsTransparent = true
        panel.becomesKeyOnlyIfNeeded = true
        panel.acceptsMouseMovedEvents = true
        hosting.frame = NSRect(origin: .zero, size: widgetCollapsedSize)
        hosting.autoresizingMask = [.width, .height]
        panel.contentView = hosting
    }

    private func savedPlacement() -> (side: DockSide, anchor: CGPoint)? {
        let defaults = UserDefaults.standard
        guard defaults.object(forKey: anchorXKey) != nil, defaults.object(forKey: anchorYKey) != nil else {
            return nil
        }
        let side = DockSide(rawValue: defaults.string(forKey: dockSideKey) ?? "") ?? .right
        let anchor = CGPoint(x: defaults.double(forKey: anchorXKey), y: defaults.double(forKey: anchorYKey))
        return (side, anchor)
    }

    private func frameForAnchor(_ anchor: CGPoint, side: DockSide, size: CGSize) -> NSRect {
        let x = side == .right ? anchor.x - size.width : anchor.x
        return NSRect(x: x, y: anchor.y, width: size.width, height: size.height)
    }

    private func savePlacement(frame: NSRect, side: DockSide, anchorY: CGFloat? = nil) {
        let defaults = UserDefaults.standard
        defaults.set(side == .right ? frame.maxX : frame.minX, forKey: anchorXKey)
        defaults.set(anchorY ?? frame.minY, forKey: anchorYKey)
        defaults.set(side.rawValue, forKey: dockSideKey)
    }

    private func saveCurrentPlacement(frame: NSRect, side: DockSide) {
        let anchorY = model.expanded
            ? WidgetGeometry.collapsedFrame(from: frame, side: side, edge: model.expansionEdge).minY
            : frame.minY
        savePlacement(frame: frame, side: side, anchorY: anchorY)
    }

    private func installOutsideClickMonitor() {
        guard outsideMouseDownMonitor == nil else { return }
        outsideMouseDownMonitor = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown]) { [weak self] event in
            let point = event.locationInWindow
            DispatchQueue.main.async { [weak self] in
                self?.dismissForOutsideClick(at: point, source: "outside-app")
            }
        }
        if outsideMouseDownMonitor == nil {
            widgetLog("outside click monitor unavailable")
        }
    }

    private func removeOutsideClickMonitor() {
        guard let outsideMouseDownMonitor else { return }
        NSEvent.removeMonitor(outsideMouseDownMonitor)
        self.outsideMouseDownMonitor = nil
    }

    private func dismissForOutsideClick(at point: NSPoint, source: String) {
        let onSurface = WidgetGeometry.isPointOnExpandedSurface(
            point,
            windowFrame: panel.frame,
            side: model.dockSide,
            edge: model.expansionEdge
        )
        guard model.expanded, !isDragging else { return }
        guard !onSurface else { return }
        model.collapseExpanded(reason: "outside-click:\(source)")
    }

    func simulateOutsideClickProbe(_ label: String) {
        let frame = panel.frame
        let point: NSPoint
        if label == "surface" {
            let tray = WidgetGeometry.trayFrame(in: frame, side: model.dockSide)
            point = NSPoint(x: tray.midX, y: tray.midY)
        } else {
            point = NSPoint(x: frame.minX + 5, y: frame.minY + 5)
        }
        dismissForOutsideClick(at: point, source: "preview-\(label)")
        widgetLog("qa outside-click probe=\(label) expanded=\(model.expanded)")
    }

    private func overlapArea(_ first: NSRect, _ second: NSRect) -> CGFloat {
        let width = max(0, min(first.maxX, second.maxX) - max(first.minX, second.minX))
        let height = max(0, min(first.maxY, second.maxY) - max(first.minY, second.minY))
        return width * height
    }

    private func screenForFrame(_ frame: NSRect) -> NSScreen? {
        let screens = NSScreen.screens
        var best: NSScreen?
        var bestArea: CGFloat = -1
        for screen in screens {
            let area = overlapArea(frame, screen.frame)
            if area > bestArea {
                bestArea = area
                best = screen
            }
        }
        if let best, bestArea > 0 { return best }
        return NSScreen.main ?? screens.first
    }

    private func snappedPlacement(for frame: NSRect) -> (NSRect, DockSide) {
        guard let screen = screenForFrame(frame) else { return (frame, .right) }
        let visible = screen.visibleFrame
        let leftDistance = abs(frame.minX - (visible.minX + edgeMargin))
        let rightDistance = abs(frame.maxX - (visible.maxX - edgeMargin))
        let side: DockSide = leftDistance < rightDistance ? .left : .right
        let lowerX = visible.minX + edgeMargin
        let upperX = max(lowerX, visible.maxX - edgeMargin - frame.width)
        let wantedX = side == .left ? lowerX : visible.maxX - edgeMargin - frame.width
        let x = min(max(wantedX, lowerX), upperX)
        let lowerY = visible.minY + edgeMargin
        let upperY = max(lowerY, visible.maxY - edgeMargin - frame.height)
        let y = min(max(frame.minY, lowerY), upperY)
        return (NSRect(x: x, y: y, width: frame.width, height: frame.height), side)
    }

    private func setFrame(_ frame: NSRect) {
        isProgrammatic = true
        panel.setFrame(frame, display: true)
        isProgrammatic = false
    }

    private func placeAtSavedOrFallback() {
        if let saved = savedPlacement() {
            let proposed = frameForAnchor(saved.anchor, side: saved.side, size: widgetCollapsedSize)
            let (frame, side) = snappedPlacement(for: proposed)
            model.dockSide = side
            setFrame(frame)
            savePlacement(frame: frame, side: side)
            return
        }
        let screen = NSScreen.main ?? NSScreen.screens.first
        guard let screen else { return }
        let visible = screen.visibleFrame
        let frame = NSRect(
            x: visible.maxX - edgeMargin - widgetCollapsedSize.width,
            y: visible.minY + edgeMargin,
            width: widgetCollapsedSize.width,
            height: widgetCollapsedSize.height
        )
        model.dockSide = .right
        setFrame(frame)
        savePlacement(frame: frame, side: .right)
    }

    private func handleDrag() {
        guard let start = dragStartOrigin, let startMouse = dragStartMouse else {
            dragStartOrigin = panel.frame.origin
            dragStartMouse = NSEvent.mouseLocation
            return
        }
        isDragging = true
        let mouse = NSEvent.mouseLocation
        let moved = NSRect(
            x: start.x + mouse.x - startMouse.x,
            y: start.y + mouse.y - startMouse.y,
            width: panel.frame.width,
            height: panel.frame.height
        )
        setFrame(moved)
    }

    private func finishDrag() {
        guard isDragging else {
            dragStartOrigin = nil
            dragStartMouse = nil
            return
        }
        handleDrag()
        if let start = dragStartOrigin, let startMouse = dragStartMouse {
            let mouse = NSEvent.mouseLocation
            widgetLog("drag pointerDelta=(\(Int(mouse.x - startMouse.x)),\(Int(mouse.y - startMouse.y))) originFrom=(\(Int(start.x)),\(Int(start.y))) originTo=(\(Int(panel.frame.minX)),\(Int(panel.frame.minY)))")
        }
        dragStartOrigin = nil
        dragStartMouse = nil
        isDragging = false
        snapCurrentFrame()
    }

    func simulateDrag(translation: CGSize) {
        guard !isDragging else { return }
        let moved = NSRect(
            x: panel.frame.minX + translation.width,
            y: panel.frame.minY - translation.height,
            width: panel.frame.width,
            height: panel.frame.height
        )
        setFrame(moved)
        snapCurrentFrame()
    }

    private func snapCurrentFrame() {
        let (frame, side) = snappedPlacement(for: panel.frame)
        model.dockSide = side
        setFrame(frame)
        saveCurrentPlacement(frame: frame, side: side)
        widgetLog("drag snapped side=\(side.rawValue) x=\(Int(frame.minX)) y=\(Int(frame.minY)) width=\(Int(frame.width)) height=\(Int(frame.height))")
    }

    private func handleScreenChange() {
        guard !isDragging else { return }
        let (frame, side) = snappedPlacement(for: panel.frame)
        model.dockSide = side
        setFrame(frame)
        saveCurrentPlacement(frame: frame, side: side)
        widgetLog("screen change snapped side=\(side.rawValue) x=\(Int(frame.minX)) y=\(Int(frame.minY)) width=\(Int(frame.width)) height=\(Int(frame.height))")
    }

    private func layoutForCurrentSize() {
        let current = panel.frame
        let side = model.dockSide
        let proposed: NSRect
        if model.expanded {
            let visible = screenForFrame(current)?.visibleFrame ?? current
            let edge = WidgetGeometry.expansionEdge(
                collapsedFrame: current,
                visibleFrame: visible,
                edgeMargin: edgeMargin
            )
            model.expansionEdge = edge
            proposed = WidgetGeometry.expandedFrame(from: current, side: side, edge: edge)
        } else {
            proposed = WidgetGeometry.collapsedFrame(
                from: current,
                side: side,
                edge: model.expansionEdge
            )
        }
        let (frame, resolvedSide) = snappedPlacement(for: proposed)
        model.dockSide = resolvedSide
        setFrame(frame)
        saveCurrentPlacement(frame: frame, side: resolvedSide)
        if model.expanded {
            installOutsideClickMonitor()
        } else {
            removeOutsideClickMonitor()
        }
        if !WidgetGeometry.fitsInVisibleArea(frame, visibleFrame: screenForFrame(frame)?.visibleFrame ?? frame, edgeMargin: edgeMargin) {
            widgetLog("layout warning: frame outside visible bounds")
        }
        widgetLog("layout expanded=\(model.expanded) edge=\(model.expansionEdge.rawValue) side=\(resolvedSide.rawValue) x=\(Int(frame.minX)) y=\(Int(frame.minY)) width=\(Int(frame.width)) height=\(Int(frame.height))")
    }

}

final class WidgetAppDelegate: NSObject, NSApplicationDelegate, UNUserNotificationCenterDelegate {
    private var model: AppModel?
    private var windowController: WidgetWindowController?

    func applicationDidFinishLaunching(_ notification: Notification) {
        let preview = ProcessInfo.processInfo.arguments.contains("--preview")
        let center = UNUserNotificationCenter.current()
        center.delegate = self
        if !preview {
            center.requestAuthorization(options: [.alert, .sound]) { granted, error in
                if let error {
                    widgetLog("notification authorization error: \(error.localizedDescription)")
                } else {
                    widgetLog("notification authorization granted=\(granted)")
                }
            }
        }
        let newModel = AppModel()
        model = newModel
        windowController = WidgetWindowController(model: newModel)
        let arguments = ProcessInfo.processInfo.arguments
        var usedFixture = false
        var fixtureSnapshot: WidgetSnapshot?
        if preview, let index = arguments.firstIndex(of: "--fixture"), index + 1 < arguments.count,
           let data = try? Data(contentsOf: URL(fileURLWithPath: arguments[index + 1])),
           let decoded = try? JSONDecoder().decode(WidgetSnapshot.self, from: data) {
            usedFixture = true
            fixtureSnapshot = decoded
            newModel.applyPreviewSnapshot(decoded)
        }
        if preview && arguments.contains("--expanded") {
            newModel.expanded = true
        }
        if preview && arguments.contains("--show-seen") {
            newModel.showSeen = true
        }
        if preview && arguments.contains("--settings") {
            newModel.showNotificationSettings = true
        }
        if !usedFixture {
            newModel.start()
        }
        if preview, arguments.contains("--qa-notify"), let fixture = fixtureSnapshot {
            let baseline = arguments.contains("--qa-notify-baseline")
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
                newModel.evaluateNotifications(fixture, baseline: baseline)
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 2.4) {
                newModel.evaluateNotifications(fixture, baseline: baseline)
            }
        }
        if preview, let index = arguments.firstIndex(of: "--drag-translate"), index + 1 < arguments.count {
            let parts = arguments[index + 1].split(separator: ",").map { part -> Double? in
                if part.hasPrefix("m") { return Double(part.dropFirst()).map { -$0 } }
                return Double(part)
            }
            if parts.count == 2, let width = parts[0], let height = parts[1] {
                DispatchQueue.main.asyncAfter(deadline: .now() + 1.4) {
                    self.windowController?.simulateDrag(translation: CGSize(width: width, height: height))
                }
            }
        }
        if preview && arguments.contains("--toggle-test") {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) {
                newModel.toggleExpanded()
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 3.0) {
                newModel.toggleExpanded()
            }
        }
        if preview && arguments.contains("--blank-click-test") {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) {
                newModel.toggleExpanded()
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.8) {
                self.windowController?.simulateOutsideClickProbe("surface")
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 2.6) {
                self.windowController?.simulateOutsideClickProbe("blank")
            }
        }
        if preview, let index = arguments.firstIndex(of: "--open-session"), index + 1 < arguments.count {
            let target = arguments[index + 1]
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
                newModel.openSession(sessionId: target)
            }
        }
    }

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        var options: UNNotificationPresentationOptions = [.banner]
        if notification.request.content.sound != nil {
            options.insert(.sound)
        }
        completionHandler(options)
    }

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        didReceive response: UNNotificationResponse,
        withCompletionHandler completionHandler: @escaping () -> Void
    ) {
        defer { completionHandler() }
        let info = response.notification.request.content.userInfo
        guard response.actionIdentifier == UNNotificationDefaultActionIdentifier,
              let sessionId = info["sessionId"] as? String else { return }
        DispatchQueue.main.async { [weak self] in
            self?.model?.openSession(sessionId: sessionId)
        }
    }
}

@main
struct DshDesktopSpriteMain {
    static func main() {
        let preview = ProcessInfo.processInfo.arguments.contains("--preview")
        let lock = InstanceLock()
        if !preview && !lock.acquire() {
            widgetLog("another widget instance holds the lock; exiting")
            exit(1)
        }
        let app = NSApplication.shared
        app.setActivationPolicy(.accessory)
        let delegate = WidgetAppDelegate()
        app.delegate = delegate
        withExtendedLifetime((delegate, lock)) {
            app.run()
        }
    }
}
