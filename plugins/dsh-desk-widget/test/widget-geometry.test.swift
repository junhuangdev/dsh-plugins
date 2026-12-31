import CoreGraphics
import Foundation

private var checkCount = 0

private func check(_ condition: @autoclosure () -> Bool, _ message: String) {
    checkCount += 1
    if !condition() {
        fputs("FAIL: \(message)\n", stderr)
        exit(1)
    }
}

private func close(_ first: CGFloat, _ second: CGFloat) -> Bool {
    abs(first - second) < 0.001
}

private func same(_ first: CGRect, _ second: CGRect) -> Bool {
    close(first.minX, second.minX) && close(first.minY, second.minY)
        && close(first.width, second.width) && close(first.height, second.height)
}

private func verifyAllPositions(visible: CGRect, label: String) {
    let margin = widgetEdgeMargin
    let minY = visible.minY + margin
    let maxY = visible.maxY - margin - widgetCollapsedSize.height
    var y = minY
    while y <= maxY + 0.001 {
        for side in [DockSide.left, .right] {
            let x = side == .left
                ? visible.minX + margin
                : visible.maxX - margin - widgetCollapsedSize.width
            let collapsed = CGRect(x: x, y: y, width: widgetCollapsedSize.width, height: widgetCollapsedSize.height)
            let edge = WidgetGeometry.expansionEdge(collapsedFrame: collapsed, visibleFrame: visible)
            let expanded = WidgetGeometry.expandedFrame(from: collapsed, side: side, edge: edge)
            let roundTrip = WidgetGeometry.collapsedFrame(from: expanded, side: side, edge: edge)
            check(WidgetGeometry.fitsInVisibleArea(expanded, visibleFrame: visible), "\(label) \(side) y=\(y) expands offscreen edge=\(edge)")
            check(same(roundTrip, collapsed), "\(label) \(side) y=\(y) collapse does not round-trip")
            if side == .right {
                check(close(expanded.maxX, collapsed.maxX), "\(label) right dock moved horizontally at y=\(y)")
            } else {
                check(close(expanded.minX, collapsed.minX), "\(label) left dock moved horizontally at y=\(y)")
            }
            if edge == .top {
                check(close(expanded.maxY, collapsed.maxY), "\(label) top anchor moved at y=\(y)")
            } else {
                check(close(expanded.minY, collapsed.minY), "\(label) bottom anchor moved at y=\(y)")
            }
        }
        y += 1
    }
}

