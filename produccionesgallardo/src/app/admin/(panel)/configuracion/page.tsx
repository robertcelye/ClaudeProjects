import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { aiConfigured } from "@/lib/agent";
import { whatsappConfigured } from "@/lib/whatsapp";
import { getSettings } from "@/lib/settings";
import { PageHeader, TONES } from "@/components/admin";
import { Bell, Bot, CalendarCog, CircleAlert, CircleCheck, Globe, KeyRound, type LucideIcon } from "lucide-react";
import { SettingsForm, UsersManager } from "./ConfigClient";

const MODELS = [
  { id: "claude-opus-5-5", label: "Claude Opus 5.5 (recomendado)" },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5 (más rápido y económico)" },
];

function Status({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <div className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${ok ? "border-emerald-200 bg-emerald-50/70" : "border-amber-200 bg-amber-50/70"}`}>
      {ok ? <CircleCheck className="mt-px h-5 w-5 shrink-0 text-emerald-600" /> : <CircleAlert className="mt-px h-5 w-5 shrink-0 text-amber-600" />}
      <div className="min-w-0">
        <p className="font-semibold text-slate-900">{label}</p>
        <p className="mt-0.5 text-xs break-all text-slate-600">{hint}</p>
      </div>
    </div>
  );
}

function SectionTitle({ icon: Icon, tone, title, hint }: { icon: LucideIcon; tone: keyof typeof TONES; title: string; hint?: string }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${TONES[tone]}`}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div>
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      </div>
    </div>
  );
}

