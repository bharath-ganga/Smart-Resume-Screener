"""
Smart Resume Screener - Full Stack Runner
Starts both FastAPI Backend and Vite React Frontend concurrently.
"""

import os
import sys
import subprocess
import threading
import signal
import time
from pathlib import Path

# ANSI colors for nice terminal output
CYAN = "\033[96m"
GREEN = "\033[92m"
YELLOW = "\033[93m"
RED = "\033[91m"
BOLD = "\033[1m"
RESET = "\033[0m"

# Enable VT100 colors in Windows cmd if supported
if sys.platform == "win32":
    os.system("color")

ROOT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = ROOT_DIR / "backend"
FRONTEND_DIR = ROOT_DIR / "frontend"


def get_backend_python():
    """Find the best Python executable to use for the backend."""
    candidates = [
        BACKEND_DIR / "venv" / "Scripts" / "python.exe",
        BACKEND_DIR / ".venv" / "Scripts" / "python.exe",
        BACKEND_DIR / "venv" / "bin" / "python",
        BACKEND_DIR / ".venv" / "bin" / "python",
        ROOT_DIR / "venv" / "Scripts" / "python.exe",
        ROOT_DIR / ".venv" / "Scripts" / "python.exe",
    ]
    for candidate in candidates:
        if candidate.is_file():
            return str(candidate)
    return sys.executable


def stream_logs(process, prefix, color):
    """Stream subprocess output with a colored prefix."""
    try:
        for line in iter(process.stdout.readline, ""):
            if not line:
                break
            print(f"{color}{BOLD}[{prefix}]{RESET} {line.rstrip()}", flush=True)
    except Exception:
        pass


def kill_process_tree(proc):
    """Safely terminate a process and all its children."""
    if proc is None or proc.poll() is not None:
        return
    try:
        if sys.platform == "win32":
            subprocess.run(
                ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        else:
            proc.terminate()
            proc.wait(timeout=3)
    except Exception:
        try:
            proc.kill()
        except Exception:
            pass


def main():
    print(f"\n{BOLD}{CYAN}======================================================={RESET}")
    print(f"{BOLD}{CYAN}      Smart Resume Screener - Full Stack Runner       {RESET}")
    print(f"{BOLD}{CYAN}======================================================={RESET}\n")

    if not BACKEND_DIR.exists():
        print(f"{RED}Error: 'backend' directory not found at {BACKEND_DIR}{RESET}")
        sys.exit(1)

    if not FRONTEND_DIR.exists():
        print(f"{RED}Error: 'frontend' directory not found at {FRONTEND_DIR}{RESET}")
        sys.exit(1)

    python_exe = get_backend_python()
    npm_cmd = "npm.cmd" if sys.platform == "win32" else "npm"

    print(f"{YELLOW}* Backend Python:{RESET} {python_exe}")
    print(f"{YELLOW}* Backend Directory:{RESET} {BACKEND_DIR}")
    print(f"{YELLOW}* Frontend Directory:{RESET} {FRONTEND_DIR}")
    print(f"\n{BOLD}Services will be available at:{RESET}")
    print(f"  - {GREEN}Frontend UI:{RESET}   http://localhost:5173")
    print(f"  - {CYAN}Backend API:{RESET}   http://localhost:8000")
    print(f"  - {CYAN}API Docs:{RESET}      http://localhost:8000/docs")
    print(f"\n{YELLOW}Press Ctrl+C to stop both servers.{RESET}\n")
    print(f"{BOLD}{'─' * 55}{RESET}\n")

    backend_cmd = [python_exe, "-m", "uvicorn", "main:app", "--reload", "--port", "8000"]
    frontend_cmd = [npm_cmd, "run", "dev"]

    backend_proc = None
    frontend_proc = None

    try:
        # Start Backend
        backend_proc = subprocess.Popen(
            backend_cmd,
            cwd=str(BACKEND_DIR),
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
            encoding="utf-8",
            errors="replace",
        )

        # Start Frontend
        frontend_proc = subprocess.Popen(
            frontend_cmd,
            cwd=str(FRONTEND_DIR),
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
            encoding="utf-8",
            errors="replace",
            shell=(sys.platform == "win32"),
        )

        t_backend = threading.Thread(
            target=stream_logs,
            args=(backend_proc, "BACKEND", CYAN),
            daemon=True,
        )
        t_frontend = threading.Thread(
            target=stream_logs,
            args=(frontend_proc, "FRONTEND", GREEN),
            daemon=True,
        )

        t_backend.start()
        t_frontend.start()

        # Wait loop checking if any process died
        while True:
            if backend_proc.poll() is not None:
                print(f"\n{RED}[BACKEND] Process stopped unexpectedly with code {backend_proc.returncode}{RESET}")
                break
            if frontend_proc.poll() is not None:
                print(f"\n{RED}[FRONTEND] Process stopped unexpectedly with code {frontend_proc.returncode}{RESET}")
                break
            time.sleep(0.5)

    except KeyboardInterrupt:
        print(f"\n\n{YELLOW}Stopping Frontend and Backend servers...{RESET}")
    finally:
        kill_process_tree(backend_proc)
        kill_process_tree(frontend_proc)
        print(f"{GREEN}All services shut down cleanly.{RESET}\n")


if __name__ == "__main__":
    main()
