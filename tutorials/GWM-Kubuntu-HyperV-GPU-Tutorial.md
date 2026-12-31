# Kubuntu on Hyper-V: Desktop Integration and NVIDIA GPU Acceleration

**A step-by-step guide to a full-screen KDE desktop and GPU-accelerated OpenGL in a Windows-hosted virtual machine**  
Reference setup documented: 31 December 2026

Have you installed Kubuntu in Hyper-V, but found that the desktop feels sluggish, the display does not fit your screen, or Windows–Linux clipboard integration is missing? Does `glxinfo -B` report `llvmpipe` and `Accelerated: no`, even though your Windows computer has a capable NVIDIA graphics card?

This tutorial walks through a configuration that addresses two separate parts of that problem: **desktop integration through Hyper-V Enhanced Session**, and **hardware-accelerated OpenGL through an NVIDIA GPU partition**. It is intended for readers who want a complete KDE desktop inside a normal Hyper-V virtual machine, whether for software development, everyday Linux applications, or a separate Linux workspace.

The VM remains a Kubuntu installation managed through Hyper-V Manager. The procedure does not convert it to WSL, replace KDE, or require project-specific development software. It uses WSL's graphics libraries as part of the GPU bridge, not a WSL distribution as the desktop.

## Is this tutorial for you?

The closest match is a **Generation 2 Kubuntu VM on a Windows Hyper-V host with an NVIDIA GPU**. You can already boot the VM, but want better full-screen integration and a rendering path that uses the GPU instead of the CPU-based LLVMpipe renderer.

The walkthrough starts after Kubuntu has been installed. It covers SSH access, Enhanced Session, avoiding competing graphical logins, assigning the GPU, installing the Linux driver and graphics libraries, and applying the working renderer to KDE. If Enhanced Session is already working, compare its configuration with steps 1–3 rather than overwriting working settings unnecessarily; the GPU-specific work starts in step 4.

**The reference hardware is an RTX 4070.** The exact software versions are listed below. Readers with a similar NVIDIA setup can use this as a starting point, but different GPU models, kernels, desktop environments, or xRDP versions still need their own compatibility checks. This is not a universal GPU-passthrough recipe for every Linux distribution or graphics card.

The demonstrated OpenGL result was:

```text
Accelerated: yes
OpenGL renderer string: D3D12 (NVIDIA GeForce RTX 4070)
```

A successful application test is the first milestone. The final step separately checks whether KDE's compositor is using the accelerated renderer too.

> **Project background:** This tutorial was developed while creating a Linux development platform for **GWM.lu**. That project provided the practical setting for the work; the instructions themselves are not specific to GWM.lu and do not require its applications, accounts, or files.

> **Scope:** This is a rebuild tutorial based on a working installation, not an instruction to rerun everything on an already configured VM. The GPU path uses a community kernel module. The reference configuration identifies what was demonstrated; compatibility with other kernels, GPUs, or newer packages is not established by this guide.

## Before you begin

Start with a **Generation 2 Kubuntu VM** that boots normally, has network access, and has an existing user account with `sudo` access. Installation from the Kubuntu ISO is outside this tutorial.

### Reference configuration

| Component | Configuration used |
|---|---|
| Host GPU | NVIDIA GeForce RTX 4070 |
| Guest distribution | Kubuntu / Ubuntu 26.04-series |
| Linux kernel | `7.0.0-56-generic` |
| Desktop | KDE Plasma, X11 remote session |
| xRDP / xorgxrdp | `0.10.1` / `0.10.2` |
| Mesa | `26.2.4` |
| GPU module installer | `staralt/dxgkrnl-dkms`, revision `02565c9` |

### Adapt the example names to your machine

The commands use the following examples. Replace them where indicated; no particular VM name or Linux username is required.

| Setting | Example used in the commands | Where to adapt it |
|---|---|---|
| Hyper-V VM name | `Kubuntu` | `$vm` in step 4 and the `vmconnect.exe` command |
| Linux username | `linuxuser` | `$linuxUser` in step 6; use your existing normal account |
| NVIDIA GPU model | `NVIDIA GeForce RTX 4070` | `$gpuName` in step 6; use the exact Windows-reported name |
| GPU PCI identifier | `VEN_10DE&DEV_2786` | `$gpuIdPattern` in step 4; this default identifies the reference RTX 4070 |
| VM address | Your VM's current IPv4 address | Enter it when the copy script prompts |

