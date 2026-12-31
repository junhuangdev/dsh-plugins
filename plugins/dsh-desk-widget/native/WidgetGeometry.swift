import CoreGraphics

// Collapsed height holds the two-row capsule (main status + multi-state mix row)
// plus the 250pt pet stage. The pet stays anchored to the same bottom edge.
let widgetCollapsedSize = CGSize(width: 268, height: 348)
let widgetExpandedSize = CGSize(width: 692, height: 592)
let widgetEdgeMargin: CGFloat = 14
let widgetCanvasPadding: CGFloat = 16
let widgetColumnSpacing: CGFloat = 12
let widgetTraySize = CGSize(width: 412, height: 560)
let widgetPetColumnSize = CGSize(
    width: 236,
    height: widgetCollapsedSize.height - widgetCanvasPadding * 2
)

enum DockSide: String {
    case left
    case right
}

enum WidgetExpansionEdge: String {
    case top
    case bottom
}

enum WidgetGeometry {
    static func expansionEdge(
        collapsedFrame: CGRect,
        visibleFrame: CGRect,
        edgeMargin: CGFloat = widgetEdgeMargin
    ) -> WidgetExpansionEdge {
        let growth = widgetExpandedSize.height - widgetCollapsedSize.height
        let roomAbove = visibleFrame.maxY - edgeMargin - collapsedFrame.maxY
        let roomBelow = collapsedFrame.minY - (visibleFrame.minY + edgeMargin)
        let canKeepBottom = roomAbove + 0.5 >= growth
        let canKeepTop = roomBelow + 0.5 >= growth
        if canKeepBottom && canKeepTop {
            return roomBelow > roomAbove ? .top : .bottom
        }
        if canKeepTop { return .top }
        if canKeepBottom { return .bottom }
        return roomBelow > roomAbove ? .top : .bottom
    }

    static func expandedFrame(
        from collapsedFrame: CGRect,
        side: DockSide,
        edge: WidgetExpansionEdge
    ) -> CGRect {
        let x = side == .right
            ? collapsedFrame.maxX - widgetExpandedSize.width
            : collapsedFrame.minX
        let y = edge == .bottom
            ? collapsedFrame.minY
            : collapsedFrame.maxY - widgetExpandedSize.height
        return CGRect(x: x, y: y, width: widgetExpandedSize.width, height: widgetExpandedSize.height)
    }

    static func collapsedFrame(
        from expandedFrame: CGRect,
        side: DockSide,
        edge: WidgetExpansionEdge
    ) -> CGRect {
        let x = side == .right
            ? expandedFrame.maxX - widgetCollapsedSize.width
            : expandedFrame.minX
        let y = edge == .bottom
            ? expandedFrame.minY
            : expandedFrame.maxY - widgetCollapsedSize.height
        return CGRect(x: x, y: y, width: widgetCollapsedSize.width, height: widgetCollapsedSize.height)
    }

    static func fitsInVisibleArea(
        _ frame: CGRect,
        visibleFrame: CGRect,
        edgeMargin: CGFloat = widgetEdgeMargin
    ) -> Bool {
        frame.minX >= visibleFrame.minX + edgeMargin - 0.5
            && frame.maxX <= visibleFrame.maxX - edgeMargin + 0.5
            && frame.minY >= visibleFrame.minY + edgeMargin - 0.5
            && frame.maxY <= visibleFrame.maxY - edgeMargin + 0.5
    }

    static func trayFrame(in windowFrame: CGRect, side: DockSide) -> CGRect {
        let x = side == .right
            ? windowFrame.minX + widgetCanvasPadding
            : windowFrame.minX + widgetCanvasPadding + widgetPetColumnSize.width + widgetColumnSpacing
        return CGRect(
            x: x,
            y: windowFrame.minY + widgetCanvasPadding,
            width: widgetTraySize.width,
            height: widgetTraySize.height
        )
    }

    static func petColumnFrame(
        in windowFrame: CGRect,
        side: DockSide,
        edge: WidgetExpansionEdge
    ) -> CGRect {
        let x = side == .right
            ? windowFrame.maxX - widgetCanvasPadding - widgetPetColumnSize.width
            : windowFrame.minX + widgetCanvasPadding
        let y = edge == .top
            ? windowFrame.maxY - widgetCanvasPadding - widgetPetColumnSize.height
            : windowFrame.minY + widgetCanvasPadding
        return CGRect(x: x, y: y, width: widgetPetColumnSize.width, height: widgetPetColumnSize.height)
    }

    static func isPointOnExpandedSurface(
        _ point: CGPoint,
        windowFrame: CGRect,
        side: DockSide,
        edge: WidgetExpansionEdge
    ) -> Bool {
        guard windowFrame.contains(point) else { return false }
        if trayFrame(in: windowFrame, side: side).contains(point) { return true }
        return petColumnFrame(in: windowFrame, side: side, edge: edge).contains(point)
    }
}
