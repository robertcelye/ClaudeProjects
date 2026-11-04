# Despliegue con Docker

Todo corre con `docker compose`: **PostgreSQL**, un paso de **migraciones** (que crea el administrador inicial), la **app** Next.js y un servicio que la publica en Internet con HTTPS. Para la publicación hay dos opciones, que se eligen con `COMPOSE_PROFILES` en `.env`:

| Opción | `COMPOSE_PROFILES` | Cuándo usarla |
|---|---|---|
| **A. Cloudflare Tunnel** | `app,tunnel` | Laptop o PC en casa u oficina, sin IP pública y sin abrir puertos del router |
| **B. Caddy + Let's Encrypt** | `app,caddy` | VPS con IP pública y puertos 80/443 abiertos |

```
A)  Visitante ─HTTPS─▶ Cloudflare ◀══túnel saliente══ cloudflared ─▶ app:3000 ─▶ db:5432
B)  Visitante ─HTTPS─▶ Caddy (80/443 en el VPS) ─────────────────▶ app:3000 ─▶ db:5432
                         migrate: corre una vez por arranque (migraciones + semilla si la base está vacía)
```

---

## A. Laptop/PC con Cloudflare Tunnel

### A.1 Requisitos

- Docker (Docker Desktop en Windows/macOS, o Docker Engine en Linux) con al menos **4 GB de RAM** asignados para compilar.
- Un dominio gestionado en Cloudflare (los DNS del dominio deben estar en Cloudflare).
- Git.

`cloudflared` no tiene que estar instalado en la laptop: el stack lo trae como contenedor. Si ya lo tiene instalado, vea la variante al final de esta sección.

### A.2 Crear el túnel en Cloudflare