For a different NVIDIA GPU, identify its values in **Windows PowerShell** before adapting the two GPU selectors:

```powershell
Get-CimInstance Win32_VideoController | Format-Table Name, PNPDeviceID
Get-VMHostPartitionableGpu | Select-Object Name
```

The selected GPU must appear in the partitionable-GPU output. These checks identify the host device; they do not prove that the Linux driver supports a different model. Keep the two selectors pointed at the same physical GPU, especially on hosts that also have integrated graphics.

Linux commands use `$HOME`, so run them as your normal user, **not from a root login**. The account name `linuxuser` is only an example; do not create an extra account for this tutorial.

### Know which terminal to use

| Label in this tutorial | Where to run it |
|---|---|
| **Windows — Administrator PowerShell** | An elevated PowerShell on the Windows host |
| **Kubuntu — PuTTY / SSH** | Your normal Linux account over SSH; use `sudo` where shown |
| **Kubuntu — Konsole** | A terminal opened inside the Enhanced Session desktop |

Use one graphical session for your account: **Enhanced Session**. Leave the basic console at its login screen. PuTTY can remain connected throughout.

### Windows graphics-library prerequisites

The host needs its working NVIDIA driver, the Windows OpenSSH client (`ssh.exe` and `scp.exe`), and the WSL graphics runtime. The runtime supplies these files:

```text
libdxcore.so
libd3d12.so
libd3d12core.so
```

The copy step searches both of these locations:

```text
C:\Program Files\WSL\lib
C:\Windows\System32\lxss\lib
```

**Only when the WSL runtime is missing**, install the WSL components without creating a Linux distribution:

```powershell
wsl --install --no-distribution
```

Run that command in Administrator PowerShell and complete any requested Windows restart before proceeding. The tutorial uses the graphics libraries; the workstation remains the Kubuntu VM. See Microsoft's WSL command reference [1].

> **Security prerequisite:** The demonstrated method disables **the VM's** Secure Boot so the community module can load without a separate signing-key enrollment procedure. Windows Secure Boot and the virtual TPM are left alone. Step 3 checks the guest's disk layout before that change. Review the linked module installer before running it with `sudo`.

**Work through the steps in order. If a command fails or an expected result is missing, stop at that step rather than continuing.**

---

## 1. Establish SSH access

**Kubuntu — basic console, as your normal user**

Install OpenSSH and obtain the VM's IP address:

```bash
sudo apt update
sudo apt install openssh-server
hostname -I
```

Connect PuTTY to that address on port **22**, using your normal Kubuntu username and password. Verify the SSH host identity when first connecting.

Use PuTTY for the remaining Linux setup commands. This avoids depending on clipboard integration before Enhanced Session is configured.

**Kubuntu — PuTTY / SSH**

Install the remote desktop, Plasma X11 session, and graphics test utility:

```bash
sudo apt install xrdp xorgxrdp plasma-session-x11 dbus-user-session mesa-utils
```

Check the installed components:

```bash
xrdp --version
command -v startplasma-x11
```

The reference setup used **xRDP 0.10.1**, compiled with `--enable-vsock`, and returned:

```text
/usr/bin/startplasma-x11
```

> The xRDP configuration in the next step is specifically the working **0.10.1** configuration. A different xRDP version needs its own VMConnect compatibility check; do not assume these legacy security settings are appropriate for every release.

## 2. Configure Enhanced Session inside Kubuntu

### 2.1 Use a Hyper-V socket, not a TCP RDP listener

**Kubuntu — PuTTY / SSH**

Open the existing configuration:

```bash
sudo nano /etc/xrdp/xrdp.ini
```

Within **`[Globals]`**, set these existing entries:

```ini
port=vsock://-1:3389
use_vsock=false
security_layer=rdp
crypt_level=none
max_bpp=32
```

Leave the rest of the file intact. In particular, do not change the separate `port=` entries in the Xorg, Xvnc, or proxy session sections. The explicit `vsock://` syntax selects the transport without setting `use_vsock=true`. [2]

