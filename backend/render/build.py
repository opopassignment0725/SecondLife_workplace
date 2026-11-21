"""Render Build Command: python backend/render/build.py (run from repository root)."""
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FRONTEND = ROOT / 'workplace/mockups/SecondLife_Unified'


def main():
    npm = shutil.which('npm.cmd') or shutil.which('npm')
    if npm is None:
        raise SystemExit('Node.js/npm is required to build the React frontend.')
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-r', str(ROOT / 'backend/render/requirements.txt')], check=True)
    subprocess.run([npm, 'ci', '--include=dev'], cwd=FRONTEND, check=True)
    subprocess.run([npm, 'run', 'typecheck'], cwd=FRONTEND, check=True)
    subprocess.run([npm, 'run', 'build:hosted'], cwd=FRONTEND, check=True)
    if not (FRONTEND / 'dist/index.html').is_file():
        raise SystemExit('Frontend build did not produce index.html')


if __name__ == '__main__':
    main()