1. En [one.dash.cloudflare.com](https://one.dash.cloudflare.com) vaya a **Networks → Tunnels → Create a tunnel**, elija **Cloudflared** y póngale un nombre, por ejemplo `produccionesgallardo`.
2. En la pantalla de instalación elija **Docker** y copie el **token**: es la cadena larga que aparece después de `--token`. No ejecute el comando que muestra; el token va en `.env`.
3. En la pestaña **Public Hostname**, agregue:
   - Subdomain: vacío (o `www`). Domain: `produccionesgallardo.com`.
   - Service: **Type** `HTTP`, **URL** `app:3000`.

   Cloudflare crea el registro DNS y el certificado HTTPS automáticamente.

### A.3 Instalar y arrancar

```bash
git clone -b claude/propuesta-tecnica-twyilq https://github.com/robertcelye/ClaudeProjects.git
cd ClaudeProjects/produccionesgallardo
cp .env.production.example .env
```

Edite `.env`. La primera línea ya viene con `COMPOSE_PROFILES=app,tunnel`. Complete:

| Variable | Valor |
|---|---|
| `TUNNEL_TOKEN` | El token del paso A.2 |
| `POSTGRES_PASSWORD` | `openssl rand -hex 24` (o cualquier clave larga) |
| `AUTH_SECRET` | `openssl rand -hex 32` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Administrador que se crea en el primer arranque (mínimo 8 caracteres) |
| `ANTHROPIC_API_KEY`, `WHATSAPP_*` | Opcionales al inicio (ver sección C) |

En Windows sin `openssl`, genere las claves en PowerShell con `[guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')`.

```bash
docker compose up -d --build
docker compose ps        # db, app y cloudflared "running"; migrate "exited (0)"
docker compose logs cloudflared | tail   # debe decir "Registered tunnel connection"
```

Abra `https://produccionesgallardo.com`, y el panel en `/admin` con `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Desde la propia laptop también responde en `http://127.0.0.1:3000`. Use esa dirección solo para diagnóstico: el inicio de sesión del panel requiere `https://`.

### A.4 Recomendaciones para una laptop como servidor

- **Que no se suspenda:** desactive la suspensión e hibernación con la tapa cerrada y conectada a la corriente. Mientras la laptop duerme, el sitio queda fuera de línea.
- **Arranque automático:** active "Start Docker Desktop when you sign in" (Windows/macOS) o `sudo systemctl enable docker` (Linux). Los contenedores tienen `restart: unless-stopped` y se levantan solos con Docker.
- **Energía y red:** conéctela por cable si es posible. Un corte de luz o de Internet deja el sitio caído hasta que vuelva.
- **Respaldos fuera de la laptop** (ver sección D): si el disco falla, se pierde la base de datos.

### A.5 Variante: usar el `cloudflared` ya instalado en la laptop

Si prefiere el servicio `cloudflared` del sistema en lugar del contenedor:

1. En `.env` use `COMPOSE_PROFILES=app` (sin `tunnel`).
2. En el Public Hostname del túnel, ponga como URL `localhost:3000` (o el `APP_PORT` que haya definido).
3. Instale el servicio con el token: `cloudflared service install <TOKEN>`.

---

## B. VPS con Caddy

1. Un VPS Linux con al menos 2 GB de RAM, Docker (`curl -fsSL https://get.docker.com | sh`), un **registro A** del dominio hacia la IP del VPS y los puertos 80/443 abiertos:
   ```bash
   ufw allow OpenSSH && ufw allow 80 && ufw allow 443/tcp && ufw allow 443/udp && ufw enable
   ```
2. Clone el repositorio y cree `.env` como en A.3, pero con `COMPOSE_PROFILES=app,caddy` y `DOMAIN=produccionesgallardo.com` (o `produccionesgallardo.com, www.produccionesgallardo.com`). `TUNNEL_TOKEN` no se usa.
3. Arranque con `docker compose up -d --build`. Caddy obtiene el certificado HTTPS solo; si falla, revise el DNS y los puertos con `docker compose logs caddy`.

---

## C. Después del primer arranque

- En el primer arranque, `migrate` aplica las migraciones y, como la base está vacía, carga la **semilla base**: administrador, configuración, inventario de ejemplo, cantones de El Oro y marcas. No crea solicitudes de demostración. En los arranques siguientes solo aplica migraciones nuevas.
- Puede borrar `ADMIN_PASSWORD` de `.env`: ya no se usa. Las contraseñas se cambian en **Configuración → Gestión de accesos**, donde también se crean los usuarios de Ventas y Logística.
- **Agente IA:** ponga `ANTHROPIC_API_KEY` en `.env` y aplique con `docker compose up -d`.
- **WhatsApp Cloud API (Meta):**
  1. En [developers.facebook.com](https://developers.facebook.com), cree una app **Business**, agregue **WhatsApp** y registre el número de la empresa.
  2. Genere un **token permanente**: Business Settings → System users, con los permisos `whatsapp_business_messaging` y `whatsapp_business_management`. Va en `WHATSAPP_TOKEN`.
  3. Copie el **Phone number ID** en `WHATSAPP_PHONE_NUMBER_ID` y el **App secret** en `WHATSAPP_APP_SECRET`.
  4. En WhatsApp → Configuration → **Webhook**, configure como Callback URL `https://SU-DOMINIO/api/whatsapp/webhook` y como Verify token el valor de `WHATSAPP_VERIFY_TOKEN`. Suscríbase a **messages**.
  5. Cree una plantilla *Utility* con `{{1}}` nombre y `{{2}}` ticket, por ejemplo: «Hola {{1}}, recibimos tu solicitud {{2}} en Producciones Gallardo. Responde a este mensaje para coordinar la reunión técnica». Ponga su nombre en `WHATSAPP_TEMPLATE_NAME`.
  6. Aplique con `docker compose up -d` y verifique en **Configuración** que los indicadores estén en verde.
- **Video reel:** colóquelo en `public/media/reel.mp4` antes de compilar, o use una URL externa. Luego configure la URL en **Configuración → Portal público**.

## D. Operación diaria

| Tarea | Comando (en la carpeta `produccionesgallardo`) |
|---|---|
| Actualizar a una nueva versión | `git pull && docker compose up -d --build` |
| Ver logs | `docker compose logs -f app` |
| Reiniciar la app | `docker compose restart app` |
| Estado / salud | `docker compose ps` · `curl -s 127.0.0.1:3000/api/health` |
| Consola SQL | `docker compose exec db psql -U gallardo -d gallardo` |
| Detener todo | `docker compose down` (los datos quedan en el volumen `pgdata`) |

### Respaldos

```bash
sh scripts/backup.sh                              # backups/gallardo-AAAAMMDD-HHMMSS.sql.gz (guarda los 14 últimos)
sh scripts/restore.sh backups/gallardo-…sql.gz    # restaura (pide confirmación; reemplaza los datos)
```

En Windows, ejecútelos desde **Git Bash** o **WSL**.

Para respaldos automáticos diarios:

- **Linux/macOS** (`crontab -e`):
  ```
  15 3 * * * cd /ruta/a/produccionesgallardo && sh scripts/backup.sh >> backups/backup.log 2>&1
  ```
- **Windows:** use el Programador de tareas para ejecutar `"C:\Program Files\Git\bin\sh.exe" scripts/backup.sh` en la carpeta del proyecto.

Copie la carpeta `backups/` fuera del equipo: Google Drive, OneDrive, un disco externo o `rclone`.

## Solución de problemas

- **`migrate` termina con error** → `docker compose logs migrate`. Revise `POSTGRES_PASSWORD` y que `ADMIN_PASSWORD` tenga al menos 8 caracteres en el primer arranque.
- **Cloudflare muestra error 502/1033** → `docker compose logs cloudflared`. Revise que el token sea correcto, que el Public Hostname apunte a `http://app:3000` (o a `localhost:3000` en la variante A.5) y que `app` esté *healthy*.
- **Cambié `POSTGRES_PASSWORD` después del primer arranque** → PostgreSQL conserva la contraseña original del volumen. Vuelva al valor anterior, o cámbiela dentro de la base con `ALTER USER gallardo PASSWORD '…';`.
- **No se puede iniciar sesión** → entre por `https://`: la cookie de sesión es segura y no viaja por http.
- **El puerto 3000 ya está ocupado en la laptop** → cambie `APP_PORT` en `.env`.
- **Poca memoria al compilar** → en Docker Desktop, suba la memoria en Settings → Resources; en Linux, agregue swap.