In nano, save with **Ctrl+O**, press **Enter**, then exit with **Ctrl+X**.

> **Important:** These legacy VMConnect settings do not provide TLS/RDP-layer encryption. Use them only with this virtual-socket listener, not a network-facing TCP listener. We verify the absence of a TCP listener below.

### 2.2 Launch Plasma X11 for the remote desktop

Still in PuTTY, as your normal user:

```bash
cat > "$HOME/.xsession" <<'EOF'
#!/bin/sh
export XDG_SESSION_TYPE=x11
export XDG_CURRENT_DESKTOP=KDE
export DESKTOP_SESSION=plasma
exec /usr/bin/startplasma-x11
EOF

chmod 700 "$HOME/.xsession"
```

This selects Plasma X11 for the remote desktop while retaining the distribution's existing `/etc/xrdp/startwm.sh` and X11 startup infrastructure.

### 2.3 Enable the socket driver and remote desktop service

```bash
sudo modprobe hv_sock
printf '%s\n' hv_sock | sudo tee /etc/modules-load.d/hv_sock.conf >/dev/null
sudo systemctl enable xrdp
sudo systemctl restart xrdp-sesman xrdp
```

Verify:

```bash
systemctl is-active xrdp xrdp-sesman
sudo ss -lpn --vsock
sudo ss -ltnp 'sport = :3389'
```

**Continue when both services report `active`, xRDP listens on virtual-socket port `3389`, and the TCP check lists no listener.** A header with no connection row is normal for the TCP check.

## 3. Prevent a second desktop and check the disk

### 3.1 Disable automatic login to the basic console

**Kubuntu — PuTTY / SSH**

Open:

```bash
sudo nano /etc/sddm.conf
```

Add the following section, or edit the existing `[Autologin]` section. Preserve other settings:

```ini
[Autologin]
User=
Session=
Relogin=false
```

Save and exit. `/etc/sddm.conf` overrides SDDM's lower-priority configuration directories; the empty `User` disables automatic login. [3]

The operating model is simple: log into **Enhanced Session** as your regular user, and leave the basic console at its login screen. Do not start a second KDE desktop for the same account. [4]

### 3.2 Check the disk before changing guest Secure Boot

```bash
sudo lsblk -e 7 -o NAME,TYPE,FSTYPE,SIZE,MOUNTPOINTS
sudo cat /etc/crypttab
```

The reference installation had an unencrypted root partition:

```text
NAME   TYPE FSTYPE   SIZE MOUNTPOINTS
sda    disk          127G
├─sda1 part vfat     300M /boot/efi
└─sda2 part ext4   126.7G /
```

Its `/etc/crypttab` contained only comments.

**Proceed with the Secure Boot change below only after checking your own layout.** An `ext4` filesystem directly on a partition, as above, has no intervening block-encryption layer. If your root disk uses encryption—especially TPM-bound unlocking—resolve its recovery/unlocking requirements before changing Secure Boot. Do not clear or disable the virtual TPM. Ubuntu documents the module-signing alternative for deployments that retain Secure Boot. [5]

Save your open work and shut down Kubuntu:

```bash
sudo poweroff
```

## 4. Configure Hyper-V and attach the NVIDIA GPU

### 4.1 Enable Enhanced Session on the host

**Windows — Hyper-V Manager**

Open **Hyper-V Settings** for the host, not the VM's hardware settings. Enable both:

- **Server → Enhanced Session Mode Policy → Allow enhanced session mode**
- **User → Enhanced Session Mode → Use enhanced session mode**

These host controls allow VMConnect to offer an enhanced connection when the guest is ready. [6]

### 4.2 Attach the GPU and select HvSocket

**Windows — Administrator PowerShell, with Kubuntu off**

The block below selects the NVIDIA GPU using `$gpuIdPattern`, sets the GPU address-space options used in the reference setup, and enables the Hyper-V socket transport. The default identifier matches the demonstrated RTX 4070; use the matching identifier from your own host if you are adapting the guide. The virtual TPM is not changed. [7]

As in the recorded host setup, new and automatic checkpoints are disabled for this VM; existing checkpoints are not deleted.

