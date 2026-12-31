# Migrate an existing Drupal website to a local Docker development environment

Clone a live Drupal website into an Ubuntu virtual machine on Windows using Hyper-V, Docker and DDEV. The local copy lets you develop and test updates independently of production.

![Migration from a live Linux server to a local DDEV environment](drupal-migration-architecture.svg)

## Scenario

The source is a Composer-managed Drupal website running on Linux with PHP and MySQL or MariaDB. The destination is an Ubuntu or Kubuntu VM on a Windows PC. DDEV manages the web and database containers; no custom Dockerfile or new Drupal installation is needed.

You need SSH/SFTP and database export access to the server, administrative access to the VM and enough disk space for the archives, extracted files and containers.

GWM.lu is the worked example: Drupal 10.4.8, a `web/` document root, PHP 8.4 and MariaDB 11.8 locally. Replace the example paths, names and runtime versions with those appropriate to your website. This tutorial creates a local clone, not a production deployment or automatic synchronisation service.

## 1. Export the live website

On the production server, identify the Composer project root (containing `composer.json`), document root, database name, PHP version and any private files outside the project. Check the database settings in `web/sites/default/settings.php` and its included files. Record the server versions, including the actual database server version (`SELECT VERSION();`).

The example project is `/home/webadmin/drupal2`, with a database named `drupal`. Run the following in a shell with sufficient permissions, outside the public webroot:

```bash
cd /home/webadmin
umask 077
mysqldump -u root -p --single-transaction --quick drupal > drupal_2026_30_12.sql
```

Check the exit status immediately (`echo $?`); it must be zero. If the server uses socket authentication, use `sudo mysqldump` instead; on MariaDB the utility may be `mariadb-dump`. Add `-h HOST` if the database is remote. Use unique backup filenames rather than overwriting a good backup.

Archive the entire application, including hidden files and uploaded media:

```bash
zip -r -y drupal-gwm-2026-30-12.zip drupal2/
unzip -t drupal-gwm-2026-30-12.zip
ls -lh drupal_2026_30_12.sql drupal-gwm-2026-30-12.zip
sha256sum drupal_2026_30_12.sql drupal-gwm-2026-30-12.zip
```

Copy private files and external symlink targets separately if required. Coordinate a short write-free period or consistent backup mechanism if the database and files must represent exactly the same point in time. `--single-transaction` provides a consistent snapshot of transactional tables, not the filesystem.

Ensure the SFTP account can read the archives. For example, if created as root:

```bash
sudo chown webadmin:webadmin drupal_2026_30_12.sql drupal-gwm-2026-30-12.zip
chmod 600 drupal_2026_30_12.sql drupal-gwm-2026-30-12.zip
```

## 2. Download the backups

