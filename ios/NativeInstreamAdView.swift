import UIKit
import AdgeistKit
import React

@objc public protocol NativeInstreamAdDelegate: NSObjectProtocol {
    @objc(onPlayerRequest:action:) func onPlayerRequest(_ view: NativeInstreamAdView, action: String)
    @objc(onBreakChange:active:) func onBreakChange(_ view: NativeInstreamAdView, active: Bool)
}

@objc public protocol NativeInstreamAdInfoDelegate: NSObjectProtocol {
    @objc(onContentHeightChange:height:) func onContentHeightChange(_ view: NativeInstreamAdInfoView, height: Double)
}

@MainActor
final class ReactPlayerAdapter: AdgeistPlayerAdapter {
    private let onRequest: (String) -> Void
    private var position: TimeInterval = 0
    private var length: TimeInterval?
    private var playing = false
    private var muted = false

    init(onRequest: @escaping (String) -> Void) {
        self.onRequest = onRequest
    }

    func update(currentTime: Double, duration: Double, isPlaying: Bool, isMuted: Bool) {
        position = currentTime.isFinite && currentTime > 0 ? currentTime : 0
        length = duration.isFinite && duration > 0 ? duration : nil
        playing = isPlaying
        muted = isMuted
    }

    var currentTime: TimeInterval { position }
    var duration: TimeInterval? { length }
    var isPlaying: Bool { playing }
    var isMuted: Bool { muted }

    func pause() {
        playing = false
        onRequest("pause")
    }

    func play() {
        onRequest("play")
    }
}

@MainActor
enum InstreamRegistry {
    private final class WeakHost {
        weak var view: NativeInstreamAdView?
        init(_ view: NativeInstreamAdView) { self.view = view }
    }

    private final class WeakInfo {
        weak var view: NativeInstreamAdInfoView?
        init(_ view: NativeInstreamAdInfoView) { self.view = view }
    }

    private static var hosts: [WeakHost] = []
    private static var infoViews: [String: WeakInfo] = [:]

    static func addHost(_ host: NativeInstreamAdView) {
        prune()
        if !hosts.contains(where: { $0.view === host }) {
            hosts.append(WeakHost(host))
        }
    }

    static func removeHost(_ host: NativeInstreamAdView) {
        hosts.removeAll { $0.view == nil || $0.view === host }
    }

    static func infoView(_ id: String?) -> NativeInstreamAdInfoView? {
        guard let id else { return nil }
        return infoViews[id]?.view
    }

    static func setInfoView(_ id: String?, previous: String?, view: NativeInstreamAdInfoView) {
        if let previous, infoViews[previous]?.view === view {
            infoViews.removeValue(forKey: previous)
            notifyHosts(previous)
        }
        if let id {
            infoViews[id] = WeakInfo(view)
            notifyHosts(id)
        }
    }

    private static func notifyHosts(_ id: String) {
        prune()
        hosts.compactMap(\.view).filter { $0.infoViewID == id }.forEach { $0.refreshInfoHost() }
    }

    private static func prune() {
        hosts.removeAll { $0.view == nil }
        infoViews = infoViews.filter { $0.value.view != nil }
    }
}

@objc(NativeInstreamAdView)
@objcMembers
public class NativeInstreamAdView: UIView {

    public var adUnitID: String? { didSet { scheduleApply() } }
    public var breaks: String? { didSet { scheduleApply() } }
    public var live: Bool = false { didSet { scheduleApply() } }
    public var infoViewID: String? {
        didSet {
            if oldValue != infoViewID { refreshInfoHost() }
        }
    }

    public var onPlayerRequest: ((_ body: [String: Any]) -> Void)?
    public var onBreakChange: ((_ body: [String: Any]) -> Void)?

    public weak var delegate: NativeInstreamAdDelegate?

    public private(set) var breakActive = false

    private lazy var adapter = ReactPlayerAdapter { [weak self] action in
        self?.emitPlayerRequest(action)
    }
    private var session: InstreamSession?
    private var sessionConfig: String?
    private var applyScheduled = false