Your existing **startup RAM, maximum RAM, and Dynamic Memory policy are preserved**. When Dynamic Memory is enabled, the minimum is set equal to startup RAM: that was the constraint enforced by this Hyper-V host with a GPU partition attached. There is no prescribed 12 GiB allocation. [8]

```powershell
& {
    $ErrorActionPreference = 'Stop'
    $vm = 'Kubuntu'  # Your existing Hyper-V VM name.
    $gpuIdPattern = 'VEN_10DE&DEV_2786'  # Reference RTX 4070; adapt if needed.

    if ((Get-VM -Name $vm).State -ne 'Off') {
        throw 'Shut down Kubuntu normally before continuing.'
    }

    # Select a specific NVIDIA GPU, not an arbitrary or integrated adapter.
    $gpu = @(Get-VMHostPartitionableGpu |
        Where-Object { $_.Name -match $gpuIdPattern })

    if ($gpu.Count -ne 1) {
        throw 'Could not uniquely identify the selected NVIDIA GPU. Check $gpuIdPattern. No settings changed.'
    }

    $existing = @(Get-VMGpuPartitionAdapter -VMName $vm)
    if ($existing.Count -gt 1 -or
        ($existing.Count -eq 1 -and
         $existing[0].InstancePath -ne $gpu[0].Name)) {
        throw 'An unexpected GPU adapter is already attached. No settings changed.'
    }

    # Preserve the current memory policy and startup/maximum allocation.
    $memory = Get-VMMemory -VMName $vm
    if ($memory.DynamicMemoryEnabled -and
        $memory.Minimum -ne $memory.Startup) {
        Set-VMMemory -VMName $vm -MinimumBytes $memory.Startup
    }

    Set-VM -Name $vm `
        -AutomaticCheckpointsEnabled $false `
        -CheckpointType Disabled `
        -EnhancedSessionTransportType HvSocket `
        -GuestControlledCacheTypes $true `
        -LowMemoryMappedIoSpace 1GB `
        -HighMemoryMappedIoSpace 16GB

    # Guest Secure Boot only: the disk check in step 3 comes first.
    Set-VMFirmware -VMName $vm -EnableSecureBoot Off

    if ($existing.Count -eq 0) {
        Add-VMGpuPartitionAdapter -VMName $vm -InstancePath $gpu[0].Name
    }

    Start-VM -Name $vm

    Get-VM -Name $vm |
        Format-List Name, State, EnhancedSessionTransportType

    Get-VMGpuPartitionAdapter -VMName $vm |
        Format-List VMName, InstancePath

    Get-VMMemory -VMName $vm |
        Select-Object VMName, DynamicMemoryEnabled,
            @{Name='MinimumGiB'; Expression={$_.Minimum / 1GB}},
            @{Name='StartupGiB'; Expression={$_.Startup / 1GB}},
            @{Name='MaximumGiB'; Expression={$_.Maximum / 1GB}} |
        Format-List
}
```

**Expected:** your VM is running, its transport is `HvSocket`, and its GPU instance path contains the identifier you selected (`VEN_10DE&DEV_2786` in the RTX 4070 example).

The `1GB` and `16GB` MMIO settings are device address-space windows, not guest RAM assignments. Attaching a GPU partition does not yet prove that Linux can use it; the next steps supply the missing driver and libraries. [7]

### 4.3 Connect to the integrated desktop

Use your VM's name in place of `Kubuntu` when it differs:

```powershell
vmconnect.exe localhost "Kubuntu" /edit
```

Select your desired resolution or full-screen display in the Enhanced Session dialog. Enable clipboard redirection in the local-resource options as needed. [6]

At the xRDP login screen, select **Xorg** and sign in with your normal Kubuntu account. Do not also log into the basic console.

**Confirm that the KDE desktop opens before proceeding.** At this point it may still use software rendering; GPU acceleration is installed next.

## 5. Install the Linux GPU-PV driver

**Kubuntu — PuTTY / SSH**

The community module exposes `/dev/dxg`, the interface through which Linux reaches the host's GPU-PV stack. The installer revision below was used with the existing `7.0.0-56-generic` kernel; it builds an additional module rather than replacing that kernel. [9], [10]

Run:

```bash
(
    set -euo pipefail

    kernel="$(uname -r)"

    if ! modinfo -k "$kernel" dxgkrnl >/dev/null 2>&1; then
        sudo apt update
        sudo apt install -y --no-install-recommends \
            build-essential dkms git ca-certificates \
            "linux-headers-$kernel"

        mkdir -p "$HOME/gpu-pv"
        cd "$HOME/gpu-pv"

        if [ ! -d dxgkrnl-dkms/.git ]; then
            git clone https://github.com/staralt/dxgkrnl-dkms.git
        fi

        cd dxgkrnl-dkms
        git checkout --detach 02565c9

        sudo bash -e ./install.sh -n -k "$kernel"
    fi

    sudo modprobe pci_hyperv
    sudo modprobe dxgkrnl

    echo "=== GPU DRIVER ==="
    modinfo -F filename dxgkrnl

    echo "=== GPU DEVICE ==="
    ls -l /dev/dxg
)
```

The reference installation returned:

```text
=== GPU DRIVER ===
/lib/modules/7.0.0-56-generic/updates/dkms/dxgkrnl.ko.zst

=== GPU DEVICE ===
crw-rw-rw- 1 root root 10, 265 ... /dev/dxg
```

**Continue only when `/dev/dxg` exists.** Do not install an ordinary Linux `nvidia-driver-*` package for this path: Windows manages the physical GPU, while this guest uses the paravirtualized interface and matching userspace files. [9], [10]

The installer revision is pinned, but it fetches an upstream WSL kernel branch that can change. It is not a completely frozen source bundle, and future kernels still need compatibility verification. [9]

## 6. Install the matching Windows graphics libraries

The kernel module needs the WSL D3D12/DXCore runtime and the Linux userspace components shipped with the active NVIDIA Windows driver. Copy them from **the same Windows host running the VM**, rather than using an arbitrary downloaded driver package. [9], [10]

### 6.1 Copy the files from Windows

**Windows — Administrator PowerShell, with Kubuntu running**

The block finds the active driver directory for the selected NVIDIA GPU and the graphics runtime, then copies them through SSH. Set `$linuxUser` to your existing Linux account and `$gpuName` to the exact Windows-reported name of the GPU assigned in step 4. It prompts for the same IPv4 address used in PuTTY.

```powershell
& {
    $ErrorActionPreference = 'Stop'
    $linuxUser = 'linuxuser'  # Replace with your existing Linux username.
    $gpuName = 'NVIDIA GeForce RTX 4070'  # Exact name of the GPU from step 4.

    Get-Command ssh.exe, scp.exe -ErrorAction Stop | Out-Null

    $runtime = $null
    foreach ($directory in @(
        "$env:ProgramFiles\WSL\lib",
        "$env:windir\System32\lxss\lib"
    )) {
        if ((Test-Path "$directory\libdxcore.so") -and
            (Test-Path "$directory\libd3d12.so") -and
            (Test-Path "$directory\libd3d12core.so")) {
            $runtime = $directory
            break
        }
    }

    if (-not $runtime) {
        throw 'WSL graphics runtime missing. Complete the prerequisite before continuing.'
    }

    $nvidia = @(Get-CimInstance Win32_VideoController |
        Where-Object { $_.Name -eq $gpuName })

    if ($nvidia.Count -ne 1) {
        throw 'Could not uniquely identify the selected NVIDIA GPU. Check $gpuName.'
    }

    $driver = [regex]::Match(
        ($nvidia[0].InstalledDisplayDrivers -join ','),
        '(?i)[A-Z]:\\Windows\\System32\\DriverStore\\FileRepository\\[^\\,"]+'
    ).Value

    if (-not $driver -or -not (Test-Path -LiteralPath $driver)) {
        throw 'Could not locate the active NVIDIA driver directory.'
    }

    $driverName = Split-Path -Leaf $driver
    $ip = (Read-Host 'Kubuntu IPv4 address, as used in PuTTY').Trim()
    $target = "${linuxUser}@$ip"

    Write-Host "NVIDIA driver: $driver"
    Write-Host "WSL libraries: $runtime"

    ssh.exe $target "mkdir -p ~/gpu-pv/bridge/drivers && printf '%s\n' '$driverName' > ~/gpu-pv/bridge/driver-name"
    if ($LASTEXITCODE -ne 0) {
        throw 'SSH preparation failed.'
    }

    scp.exe -r $driver "${target}:~/gpu-pv/bridge/drivers/"
    if ($LASTEXITCODE -ne 0) {
        throw 'NVIDIA driver copy failed.'
    }

    scp.exe -r $runtime "${target}:~/gpu-pv/bridge/"
    if ($LASTEXITCODE -ne 0) {
        throw 'WSL graphics-library copy failed.'
    }

    Write-Host 'Graphics files copied successfully.'
}
```