export default async function ConfiguracionPage() {
  const me = await requireUser("configuracion");
  const [s, users, h] = await Promise.all([getSettings(), prisma.user.findMany({ orderBy: { createdAt: "asc" } }), headers()]);
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;

  return (
    <>
      <PageHeader eyebrow="Sistema" title="Configuración del sistema y agente IA" subtitle="Ajusta el comportamiento del asistente, notificaciones, agenda, portal y accesos del equipo." />
      <div className="mb-6 grid gap-3 md:grid-cols-3">
        <Status ok={aiConfigured()} label="API de Claude" hint={aiConfigured() ? "ANTHROPIC_API_KEY configurada" : "Sin ANTHROPIC_API_KEY: el agente usa respuestas de respaldo"} />
        <Status ok={whatsappConfigured()} label="WhatsApp Cloud API" hint={whatsappConfigured() ? "Envío real de mensajes activo" : "Sin WHATSAPP_TOKEN / PHONE_NUMBER_ID: modo simulado"} />
        <Status ok={Boolean(process.env.WHATSAPP_VERIFY_TOKEN)} label="Webhook entrante" hint={`${origin}/api/whatsapp/webhook`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5 xl:row-span-2">
          <SectionTitle icon={Bot} tone="indigo" title="Configuración del modelo" hint="Tono de voz y preguntas que hace el asistente por WhatsApp." />
          <SettingsForm>
            <input type="hidden" name="aiEnabledPresent" value="1" />
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="aiEnabled" defaultChecked={s.aiEnabled === "true"} /> Asistente IA activo para nuevos leads
            </label>
            <label className="block">
              <span className="label">Modelo</span>
              <select name="aiModel" defaultValue={s.aiModel} className="input">
                {MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="label">Prompt del sistema (tono de voz de la empresa)</span>
              <textarea name="aiSystemPrompt" rows={14} defaultValue={s.aiSystemPrompt} className="input font-mono text-xs" />
            </label>
            <label className="block">
              <span className="label">Preguntas de calificación (una por línea)</span>
              <textarea name="aiQualificationQuestions" rows={5} defaultValue={s.aiQualificationQuestions} className="input" />
            </label>
            <label className="block">
              <span className="label">Enlaces de catálogo que el agente puede compartir</span>
              <textarea name="catalogLinks" rows={3} defaultValue={s.catalogLinks} className="input" />
            </label>
          </SettingsForm>
        </section>

        <section className="card p-5">
          <SectionTitle icon={Bell} tone="amber" title="Parámetros de notificación" hint="A quién avisamos cuando un cliente está calificado." />
          <SettingsForm>
            <label className="block">
              <span className="label">WhatsApp que reciben alertas de clientes calificados (uno por línea)</span>
              <textarea name="notificationNumbers" rows={3} defaultValue={s.notificationNumbers} className="input font-mono" />
            </label>
            <label className="block">
              <span className="label">WhatsApp público de la empresa (botón “escribir primero”)</span>
              <input name="businessWhatsapp" defaultValue={s.businessWhatsapp} className="input font-mono" />
            </label>
            <label className="block">
              <span className="label">Webhook externo al recibir un lead (n8n, Make, Zapier — opcional)</span>
              <input name="leadWebhookUrl" defaultValue={s.leadWebhookUrl} placeholder="https://…" className="input" />
            </label>
          </SettingsForm>
        </section>

        <section className="card p-5">
          <SectionTitle icon={CalendarCog} tone="blue" title="Agenda y logística" hint="Horarios de reunión y tiempos de desmontaje." />
          <SettingsForm>
            <div className="grid gap-3 sm:grid-cols-3">
              <label><span className="label">Horario de reuniones</span><input name="meetingHours" defaultValue={s.meetingHours} pattern="\d{2}:\d{2}-\d{2}:\d{2}" className="input" /></label>
              <label><span className="label">Duración cita (min)</span><input name="meetingDurationMinutes" type="number" min={15} defaultValue={s.meetingDurationMinutes} className="input" /></label>
              <label><span className="label">Horas de desmontaje</span><input name="teardownHours" type="number" min={0} defaultValue={s.teardownHours} className="input" /></label>
            </div>
          </SettingsForm>
        </section>
      </div>

      <section className="card mt-6 p-5">
        <SectionTitle icon={Globe} tone="emerald" title="Portal público" hint="Datos visibles en la web, redes sociales y contenido multimedia." />
        <SettingsForm>
          <div className="grid gap-3 md:grid-cols-3">
            <label><span className="label">Nombre comercial</span><input name="companyName" defaultValue={s.companyName} className="input" /></label>
            <label><span className="label">Correo de contacto</span><input name="contactEmail" defaultValue={s.contactEmail} className="input" /></label>
            <label><span className="label">Video reel del hero (URL .mp4)</span><input name="heroVideoUrl" defaultValue={s.heroVideoUrl} placeholder="/media/reel.mp4" className="input" /></label>
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            <label><span className="label">Facebook (URL)</span><input name="facebookUrl" defaultValue={s.facebookUrl} placeholder="https://facebook.com/…" className="input" /></label>
            <label><span className="label">Instagram (URL)</span><input name="instagramUrl" defaultValue={s.instagramUrl} placeholder="https://instagram.com/…" className="input" /></label>
            <label><span className="label">TikTok (URL)</span><input name="tiktokUrl" defaultValue={s.tiktokUrl} placeholder="https://tiktok.com/@…" className="input" /></label>
            <label><span className="label">YouTube (URL)</span><input name="youtubeUrl" defaultValue={s.youtubeUrl} placeholder="https://youtube.com/@…" className="input" /></label>
          </div>
          <label className="block">
            <span className="label">Formatos de la banda (JSON: name, members, description, videoUrl, audioUrl)</span>
            <textarea name="bandFormats" rows={10} defaultValue={s.bandFormats} className="input font-mono text-xs" />
          </label>
        </SettingsForm>
      </section>

      <section className="card mt-6 p-5">
        <SectionTitle icon={KeyRound} tone="slate" title="Gestión de accesos" />
        <p className="-mt-2 mb-4 text-xs text-slate-500">Administrador: acceso total · Ventas: tablero, calendario, CRM, presupuestos · Logística: tablero, calendario, inventario y expedientes (solo lectura comercial).</p>
        <UsersManager meId={me.id} users={users.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, active: u.active }))} />
      </section>
    </>
  );
}