@main
struct WidgetGeometryTests {
    static func main() {
        let externalDisplay = CGRect(x: 1512, y: 0, width: 1920, height: 1080)
        let mainVisible = CGRect(x: 74, y: 0, width: 1438, height: 949)

        check(
            close(widgetExpandedSize.width, widgetCanvasPadding * 2 + widgetTraySize.width + widgetColumnSpacing + widgetPetColumnSize.width),
            "expanded width must match the SwiftUI row"
        )
        check(
            close(widgetExpandedSize.height, widgetTraySize.height + widgetCanvasPadding * 2),
            "expanded height must match the SwiftUI row"
        )
        check(
            close(widgetPetColumnSize.height, widgetCollapsedSize.height - widgetCanvasPadding * 2),
            "pet column must fill the collapsed content height so top and bottom alignment agree"
        )

        let reportedTopCollapsed = CGRect(x: 3150, y: 712, width: 268, height: widgetCollapsedSize.height)
        let reportedEdge = WidgetGeometry.expansionEdge(
            collapsedFrame: reportedTopCollapsed,
            visibleFrame: externalDisplay
        )
        check(reportedEdge == .top, "reported top-edge case must expand downward, keeping the top edge")
        let reportedExpanded = WidgetGeometry.expandedFrame(
            from: reportedTopCollapsed,
            side: .right,
            edge: reportedEdge
        )
        check(same(reportedExpanded, CGRect(x: 2726, y: 468, width: 692, height: 592)), "reported top-right expanded frame moved the wrong anchor")
        check(WidgetGeometry.fitsInVisibleArea(reportedExpanded, visibleFrame: externalDisplay), "reported eligible frame is offscreen")
        check(same(
            WidgetGeometry.collapsedFrame(from: reportedExpanded, side: .right, edge: reportedEdge),
            reportedTopCollapsed
        ), "reported top-right case does not return to the original pet frame")

        let bottomCollapsed = CGRect(x: 3150, y: 14, width: 268, height: widgetCollapsedSize.height)
        let bottomEdge = WidgetGeometry.expansionEdge(collapsedFrame: bottomCollapsed, visibleFrame: externalDisplay)
        check(bottomEdge == .bottom, "bottom-edge case must expand upward, keeping the bottom edge")
        let bottomExpanded = WidgetGeometry.expandedFrame(from: bottomCollapsed, side: .right, edge: bottomEdge)
        check(same(bottomExpanded, CGRect(x: 2726, y: 14, width: 692, height: 592)), "bottom-right expanded frame moved the wrong anchor")
        check(same(
            WidgetGeometry.collapsedFrame(from: bottomExpanded, side: .right, edge: bottomEdge),
            bottomCollapsed
        ), "bottom-right case does not return to the original pet frame")

        let upperMid = CGRect(x: 1526, y: 440, width: 268, height: widgetCollapsedSize.height)
        check(WidgetGeometry.expansionEdge(collapsedFrame: upperMid, visibleFrame: externalDisplay) == .top, "upper middle should use the room below")
        let lowerMid = CGRect(x: 3024, y: 300, width: 268, height: widgetCollapsedSize.height)
        check(WidgetGeometry.expansionEdge(collapsedFrame: lowerMid, visibleFrame: externalDisplay) == .bottom, "lower middle should use the room above")

        verifyAllPositions(visible: externalDisplay, label: "external")
        verifyAllPositions(visible: mainVisible, label: "built-in")

        let leftTop = CGRect(x: 1526, y: 712, width: 268, height: widgetCollapsedSize.height)
        let leftExpanded = WidgetGeometry.expandedFrame(
            from: leftTop,
            side: .left,
            edge: WidgetGeometry.expansionEdge(collapsedFrame: leftTop, visibleFrame: externalDisplay)
        )
        check(close(leftExpanded.minX, leftTop.minX) && close(leftExpanded.maxY, leftTop.maxY), "left dock must keep left and selected top edge")
        check(WidgetGeometry.fitsInVisibleArea(leftExpanded, visibleFrame: externalDisplay), "left dock expanded frame is offscreen")

        let tight = CGRect(x: 0, y: 0, width: 800, height: 700)
        let tightCollapsed = CGRect(x: 266, y: 188, width: 268, height: widgetCollapsedSize.height)
        let tightEdge = WidgetGeometry.expansionEdge(collapsedFrame: tightCollapsed, visibleFrame: tight)
        check(tightEdge == .top || tightEdge == .bottom, "tiny screen fallback must still pick an edge")

        for side in [DockSide.left, .right] {
            for edge in [WidgetExpansionEdge.top, .bottom] {
                let expanded = WidgetGeometry.expandedFrame(from: leftTop, side: side, edge: edge)
                let tray = WidgetGeometry.trayFrame(in: expanded, side: side)
                let pet = WidgetGeometry.petColumnFrame(in: expanded, side: side, edge: edge)
                let label = "\(side) \(edge)"
                check(tray.width == widgetTraySize.width && tray.height == widgetTraySize.height, "\(label) tray size changed")
                check(pet.width == widgetPetColumnSize.width && pet.height == widgetPetColumnSize.height, "\(label) pet column size changed")
                check(expanded.contains(tray) && expanded.contains(pet), "\(label) surface lies outside expanded window")
                check(
                    WidgetGeometry.isPointOnExpandedSurface(CGPoint(x: tray.midX, y: tray.midY), windowFrame: expanded, side: side, edge: edge),
                    "\(label) tray center must stay interactive"
                )
                check(
                    WidgetGeometry.isPointOnExpandedSurface(CGPoint(x: pet.midX, y: pet.midY), windowFrame: expanded, side: side, edge: edge),
                    "\(label) pet center must stay interactive"
                )
                check(
                    !WidgetGeometry.isPointOnExpandedSurface(CGPoint(x: expanded.minX + 3, y: expanded.minY + 3), windowFrame: expanded, side: side, edge: edge),
                    "\(label) outer canvas padding must count as blank"
                )
                let gapX: CGFloat = side == .right ? tray.maxX + 6 : pet.maxX + 6
                check(
                    !WidgetGeometry.isPointOnExpandedSurface(CGPoint(x: gapX, y: expanded.midY), windowFrame: expanded, side: side, edge: edge),
                    "\(label) gap between tray and pet must count as blank"
                )
                let blankPetSideY: CGFloat = edge == .top ? expanded.minY + 20 : expanded.maxY - 20
                check(
                    !WidgetGeometry.isPointOnExpandedSurface(CGPoint(x: pet.midX, y: blankPetSideY), windowFrame: expanded, side: side, edge: edge),
                    "\(label) empty area beside the anchored pet must count as blank"
                )
                check(
                    !WidgetGeometry.isPointOnExpandedSurface(CGPoint(x: expanded.maxX + 10, y: expanded.midY), windowFrame: expanded, side: side, edge: edge),
                    "\(label) click outside the window must be outside the surface"
                )
            }
        }

        let actualRightSurface = CGRect(x: 2726, y: 376, width: 692, height: 592)
        let actualTray = WidgetGeometry.trayFrame(in: actualRightSurface, side: .right)
        let actualPet = WidgetGeometry.petColumnFrame(in: actualRightSurface, side: .right, edge: .top)
        check(same(actualTray, CGRect(x: 2742, y: 392, width: 412, height: 560)), "actual right/top tray frame mismatch")
        check(same(actualPet, CGRect(x: 3166, y: 636, width: 236, height: 316)), "actual right/top pet frame mismatch")
        check(WidgetGeometry.isPointOnExpandedSurface(CGPoint(x: 3300, y: 800), windowFrame: actualRightSurface, side: .right, edge: .top), "actual pet area must be interactive")
        check(!WidgetGeometry.isPointOnExpandedSurface(CGPoint(x: 3300, y: 500), windowFrame: actualRightSurface, side: .right, edge: .top), "actual blank under a top-anchored pet must dismiss")

        print("WidgetGeometryTests: \(checkCount) checks passed")
    }
}