**Continue after “Graphics files copied successfully.”** Windows OpenSSH may ask for your Linux password more than once. Keep normal SSH host-key verification enabled.

### 6.2 Install the copied files in Kubuntu

**Kubuntu — PuTTY / SSH**

```bash
(
    set -euo pipefail

    stage="$HOME/gpu-pv/bridge"
    driver_name="$(tr -d '\r\n' < "$stage/driver-name")"

    if [[ ! "$driver_name" =~ ^[A-Za-z0-9_.-]+$ ]]; then
        echo "Unexpected driver directory name."
        exit 1
    fi

    driver_source="$stage/drivers/$driver_name"
    driver_target="/usr/lib/wsl/drivers/$driver_name"
    test -d "$driver_source"

    for library in libdxcore.so libd3d12.so libd3d12core.so; do
        if [ ! -f "$stage/lib/$library" ]; then
            echo "Missing copied library: $library"
            exit 1
        fi
    done

    sudo install -d /usr/lib/wsl/lib "$driver_target"
    sudo cp -a "$stage/lib/." /usr/lib/wsl/lib/
    sudo cp -a "$driver_source/." "$driver_target/"

    sudo chown -R root:root /usr/lib/wsl/lib "$driver_target"
    sudo chmod -R a+rX /usr/lib/wsl/lib "$driver_target"

    for library in "$driver_target"/*.so*; do
        [ -f "$library" ] || continue
        sudo ln -sfn "$library" \
            "/usr/lib/wsl/lib/$(basename "$library")"
    done

    sudo ln -sfn libd3d12core.so /usr/lib/wsl/lib/libD3D12Core.so
    sudo ln -sfn libd3d12.so /usr/lib/wsl/lib/libD3D12.so

    printf '%s\n' '/usr/lib/wsl/lib' |
        sudo tee /etc/ld.so.conf.d/gpu-pv.conf >/dev/null

    sudo ldconfig
    echo "Graphics libraries installed."
)
```

No ordinary NVIDIA Linux kernel driver is added. The copied libraries complete the userspace bridge to the GPU already assigned by Hyper-V.

## 7. Verify that OpenGL uses the assigned NVIDIA GPU

**Kubuntu — Konsole inside Enhanced Session, without `sudo`**

Run this single-line test:

```bash
env -u LIBGL_ALWAYS_SOFTWARE -u LIBGL_ALWAYS_INDIRECT LD_LIBRARY_PATH="/usr/lib/wsl/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}" GALLIUM_DRIVER=d3d12 MESA_LOADER_DRIVER_OVERRIDE=d3d12 MESA_D3D12_DEFAULT_ADAPTER_NAME=NVIDIA glxinfo -B
```

It selects the Mesa D3D12 driver and NVIDIA adapter for this command only. [11]

**Required result:** `Accelerated: yes` and a D3D12 renderer identifying your assigned NVIDIA GPU. The reference RTX 4070 produced:

```text
Device: D3D12 (NVIDIA GeForce RTX 4070)
Accelerated: yes
OpenGL renderer string: D3D12 (NVIDIA GeForce RTX 4070)
```

These lines were observed in the reference installation. For another compatible model, the GPU name will differ; the important distinction is a hardware D3D12 renderer rather than `llvmpipe`.

**If the renderer still says `llvmpipe`, or the command fails, stop here.** Do not force KDE to use the GPU until this test passes. Run the test in the actual desktop, not in PuTTY or a root shell.

## 8. Make KDE use the verified renderer

### 8.1 Save the working environment

