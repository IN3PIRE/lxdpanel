#!/bin/bash
set -e

# ═══════════════════════════════════════════════════════════
#  LxDPanel — Container Initialization Script
#  Runs INSIDE newly created LXD containers to set up the
#  LXDE desktop, VNC, SSH, tmux, and default user.
# ═══════════════════════════════════════════════════════════

echo "============================================"
echo "  LxDPanel — Container Initialization"
echo "============================================"

# ─── Configurable Variables ─────────────────────────────────
USERNAME="${LXD_USERNAME:-lxdpanel}"
PASSWORD="${LXD_PASSWORD:-lxdpanel}"
VNC_PORT="${VNC_PORT:-5900}"
NOVNC_PORT="${NOVNC_PORT:-6080}"
SSH_PORT="${SSH_PORT:-22}"
DISPLAY_NUM="${DISPLAY_NUM:-1}"
DISPLAY=":${DISPLAY_NUM}"

# ─── Error Handling ─────────────────────────────────────────
error_handler() {
    local line_no=$1
    local cmd=$2
    echo "[ERROR] Failed at line ${line_no}: ${cmd}"
    exit 1
}
trap 'error_handler ${LINENO} "$BASH_COMMAND"' ERR

# ─── System Updates ─────────────────────────────────────────
echo "[SYSTEM] Updating package lists..."
apt-get update -qq

echo "[SYSTEM] Upgrading installed packages..."
apt-get upgrade -y -qq

# ─── Desktop Environment (LXDE) ─────────────────────────────
echo "[DESKTOP] Installing LXDE desktop environment..."
apt-get install -y -qq \
    lxde \
    lxde-core \
    lxde-common \
    lxterminal \
    lightdm \
    xorg \
    xserver-xorg-core \
    x11vnc \
    xvfb \
    novnc \
    firefox \
    chromium-browser \
    nautilus \
    xterm \
    wget \
    curl \
    ca-certificates \
    sudo \
    tzdata

# ─── SSH Server ─────────────────────────────────────────────
echo "[SSH] Installing and configuring SSH server..."
apt-get install -y -qq openssh-server

# Generate host keys if they don't exist
if [ ! -f /etc/ssh/ssh_host_rsa_key ]; then
    ssh-keygen -A
fi

# Configure SSH
cat > /etc/ssh/sshd_config << 'SSHEOF'
Port 22
Protocol 2
HostKey /etc/ssh/ssh_host_rsa_key
HostKey /etc/ssh/ssh_host_ecdsa_key
HostKey /etc/ssh/ssh_host_ed25519_key
PermitRootLogin no
PubkeyAuthentication yes
PasswordAuthentication yes
ChallengeResponseAuthentication no
UsePAM yes
X11Forwarding yes
PrintMotd no
AcceptEnv LANG LC_*
Subsystem sftp /usr/lib/openssh/sftp-server
SSHEOF

# ─── Tmux ───────────────────────────────────────────────────
echo "[TMUX] Installing tmux..."
apt-get install -y -qq tmux

cat > /etc/skel/.tmux.conf << 'TMUXEOF'
set -g default-terminal "screen-256color"
set -g history-limit 50000
set -g mouse on
set -g status-bg colour235
set -g status-fg white
set -g status-left '#[fg=green]#S '
set -g status-right '#[fg=yellow]%Y-%m-%d %H:%M'
set -g pane-active-border-fg colour46
set -g pane-border-fg colour240
bind r source-file ~/.tmux.conf \; display "Config reloaded"
TMUXEOF

# ─── Default User ───────────────────────────────────────────
echo "[USER] Creating default user: ${USERNAME}..."

if id "${USERNAME}" &>/dev/null; then
    echo "[USER] User ${USERNAME} already exists, skipping creation."
else
    useradd -m -s /bin/bash -G sudo "${USERNAME}"
    echo "${USERNAME}:${PASSWORD}" | chpasswd
    echo "${USERNAME} ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/"${USERNAME}"
    chmod 0440 /etc/sudoers.d/"${USERNAME}"
fi

# Copy tmux config for the user
cp /etc/skel/.tmux.conf "/home/${USERNAME}/"
chown "${USERNAME}:${USERNAME}" "/home/${USERNAME}/.tmux.conf"

# ─── VNC / X11VNC ──────────────────────────────────────────
echo "[VNC] Configuring x11vnc..."

mkdir -p "/home/${USERNAME}/.vnc"
x11vnc -storepasswd "${PASSWORD}" "/home/${USERNAME}/.vnc/passwd" 2>/dev/null || true
chown -R "${USERNAME}:${USERNAME}" "/home/${USERNAME}/.vnc"

# Create VNC startup script
cat > /usr/local/bin/start-vnc.sh << 'VNCEOF'
#!/bin/bash
USERNAME="${LXD_USERNAME:-lxdpanel}"
VNC_PORT="${VNC_PORT:-5900}"
DISPLAY=":${DISPLAY_NUM:-1}"

