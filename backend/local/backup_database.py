"""Create and verify a PostgreSQL public-schema archive without exposing credentials."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

from local_brain import settings
from sqlalchemy.engine import make_url

ROOT = Path(__file__).resolve().parents[2]


def find_tools(explicit=None):
    candidates = [Path(explicit)] if explicit else []
    candidates.extend([ROOT / 'tmp/postgresql/pgsql/bin', ROOT / 'tmp/postgresql/bin'])
    located = shutil.which('pg_dump')
    if located:
        candidates.append(Path(located).parent)
    for variable in ('ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA'):
        base = os.environ.get(variable)
        if base:
            candidates.extend((Path(base) / 'PostgreSQL').glob('*/bin'))
    suffix = '.exe' if os.name == 'nt' else ''
    for directory in candidates:
        dump, restore = directory / ('pg_dump' + suffix), directory / ('pg_restore' + suffix)
        if dump.is_file() and restore.is_file():
            return dump, restore
    raise RuntimeError('PostgreSQL tools missing. Install pg_dump and pg_restore, then pass --pg-bin with their bin directory.')


def connection_environment(config):
    url = make_url(config.database_url.get_secret_value())
    if not url.host or not url.username or not url.database:
        raise RuntimeError('Database configuration is incomplete.')
    env = os.environ.copy()
    env.update(PGHOST=url.host, PGPORT=str(url.port or 5432), PGUSER=url.username,
               PGDATABASE=url.database, PGSSLMODE=config.db_sslmode, PGCONNECT_TIMEOUT='10')
    if url.password:
        env['PGPASSWORD'] = url.password
    else:
        env.pop('PGPASSWORD', None)
    if config.db_sslrootcert:
        env['PGSSLROOTCERT'] = config.db_sslrootcert
    return env


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pg-bin', help='Directory containing pg_dump and pg_restore')
    args = parser.parse_args()
    dump, restore = find_tools(args.pg_bin)
    config = settings()
    if not config.database_url.get_secret_value():
        raise RuntimeError('DATABASE_URL is not configured in the local backend environment.')
    env = connection_environment(config)
    folder = ROOT / 'backups' / datetime.now(timezone.utc).strftime('before_127_%Y%m%dT%H%M%S_%fZ')
    folder.mkdir(parents=True, exist_ok=False)
    archive = folder / 'public.dump.partial'
    # Credentials are passed only through the child environment, never command arguments.
    result = subprocess.run([str(dump), '--format=custom', '--schema=public', '--no-owner',
                             '--no-password', '--file', str(archive)], env=env,
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=600)
    if result.returncode:
        error = result.stderr.decode(errors='replace').lower()
        reason = 'Check connection and database permissions.'
        if 'version mismatch' in error: reason = 'pg_dump is older than the database server; install a matching or newer version.'
        elif any(x in error for x in ('translate host', 'getaddrinfo', 'name or service')): reason = 'DNS resolution failed.'
        elif 'password authentication failed' in error: reason = 'Database authentication failed.'
        raise RuntimeError('Backup failed. ' + reason + ' Any .partial file is not a usable backup.')
    listed = subprocess.run([str(restore), '--list', str(archive)], capture_output=True, timeout=60)
    if listed.returncode or not archive.is_file() or archive.stat().st_size < 5:
        raise RuntimeError('Archive verification failed. The .partial file is not confirmed usable.')
    toc = listed.stdout.decode(errors='replace')
    expected = set('users addresses categories productmodels products wishlist cart cartitems offers orders orderitems offerredemptions payments deliveries trackingevents reviews reportsdisputes notifications platformsettings'.split())
    for table in expected:
        if f' TABLE public {table} ' not in toc or f' TABLE DATA public {table} ' not in toc:
            raise RuntimeError('Archive does not contain all 19 project tables and data sections.')
    final = archive.with_name('public.dump')
    archive.rename(final)
    digest = hashlib.sha256()
    with final.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(chunk)
    manifest = dict(created_at_utc=datetime.now(timezone.utc).isoformat(), archive=final.name,
                    bytes=final.stat().st_size, sha256=digest.hexdigest(), project_tables=19,
                    scope='public schema: structure, table data, sequences and other included schema objects',
                    exclusions=['Supabase Auth schema', 'Storage schema and uploaded objects', 'cluster roles', 'external services'],
                    verification='pg_restore --list and 19 table/data entries; restoration rehearsal still required')
    (folder / 'manifest.json').write_text(json.dumps(manifest, indent=2)+'\n', encoding='utf-8')
    print('PASS: archive created; 19 project table/data sections verified.')
    print('Backup:', final)
    print('SHA256:', digest.hexdigest())
    print('Public-schema backup only. Restore into an isolated database before migration; do not commit or share the archive.')
    return 0


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except RuntimeError as error:
        print('BLOCKED:', error)
        raise SystemExit(1) from None
    except Exception as error:
        print('BLOCKED:', type(error).__name__, '- backup not confirmed; no migration applied.')
        raise SystemExit(1) from None