**Kubuntu — Konsole, as your normal user, without `sudo`**

```bash
mkdir -p "$HOME/.config/plasma-workspace/env"

cat > "$HOME/.config/plasma-workspace/env/gpu-pv.sh" <<'EOF'
#!/bin/sh

# Do not force software or indirect OpenGL rendering.
export LIBGL_ALWAYS_SOFTWARE=false
export LIBGL_ALWAYS_INDIRECT=false

# Use the GPU-PV graphics libraries and NVIDIA D3D12 renderer.
export LD_LIBRARY_PATH="/usr/lib/wsl/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export GALLIUM_DRIVER=d3d12
export MESA_LOADER_DRIVER_OVERRIDE=d3d12
export MESA_D3D12_DEFAULT_ADAPTER_NAME=NVIDIA
EOF

chmod 700 "$HOME/.config/plasma-workspace/env/gpu-pv.sh"
```

Plasma reads these environment scripts when starting a session. Creating the file does **not** change an already-running terminal or compositor. [12]

Verify the saved file in the current terminal:

```bash
source "$HOME/.config/plasma-workspace/env/gpu-pv.sh"
glxinfo -B | grep -E 'Accelerated:|OpenGL renderer string:'
```

Expected for the reference GPU—and observed during the installation:

```text
    Accelerated: yes
OpenGL renderer string: D3D12 (NVIDIA GeForce RTX 4070)
```

### 8.2 Log out of KDE completely

**Save your work, then choose KDE's “Log Out”.**

Do not just close the Hyper-V window: disconnecting can leave the old desktop running with its old environment.

Reconnect through **Enhanced Session → Xorg → your regular user**. A VM reboot is not required merely to apply this KDE startup file. [12]

### 8.3 Verify the fresh desktop

Open a **new Konsole** and run the following **without sourcing the file again**:

```bash
echo "=== INHERITED GPU SETTINGS ==="
printenv GALLIUM_DRIVER MESA_LOADER_DRIVER_OVERRIDE MESA_D3D12_DEFAULT_ADAPTER_NAME

echo "=== APPLICATION RENDERER ==="
glxinfo -B | grep -E 'Accelerated:|OpenGL renderer string:'

echo "=== COMPOSITOR ACTIVE ==="
qdbus6 org.kde.KWin /Compositor org.kde.kwin.Compositing.active

echo "=== KDE COMPOSITOR ==="
qdbus6 org.kde.KWin /KWin org.kde.KWin.supportInformation |
    sed -n '/^Compositing/,/^Loaded Effects/p'
```

The inherited settings should be:

```text
d3d12
d3d12
NVIDIA
```

The application test should report `Accelerated: yes` and a D3D12 renderer naming your NVIDIA GPU (`D3D12 (NVIDIA GeForce RTX 4070)` in the reference setup).

For **KDE compositing** to be hardware-accelerated, its own report must also identify that NVIDIA/D3D12 renderer and say `Compositing is active`. An active compositor alone is not enough; it can also run on software rendering.

**Completion check:** the unprefixed application test passes in a fresh desktop, and KWin independently reports the GPU renderer. The original installation confirmed application acceleration and improved desktop responsiveness; its final post-login KWin dump was not retained, so this is a verification target rather than a reproduced result.

---

## Using the finished workstation

Connect through Hyper-V Enhanced Session for the desktop and use PuTTY for administration. Keep local automatic login disabled. Log out of KDE—not merely disconnect—before switching between basic and enhanced graphical sessions or applying changes to the startup environment.

The GPU path now has these components:

```text
KDE / OpenGL applications
    → Mesa D3D12
    → copied WSL and NVIDIA libraries
    → /dev/dxg and dxgkrnl
    → Hyper-V GPU partition
    → assigned NVIDIA GPU
```

Enhanced Session still delivers the desktop to Windows through xRDP and HvSocket. **Accelerated rendering does not automatically mean NVIDIA hardware encoding for xRDP**, nor does this tutorial configure CUDA, Vulkan, or browser-specific video acceleration.

## A small recovery and maintenance reference

These are conditional checks, not additional installation work.

### A. A new desktop still reports LLVMpipe

