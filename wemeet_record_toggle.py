from __future__ import annotations

import sys
import time

import win32con
import win32gui
import win32api


def visible_windows() -> list[tuple[int, str, tuple[int, int, int, int]]]:
    items: list[tuple[int, str, tuple[int, int, int, int]]] = []

    def cb(hwnd: int, _: object) -> None:
        if not win32gui.IsWindowVisible(hwnd):
            return
        title = win32gui.GetWindowText(hwnd)
        if not title:
            return
        rect = win32gui.GetWindowRect(hwnd)
        if rect[2] <= rect[0] or rect[3] <= rect[1]:
            return
        items.append((hwnd, title, rect))

    win32gui.EnumWindows(cb, None)
    return items


def click(x: int, y: int) -> None:
    win32api.SetCursorPos((x, y))
    time.sleep(0.12)
    win32api.mouse_event(win32con.MOUSEEVENTF_LEFTDOWN, x, y, 0, 0)
    time.sleep(0.05)
    win32api.mouse_event(win32con.MOUSEEVENTF_LEFTUP, x, y, 0, 0)


def main() -> int:
    mode = sys.argv[1] if len(sys.argv) > 1 else "start"
    matches = [(h, t, r) for h, t, r in visible_windows() if "腾讯会议" in t or "WeMeet" in t]
    if not matches:
        print("no Tencent Meeting visible window")
        return 2
    for hwnd, title, rect in matches:
        print(hwnd, title, rect)

    # Tencent Meeting mini-toolbar is usually a narrow right-side panel.
    # Click around the visible "录制" button position from the handoff screenshot.
    # Fallback coordinates are relative to primary 1707x960 screen.
    candidates = [
        # Current full Tencent Meeting "我的录制" window, top-right "录制" button.
        (2240, 349),
        # Older mini-toolbar fallback.
        (1628, 558),
        (1630, 520),
        (1628, 600),
    ]
    for x, y in candidates[:1]:
        click(x, y)
        time.sleep(1.2)
    print(f"clicked Tencent Meeting recording toggle ({mode})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