    public override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = .clear
        clipsToBounds = true
        InstreamRegistry.addHost(self)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    public override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        guard breakActive else { return nil }
        return super.hitTest(point, with: event)
    }

    public override func didMoveToWindow() {
        super.didMoveToWindow()
        if window != nil {
            InstreamRegistry.addHost(self)
            session?.setHost(self)
            refreshInfoHost()
        } else {
            session?.setHost(nil)
        }
    }

    public override func didAddSubview(_ subview: UIView) {
        super.didAddSubview(subview)
        syncBreakState(active: true)
    }

    public override func willRemoveSubview(_ subview: UIView) {
        super.willRemoveSubview(subview)
        syncBreakState(active: subviews.count > 1)
    }

    public func updatePlayback(currentTime: Double, duration: Double, isPlaying: Bool, isMuted: Bool) {
        adapter.update(currentTime: currentTime, duration: duration, isPlaying: isPlaying, isMuted: isMuted)
    }

    public func showBreakNow() {
        session?.showBreakNow()
    }

    public func reset() {
        session?.detach()
        session = nil
        sessionConfig = nil
        applyScheduled = false
        adUnitID = nil
        breaks = nil
        live = false
        infoViewID = nil
        syncBreakState(active: !subviews.isEmpty)
    }

    func refreshInfoHost() {
        session?.setInfoHost(InstreamRegistry.infoView(infoViewID)?.slot)
    }

    private func scheduleApply() {
        guard !applyScheduled else { return }
        applyScheduled = true
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            self.applyScheduled = false
            self.applyConfig()
        }
    }

    private func applyConfig() {
        let unit = adUnitID.flatMap { $0.isEmpty ? nil : $0 }
        let breakTimes = Self.parseBreaks(breaks)
        let config = unit != nil && breakTimes != nil ? "\(unit!)|\(breaks ?? "")|\(live)" : nil
        guard config != sessionConfig else { return }
        session?.detach()
        session = nil
        sessionConfig = config
        guard let unit, let breakTimes else { return }
        session = AdgeistInstream.attach(
            host: window != nil ? self : nil,
            adspaceId: unit,
            player: adapter,
            breaks: breakTimes,
            videoInfo: VideoInfo(live: live),
            infoHost: InstreamRegistry.infoView(infoViewID)?.slot
        )
    }

    private func syncBreakState(active: Bool) {
        guard active != breakActive else { return }
        breakActive = active
        onBreakChange?(["active": active])
        delegate?.onBreakChange(self, active: active)
    }

    private func emitPlayerRequest(_ action: String) {
        onPlayerRequest?(["action": action])
        delegate?.onPlayerRequest(self, action: action)
    }

    private static func parseBreaks(_ json: String?) -> [BreakTime]? {
        guard let data = json?.data(using: .utf8),
              let items = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else {
            return nil
        }
        return items.compactMap { item in
            guard let value = (item["value"] as? NSNumber)?.doubleValue, value.isFinite else { return nil }
            switch item["type"] as? String {
            case "seconds": return .seconds(Int(value))
            case "percent": return .percent(value)
            default: return nil
            }
        }
    }
}

final class InstreamInfoSlotView: UIView {
    var onChange: (() -> Void)?

    override var isHidden: Bool {
        didSet { onChange?() }
    }

    override func didAddSubview(_ subview: UIView) {
        super.didAddSubview(subview)
        onChange?()
    }

    override func willRemoveSubview(_ subview: UIView) {
        super.willRemoveSubview(subview)
        onChange?()
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        onChange?()
    }
}

@objc(NativeInstreamAdInfoView)
@objcMembers
public class NativeInstreamAdInfoView: UIView {

    public var infoViewID: String? {
        didSet {
            guard oldValue != infoViewID else { return }
            InstreamRegistry.setInfoView(infoViewID, previous: oldValue, view: self)
        }
    }

    public var onContentHeightChange: ((_ body: [String: Any]) -> Void)?

    public weak var delegate: NativeInstreamAdInfoDelegate?

    let slot = InstreamInfoSlotView()

    private var reportedHeight: CGFloat = -1
    private var reportScheduled = false

    public override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = .clear
        clipsToBounds = true
        slot.translatesAutoresizingMaskIntoConstraints = false
        slot.onChange = { [weak self] in self?.scheduleReport() }
        addSubview(slot)
        let collapsed = slot.heightAnchor.constraint(equalToConstant: 0)
        collapsed.priority = UILayoutPriority(1)
        NSLayoutConstraint.activate([
            slot.leadingAnchor.constraint(equalTo: leadingAnchor),
            slot.trailingAnchor.constraint(equalTo: trailingAnchor),
            slot.topAnchor.constraint(equalTo: topAnchor),
            collapsed
        ])
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    public override func layoutSubviews() {
        super.layoutSubviews()
        scheduleReport()
    }

    public func reset() {
        infoViewID = nil
        reportedHeight = -1
    }

    private func scheduleReport() {
        guard !reportScheduled else { return }
        reportScheduled = true
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            self.reportScheduled = false
            self.reportContentHeight()
        }
    }

    private func reportContentHeight() {
        layoutIfNeeded()
        let height = slot.isHidden || slot.subviews.isEmpty ? 0 : ceil(slot.bounds.height)
        guard height != reportedHeight else { return }
        reportedHeight = height
        onContentHeightChange?(["height": Double(height)])
        delegate?.onContentHeightChange(self, height: Double(height))
    }
}