Check the inherited variables from step 8. If manually sourcing `gpu-pv.sh` fixes `glxinfo`, the saved renderer works but the new environment has not reached that process. Verify that you really logged out of KDE and started a new Enhanced Session; reconnecting to the same desktop is not enough.

### B. The GPU startup file prevents login

Connect through PuTTY as the same user and move the file out of Plasma's environment directory:

```bash
mv -i "$HOME/.config/plasma-workspace/env/gpu-pv.sh" \
      "$HOME/gpu-pv.sh.disabled"
```

Start a fresh desktop session afterward. This removes the forced per-user renderer selection without removing the GPU partition or changing RAM. Avoid forcibly ending a session that contains unsaved work.

### C. Check the driver after a reboot or kernel update

```bash
uname -r
modinfo -F filename dxgkrnl
ls -l /dev/dxg
dkms status
```

If the module exists but `/dev/dxg` is missing, try the same load commands used during installation:

```bash
sudo modprobe pci_hyperv
sudo modprobe dxgkrnl
ls -l /dev/dxg
```

**Only if that restores the missing device**, enable explicit loading on subsequent boots:

```bash
printf '%s\n' pci_hyperv dxgkrnl |
    sudo tee /etc/modules-load.d/gpu-pv.conf >/dev/null
```

This is a conditional persistence measure, not a separately verified step from the original successful session. Future kernel compatibility is not guaranteed by DKMS; keep a known-working kernel available until an updated kernel passes the GPU test.

### D. Windows NVIDIA or WSL runtime updates

The guest contains copied files, not a live synchronization with Windows. After a host driver/runtime change, refresh the matching files from step 6 as needed and repeat the fresh-session tests. Verify that links in `/usr/lib/wsl/lib` point to the current copied driver directory rather than an older package.

---

## References

The references below document the components and interfaces used in the walkthrough. The demonstrated results come from the reference installation; these sources do not establish compatibility with every GPU model or future software release.

1. [Microsoft — WSL basic commands][1]
2. [xRDP 0.10.1 — configuration template][2]
3. [SDDM — configuration and autologin precedence][3]
4. [xRDP — shared user-session environment discussion][4]
5. [Ubuntu — Secure Boot and kernel-module signing][5]
6. [Microsoft — VMConnect Enhanced Session and local resources][6]
7. [Microsoft — GPU paravirtualization][7] and [Add-VMGpuPartitionAdapter][7a]
8. [Microsoft — Set-VMMemory][8]. The minimum/startup equality constraint was also explicitly reported by the tested Hyper-V host.
9. [dxgkrnl-dkms — selected installer][9] and [project README at the same revision][9a]
10. [Microsoft — DirectX on Linux architecture][10]
11. [Mesa — D3D12 driver][11] and [environment variables][11a]
12. [KDE — session environment variables][12]

[1]: https://learn.microsoft.com/en-us/windows/wsl/basic-commands
[2]: https://raw.githubusercontent.com/neutrinolabs/xrdp/v0.10.1/xrdp/xrdp.ini.in
[3]: https://manpages.ubuntu.com/manpages/resolute/man5/sddm.conf.5.html
[4]: https://github.com/neutrinolabs/xrdp/issues/2007
[5]: https://documentation.ubuntu.com/security/security-features/platform-protections/secure-boot/
[6]: https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/use-local-resources-virtual-machine-connection
[7]: https://learn.microsoft.com/en-us/windows-hardware/drivers/display/gpu-paravirtualization
[7a]: https://learn.microsoft.com/en-us/powershell/module/hyper-v/add-vmgpupartitionadapter?view=windowsserver2025-ps
[8]: https://learn.microsoft.com/en-us/powershell/module/hyper-v/set-vmmemory?view=windowsserver2025-ps
[9]: https://raw.githubusercontent.com/staralt/dxgkrnl-dkms/02565c9/install.sh
[9a]: https://raw.githubusercontent.com/staralt/dxgkrnl-dkms/02565c9/README.md
[10]: https://devblogs.microsoft.com/directx/directx-heart-linux/
[11]: https://docs.mesa3d.org/drivers/d3d12.html
[11a]: https://docs.mesa3d.org/envvars.html
[12]: https://userbase.kde.org/Session_Environment_Variables