# Start virtual framebuffer
Xvfb "${DISPLAY}" -screen 0 1280x720x16 &

sleep 1

# Start LXDE desktop session
export DISPLAY="${DISPLAY}"
startlxde &

sleep 2

# Start x11vnc
x11vnc \
    -display "${DISPLAY}" \
    -forever \
    -shared \
    -rfbauth "/home/${USERNAME}/.vnc/passwd" \
    -rfbport "${VNC_PORT}" \
    -bg \
    -o "/var/log/x11vnc.log"

echo "[VNC] x11vnc running on port ${VNC_PORT}"
VNCEOF
chmod +x /usr/local/bin/start-vnc.sh

# ─── noVNC ──────────────────────────────────────────────────
echo "[VNCN] Configuring noVNC..."

cat > /usr/local/bin/start-novnc.sh << 'NOVNCEOF'
#!/bin/bash
NOVNC_PORT="${NOVNC_PORT:-6080}"
VNC_PORT="${VNC_PORT:-5900}"

/usr/share/novnc/utils/novnc_proxy \
    --listen "${NOVNC_PORT}" \
    --vnc "localhost:${VNC_PORT}" \
    --web /usr/share/novnc \
    > /var/log/novnc.log 2>&1 &

echo "[NOVNC] noVNC proxy running on port ${NOVNC_PORT}"
NOVNCEOF
chmod +x /usr/local/bin/start-novnc.sh

# ─── Supervisor Configuration ───────────────────────────────
echo "[SUPERVISOR] Creating supervisor configuration..."

mkdir -p /etc/supervisor/conf.d

cat > /etc/supervisor/conf.d/lxdpanel.conf << 'SUPEOF'
[program:sshd]
command=/usr/sbin/sshd -D
autostart=true
autorestart=true
stdout_logfile=/var/log/supervisor/sshd.log
stderr_logfile=/var/log/supervisor/sshd.err
priority=1

[program:vnc]
command=/usr/local/bin/start-vnc.sh
autostart=true
autorestart=true
stdout_logfile=/var/log/supervisor/vnc.log
stderr_logfile=/var/log/supervisor/vnc.err
priority=2
user=lxdpanel
environment=DISPLAY=":1",LXD_USERNAME="%(ENV_LXD_USERNAME)s"

[program:novnc]
command=/usr/local/bin/start-novnc.sh
autostart=true
autorestart=true
stdout_logfile=/var/log/supervisor/novnc.log
stderr_logfile=/var/log/supervisor/novnc.err
priority=3

[program:tmux]
command=/usr/bin/tmux new-session -d -s lxdpanel
autostart=true
autorestart=true
stdout_logfile=/var/log/supervisor/tmux.log
stderr_logfile=/var/log/supervisor/tmux.err
priority=4
user=lxdpanel
SUPEOF

# ─── Desktop Auto-Start ─────────────────────────────────────
echo "[DESKTOP] Configuring auto-start for desktop environment..."

mkdir -p "/home/${USERNAME}/.config/autostart"

cat > "/home/${USERNAME}/.config/autostart/vnc.desktop" << 'DESKEOF'
[Desktop Entry]
Type=Application
Name=x11vnc
Exec=x11vnc -forever -shared -rfbauth /home/lxdpanel/.vnc/passwd -rfbport 5900
StartupNotify=false
X-LXDE-Need=net
DESKEOF

chown -R "${USERNAME}:${USERNAME}" "/home/${USERNAME}/.config"

# ─── Profile / Environment ──────────────────────────────────
echo "[ENV] Setting up environment..."

cat >> "/home/${USERNAME}/.bashrc" << 'BASHEOF'
# LxDPanel environment
export DISPLAY=:1
export LANG=en_US.UTF-8
export EDITOR=nano

# Aliases
alias ll='ls -la'
alias la='ls -A'
alias l='ls -CF'
alias ..='cd ..'
alias ...='cd ../..'
alias tmux-start='tmux new-session -d -s lxdpanel'
alias tmux-attach='tmux attach-session -t lxdpanel'
alias vnc-status='ps aux | grep x11vnc | grep -v grep'
alias desktop-status='ps aux | grep lxde | grep -v grep'

# Welcome message
echo "Welcome to LxDPanel container!"
echo "  VNC:  http://localhost:6080"
echo "  SSH:  ssh lxdpanel@localhost"
BASHEOF

# ─── Clean Up ───────────────────────────────────────────────
echo "[CLEAN] Removing temporary files..."
apt-get clean
rm -rf /var/lib/apt/lists/* /tmp/* /var/tmp/*

# ─── Start Services ─────────────────────────────────────────
echo "[START] Starting supervisor..."
exec /usr/bin/supervisord -c /etc/supervisor/supervisord.conf -n