Install [WinSCP](https://winscp.net/eng/download.php) on Windows. Connect using SFTP, your server hostname, SSH account and port (normally 22). Verify the SSH host key before accepting it.

Download the ZIP and SQL files to a protected folder, for example `C:\src\GWM.lu`. Compare SHA-256 checksums with the server if available. Keep these original backups unchanged; they may contain personal data and production credentials.

## 3. Prepare the Ubuntu VM

Enable Hyper-V on a supported Windows edition, create a VM and install Ubuntu or Kubuntu from its ISO. Provide sufficient RAM and disk space for the site and Docker. Ensure the VM has network access. See the [Hyper-V VM guide](https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/get-started/create-a-virtual-machine-in-hyper-v).

Run the following as your normal Linux user:

```bash
sudo apt update
sudo apt install -y git curl wget ca-certificates gnupg openssh-client rsync zip unzip nano
```

## 4. Install Docker and DDEV

Use the official repositories rather than mixing Docker packages from different sources. Check [Docker's supported Ubuntu releases](https://docs.docker.com/engine/install/ubuntu/) first.

```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null <<APT
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
APT
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"
```

Log out and back in to activate group membership (or run `newgrp docker` in a terminal). The Docker group grants root-equivalent access.

```bash
docker run --rm hello-world
sudo curl -fsSL https://packages.ddev.com/public/gpg.key -o /etc/apt/keyrings/ddev.asc
sudo chmod a+r /etc/apt/keyrings/ddev.asc
sudo tee /etc/apt/sources.list.d/ddev.sources >/dev/null <<'APT'
Types: deb
URIs: https://packages.ddev.com/public/deb/ubuntu
Suites: stable
Components: main
Signed-By: /etc/apt/keyrings/ddev.asc
APT
sudo apt update
sudo apt install -y ddev
mkcert -install
ddev version
```

Restart the browser after installing the local CA. If a package or `mkcert` is unavailable, consult the [DDEV installation guide](https://docs.ddev.com/en/stable/users/install/ddev-installation/). Do not install the WSL2-specific package in a Hyper-V VM.

## 5. Make the Windows files available in Ubuntu

Native Linux storage is recommended for the active project. The GWM.lu example used a Windows SMB share instead, which also works with the mount permissions below.

Share `C:\src` on Windows as `src`, granting the intended account access through both share and filesystem permissions. Keep password-protected sharing enabled and restrict access to trusted networks.

```bash
sudo apt install -y cifs-utils
sudo mkdir -p /mnt/src
sudo mount -t cifs //WINDOWS-HOST/src /mnt/src \
  -o username=YOUR_WINDOWS_USERNAME,uid=$(id -u),gid=$(id -g),file_mode=0700,dir_mode=0700
ls /mnt/src
```

Replace `WINDOWS-HOST` with the host name or reachable IP. For a Microsoft account, try the email address with `domain=MicrosoftAccount` and the account password, not the Windows Hello PIN. For a local account, use its local username and computer name as the domain.

### Optional: mount automatically

Create a protected credentials file:

```bash
sudo install -m 600 /dev/null /etc/cifs-windows-src
sudo nano /etc/cifs-windows-src
```

Enter the working credentials, one assignment per line, without quotes or spaces around `=`:

```ini
username=YOUR_WINDOWS_USERNAME
password=YOUR_WINDOWS_PASSWORD
domain=YOUR_WINDOWS_DOMAIN
```

Back up `/etc/fstab` and add the following line, replacing `developer` with your Linux user and primary group (`id`):

```fstab
//WINDOWS-HOST/src /mnt/src cifs credentials=/etc/cifs-windows-src,uid=developer,gid=developer,file_mode=0700,dir_mode=0700,_netdev,nofail,x-systemd.automount 0 0
```

Close applications using the share and leave it in all terminals before remounting:

```bash
cd /
sudo umount /mnt/src
sudo systemctl daemon-reload
sudo systemctl start mnt-src.automount
ls /mnt/src
```

If unmounting fails, release the remaining processes before continuing. The share now mounts on first access. Keep the root-only credentials file outside the project.

### Choose the workspace

For native Linux storage, copy the two archives into a new workspace:

```bash
mkdir -p ~/src/GWM.lu
findmnt -T ~/src/GWM.lu
cp -n /mnt/src/GWM.lu/{drupal_2026_30_12.sql,drupal-gwm-2026-30-12.zip} ~/src/GWM.lu/
```

If `~/src` already points to SMB, use a different native directory, such as `~/projects/GWM.lu`. To work directly on the share as in the example, use `/mnt/src/GWM.lu` instead. Adapt the remaining commands to your chosen path.

## 6. Restore the application and configure DDEV

```bash
cd ~/src/GWM.lu
unzip -t drupal-gwm-2026-30-12.zip
unzip drupal-gwm-2026-30-12.zip
mv -T drupal2 drupal
cd drupal
ls composer.json composer.lock web/index.php
```

The rename assumes the archive contains `drupal2/` and `drupal/` does not already exist. Inspect the archive layout first if unsure. Keep the existing Composer files and dependencies.

Configure DDEV for the existing site. These are the example versions; match your source and locked dependencies where possible. If migrating from MySQL, check dump compatibility before choosing MariaDB.

```bash
ddev config --project-name=gwm --project-type=drupal10 --docroot=web \
  --php-version=8.4 --database=mariadb:11.8 --webserver-type=nginx-fpm
```

DDEV stores its configuration in `.ddev/config.yaml` and generates Docker Compose configuration automatically. It creates its own database and manages local credentials.

## 7. Separate uploaded files from application code (optional)

Large media collections can be kept outside the Drupal project while preserving their existing URLs. The database is already stored separately in a Docker volume.

```text
GWM.lu/
├── drupal/                 Application and .ddev configuration
│   └── web/sites/default/files/  Empty mount point
├── data/public/            Uploaded files
├── drupal_2026_30_12.sql    Original database backup
└── drupal-gwm-2026-30-12.zip Original filesystem backup
```

Check for private files and configuration exports before moving anything:

```bash
grep -nE 'file_(public|private|temp)_path|config_sync_directory|file_public_base_url' web/sites/default/settings*.php
```

Stop DDEV if running. With the original ZIP retained, move the complete public directory, including hidden files:

```bash
mkdir -p ../data
if [ -d web/sites/default/files ] && [ ! -L web/sites/default/files ] && \
   [ ! -e ../data/public ] && [ ! -L ../data/public ]; then
  mv -T web/sites/default/files ../data/public && mkdir web/sites/default/files
else
  echo 'Inspect source and destination before proceeding.'
fi
```

Create `.ddev/docker-compose.storage.yaml`:

```yaml
services:
  web:
    volumes:
      - type: bind
        source: ../../data/public
        target: /var/www/html/web/sites/default/files
        bind:
          create_host_path: false
```

The bind mount exposes the external directory at Drupal's normal public files path. Preserve private files separately outside the webroot if your site uses them. Do not delete configuration exports or generated files during the initial restoration.

## 8. Start DDEV and restore the database

Before bootstrapping Drupal or opening the website, review production settings and disable or redirect external SMTP, API integrations, cron and queues. DDEV captures ordinary PHP mail locally, but does not automatically intercept external SMTP or HTTP requests. Restrict outbound access if isolation is uncertain.

```bash
ddev start
ddev describe
ddev import-db --file=../drupal_2026_30_12.sql
ddev mysql -e 'SHOW TABLES;'
```

Wait for the import to finish successfully. Compare the table count and representative content with the source. Reimporting replaces local database content; it is not part of routine startup.

DDEV uses hostname `db`, port `3306`, database `db`, username `db` and password `db` for local development. Check that the generated settings are included and not overridden later:

```bash
grep -n 'settings.ddev.php' web/sites/default/settings.php
ddev exec ls -la /var/www/html/web/sites/default/files
```

The second command verifies the uploaded files, including the external mount if configured. Never deploy local database credentials to production.

## 9. Verify and open the website

```bash
ddev composer check-platform-reqs --lock --no-dev
ddev drush status
```

If `vendor/` is missing, restore locked dependencies with `ddev composer install` after reviewing Composer scripts and plugins. Do not update packages during restoration. If Drush is missing, install a compatible version separately.

Check that Drush reports `Database: Connected`, `Drupal bootstrap: Successful` and database hostname/name `db`. Then:

```bash
ddev snapshot --name=before-browser-test
ddev drush cr
ddev launch
```

Open the advertised address in the VM browser (example: `https://gwm.ddev.site`). Verify pages, images, login and administration. The GWM.lu example successfully bootstrapped Drupal 10.4.8 with PHP 8.4.28 and Drush 13.6.0 and opened in the browser. Full integration testing remains a separate task.

## 10. Daily development

Run commands from the directory containing `.ddev/config.yaml`.

| Command | Purpose |
|---|---|
| `ddev start` / `ddev stop` | Start or stop the project |
| `ddev describe` | Show URLs and status |
| `ddev mysql` | Open database console |
| `ddev ssh` | Open web container shell |
| `ddev composer outdated` | Inspect available updates |
| `ddev drush cr` | Rebuild caches |
| `ddev snapshot` | Save local database state |

Use Git for application code, Composer manifests and reviewed DDEV configuration. Exclude uploaded files, database dumps, credentials and generated dependencies. Back up files and database before updates; a database snapshot alone does not back up application files.

For editing, install [VS Code for Linux](https://code.visualstudio.com/docs/setup/linux) with the PHP Intelephense extension. Open the project with `code .`.

## 11. Troubleshooting

| Symptom | Action |
|---|---|
| APT cannot locate Docker or DDEV | Check the official repositories and run `sudo apt update`. |
| Docker socket permission denied | Check Docker group membership and log out/in. |
| Project name already registered | Check `ddev list`; use `ddev stop --unlist OLD_NAME` only for the conflicting registration, then configure again. Do not delete its database. |
| Router 404 / no project found | Enter the Drupal directory, run `ddev start` and use the URL from `ddev describe`. |
| Port 80 occupied | Use the actual URL advertised by DDEV. |
| PHP 8.4 deprecation warnings | Match a compatible runtime or plan dependency updates after baseline testing. |
| SMB permission denied | Check credentials, domain and Windows share permissions; use `sudo mount -v /mnt/src` after stopping automount for diagnosis. |

### Drush cannot execute on an SMB share

In the worked example, `chmod +x` did not persist because CIFS was mounted with `file_mode=0600`. The fix was `file_mode=0700` and a clean remount. Close editors and file managers, leave the share in every terminal and stop DDEV first:

```bash
cd ~/src/GWM.lu/drupal
ddev stop
cd /
sudo fuser -vm /mnt/src
sudo systemctl stop mnt-src.automount mnt-src.mount
findmnt --mountpoint /mnt/src
```

Close remaining processes normally if the mount is busy. Once unmounted, edit `/etc/fstab` to use `file_mode=0700`, then:

```bash
sudo systemctl daemon-reload
sudo systemctl start mnt-src.automount
ls /mnt/src
cd ~/src/GWM.lu/drupal
ddev start
ddev drush status
```

This makes all files on the share appear executable to the owner; native Linux storage avoids that limitation.

## References

- [Docker Engine on Ubuntu](https://docs.docker.com/engine/install/ubuntu/)
- [DDEV installation](https://docs.ddev.com/en/stable/users/install/ddev-installation/)
- [DDEV project management](https://docs.ddev.com/en/stable/users/usage/managing-projects/)
- [DDEV database management](https://docs.ddev.com/en/stable/users/usage/database-management/)
- [DDEV custom Compose files](https://docs.ddev.com/en/stable/users/extend/custom-compose-files/)
