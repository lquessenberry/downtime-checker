"""Small tkinter window: Start, Pause, Resume, Release claim."""

from __future__ import annotations

import queue
import threading
from pathlib import Path

from .state import acquire_lock, release_lock, save_state, write_control
from .worker import HOLD_MESSAGE, Control, Log, next_prompt, run_work, snapshot


def launch(repo: Path) -> None:
    import tkinter as tk
    from tkinter import messagebox

    if not acquire_lock(repo):
        raise SystemExit("The launcher is already running.")

    root = tk.Tk()
    root.title("Simulator Data Launcher")
    root.geometry("760x520")

    status = tk.StringVar()
    detail = tk.StringVar()
    hold = tk.StringVar()
    events: queue.Queue = queue.Queue()
    control = Control()
    worker: dict[str, threading.Thread | None] = {"thread": None}

    def log_line(line: str) -> None:
        events.put(("log", line))

    log = Log(repo / "tools" / "sim-data-launcher" / ".local" / "launcher.log", listeners=[log_line])

    header = tk.Label(root, textvariable=status, anchor="w", justify="left")
    header.pack(fill="x", padx=8, pady=(8, 2))
    sub = tk.Label(root, textvariable=detail, anchor="w", justify="left")
    sub.pack(fill="x", padx=8, pady=2)
    warning = tk.Label(root, textvariable=hold, anchor="w", justify="left", wraplength=720)
    warning.pack(fill="x", padx=8, pady=2)

    buttons = tk.Frame(root)
    buttons.pack(fill="x", padx=8, pady=4)

    def refresh() -> None:
        try:
            info = snapshot(repo)
        except (OSError, ValueError) as exc:
            status.set(f"Could not read local state: {exc}")
            return
        claim = info.get("claim") or {}
        section = info.get("section") or "(none)"
        title = info.get("title") or ""
        count = f"{info['done']}/{info['total']}" if info.get("total") else "0/0"
        status.set(f"Branch {info['branch']}    Section {section} {title}    Progress {count}")
        nxt = info.get("next_item")
        if nxt:
            detail.set(f"Next: {nxt['name']}\n{nxt.get('file') or ''}")
        else:
            detail.set("Next: none. Start claims a free section.")
        if claim.get("status") in {"claimed", "paused"}:
            hold.set(HOLD_MESSAGE)
        else:
            hold.set("")

    def running() -> bool:
        thread = worker["thread"]
        return thread is not None and thread.is_alive()

    def start_thread(prefer: str | None) -> None:
        if running():
            log("Already running.")
            return

        def target() -> None:
            try:
                run_work(repo, log, control, prefer=prefer)
            except Exception as exc:  # noqa: BLE001 — show launcher failures in the log
                log(f"Stopped: {exc}")
                save_state(repo, mode="paused", updated_at=None)
            finally:
                events.put(("done", None))

        control.pause = False
        control.release = False
        worker["thread"] = threading.Thread(target=target, daemon=False)
        worker["thread"].start()

    def on_start() -> None:
        start_thread(None)

    def on_resume() -> None:
        info = snapshot(repo)
        start_thread(info.get("section"))

    def on_pause() -> None:
        control.pause = True
        write_control(repo, "pause")
        log("Pause requested. The current item finishes, then the claim is held.")
        if not running():
            from .worker import pause_or_release

            threading.Thread(target=lambda: pause_or_release(repo, log, False), daemon=True).start()

    def on_release() -> None:
        if not messagebox.askyesno(
            "Release claim",
            "Finish the current item, then make this section available for the other person?",
        ):
            return
        control.release = True
        write_control(repo, "release")
        log("Release requested.")
        if not running():
            from .worker import pause_or_release

            threading.Thread(target=lambda: pause_or_release(repo, log, True), daemon=True).start()

    def on_copy() -> None:
        text = next_prompt(repo)
        if not text:
            log("Claim a section before copying a prompt.")
            return
        root.clipboard_clear()
        root.clipboard_append(text)
        log("Copied the per-item prompt.")

    def on_mark() -> None:
        write_control(repo, "mark-done")
        log("Checking the current file.")
        if running():
            return
        from .worker import mark_current_done

        threading.Thread(target=lambda: mark_current_done(repo, log), daemon=True).start()

    for label, command in (
        ("Start", on_start),
        ("Pause", on_pause),
        ("Resume", on_resume),
        ("Release claim", on_release),
        ("Mark item done", on_mark),
        ("Copy prompt", on_copy),
    ):
        tk.Button(buttons, text=label, command=command).pack(side="left", padx=3)

    text = tk.Text(root, height=18, wrap="word")
    text.pack(fill="both", expand=True, padx=8, pady=8)

    def poll() -> None:
        while True:
            try:
                kind, payload = events.get_nowait()
            except queue.Empty:
                break
            if kind == "log":
                text.insert("end", payload + "\n")
                text.see("end")
            refresh()
        root.after(300, poll)

    def on_close() -> None:
        if running():
            control.pause = True
            write_control(repo, "pause")
            log("Closing. Finishing the current item, then holding the claim.")
            worker["thread"].join(timeout=15)
        release_lock(repo)
        root.destroy()

    root.protocol("WM_DELETE_WINDOW", on_close)
    refresh()
    log("Launcher ready. Start claims the next free section on data/simulators.")
    root.after(300, poll)
    try:
        root.mainloop()
    finally:
        release_lock(repo)
