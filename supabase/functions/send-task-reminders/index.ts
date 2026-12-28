import { createClient } from "npm:@supabase/supabase-js@2";

type QuadrantId = "most_important" | "less_important" | "can_skip";

interface TaskRow {
  id: string;
  user_id: string;
  title: string;
  quadrant: QuadrantId;
  position: number;
}

interface GroupedTasks {
  most_important: TaskRow[];
  less_important: TaskRow[];
  can_skip: TaskRow[];
}

interface ReminderError {
  userId: string;
  email: string;
  error: string;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const QUADRANT_SECTIONS: ReadonlyArray<{
  key: QuadrantId;
  heading: string;
  dotColor: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  emptyText: string;
}> = [
  {
    key: "most_important",
    heading: "Most Important",
    dotColor: "#0EA5E9",
    badgeBg: "#F0F9FF",
    badgeBorder: "#BAE6FD",
    badgeText: "#0369A1",
    emptyText: "Nothing pending here today.",
  },
  {
    key: "less_important",
    heading: "Less Important",
    dotColor: "#93C5FD",
    badgeBg: "#EFF6FF",
    badgeBorder: "#BFDBFE",
    badgeText: "#355477",
    emptyText: "No lighter tasks waiting.",
  },
  {
    key: "can_skip",
    heading: "Can be skipped today",
    dotColor: "#CBD5E1",
    badgeBg: "#F8FAFC",
    badgeBorder: "#E2E8F0",
    badgeText: "#64748B",
    emptyText: "Nothing parked here.",
  },
];

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json",
    },
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatFromAddress(rawFrom: string): string {
  const trimmed = rawFrom.trim();
  if (!trimmed) return "Daily Tasks App <onboarding@resend.dev>";
  if (trimmed.includes("<") && trimmed.includes(">")) return trimmed;
  return `Daily Tasks App <${trimmed}>`;
}

function buildReminderHtml(
  name: string,
  groups: GroupedTasks,
  totalPending: number,
  appUrl: string
): string {
  const safeName = escapeHtml(name);
  const safeAppUrl = escapeHtml(appUrl);
  const taskLabel = totalPending === 1 ? "task" : "tasks";

  const sectionsHtml = QUADRANT_SECTIONS.map((section) => {
    const items = groups[section.key];
    const itemsHtml =
      items.length > 0
        ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:8px;">
            ${items
              .map(
                (task, idx) => `
              <tr>
                <td style="padding:7px 0;${
                  idx > 0 ? "border-top:1px solid #EDF4FC;" : ""
                }vertical-align:top;width:24px;font-size:13px;font-weight:600;color:#6B89A8;">
                  ${idx + 1}.
                </td>
                <td style="padding:7px 0;${
                  idx > 0 ? "border-top:1px solid #EDF4FC;" : ""
                }font-size:14px;line-height:1.5;color:#1E3A5F;">
                  ${escapeHtml(task.title)}
                </td>
              </tr>`
              )
              .join("")}
          </table>`
        : `<p style="margin:8px 0 0;font-size:13px;color:#7B95B0;font-style:italic;">${section.emptyText}</p>`;

    return `
      <tr>
        <td style="padding:0 0 14px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
            style="background-color:#F8FBFF;border:1px solid #DCEBFA;border-radius:12px;">
            <tr>
              <td style="padding:14px 16px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td style="vertical-align:middle;">
                      <span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background-color:${section.dotColor};margin-right:8px;vertical-align:middle;"></span>
                      <span style="font-size:14px;font-weight:600;color:#1E3A5F;vertical-align:middle;">${section.heading}</span>
                    </td>
                    <td align="right" style="vertical-align:middle;">
                      <span style="display:inline-block;padding:2px 8px;border-radius:9999px;font-size:11px;font-weight:600;background-color:${section.badgeBg};border:1px solid ${section.badgeBorder};color:${section.badgeText};">
                        ${items.length}
                      </span>
                    </td>
                  </tr>
                </table>
                ${itemsHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  }).join("");

  const buttonHtml = appUrl
    ? `
      <tr>
        <td align="center" style="padding:8px 0 6px;">
          <a href="${safeAppUrl}"
            style="display:inline-block;background-color:#0284C7;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:12px 26px;border-radius:10px;">
            Open Daily Task
          </a>
        </td>
      </tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Your Daily Task Reminder</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F4F9FF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Plus Jakarta Sans',Helvetica,Arial,sans-serif;color:#1E3A5F;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F4F9FF;padding:28px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #C8E0F8;border-radius:16px;overflow:hidden;">
            <!-- Header -->
            <tr>
              <td style="padding:22px 26px 18px;border-bottom:1px solid #E3EFFB;background-color:#FFFFFF;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td style="width:28px;height:28px;background-color:#F0F9FF;border:1px solid #BAE6FD;border-radius:8px;text-align:center;vertical-align:middle;font-size:14px;font-weight:700;color:#0284C7;">
                      &#10003;
                    </td>
                    <td style="padding-left:10px;font-size:15px;font-weight:600;color:#1E3A5F;letter-spacing:-0.01em;">
                      Daily Task
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding:24px 26px 20px;">
                <h1 style="margin:0 0 8px;font-size:21px;font-weight:600;color:#1E3A5F;letter-spacing:-0.02em;">
                  Hey ${safeName},
                </h1>
                <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#4F6D8D;">
                  Here is a gentle check-in for the end of your day. You have
                  <strong style="color:#1E3A5F;">${totalPending} pending ${taskLabel}</strong>
                  waiting whenever you're ready.
                </p>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  ${sectionsHtml}
                  ${buttonHtml}
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:16px 26px 22px;background-color:#F7FBFF;border-top:1px solid #E3EFFB;text-align:center;">
                <p style="margin:0;font-size:12px;line-height:1.5;color:#6B89A8;">
                  <em>"Make things easy, just by writing them."</em><br />
                  You can turn these reminders off anytime from the bell icon in the Daily Task header.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildReminderText(
  name: string,
  groups: GroupedTasks,
  totalPending: number,
  appUrl: string
): string {
  const lines: string[] = [
    `Hey ${name},`,
    "",
    `Here is a gentle check-in for the end of your day. You have ${totalPending} pending ${
      totalPending === 1 ? "task" : "tasks"
    }:`,
    "",
  ];

  for (const section of QUADRANT_SECTIONS) {
    const items = groups[section.key];
    lines.push(`${section.heading} (${items.length})`);
    if (items.length === 0) {
      lines.push(`  - ${section.emptyText}`);
    } else {
      items.forEach((task, idx) => {
        lines.push(`  ${idx + 1}. ${task.title}`);
      });
    }
    lines.push("");
  }

  if (appUrl) {
    lines.push(`Open Daily Task: ${appUrl}`);
    lines.push("");
  }

  lines.push(
    "You can turn these reminders off anytime from the bell icon in the Daily Task header."
  );

  return lines.join("\n");
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed. Use POST." }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();
  const resendApiKey = Deno.env.get("RESEND_API_KEY")?.trim();
  const fromEmail = formatFromAddress(
    Deno.env.get("REMINDER_FROM_EMAIL") ?? "onboarding@resend.dev"
  );
  const appUrl =
    Deno.env.get("APP_URL")?.trim() ||
    Deno.env.get("SITE_URL")?.trim() ||
    "";

  if (!supabaseUrl || !serviceRoleKey || !resendApiKey) {
    return jsonResponse(
      {
        error:
          "Missing required environment variables (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY).",
      },
      500
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  // 1. Fetch all auth users (paginated) who have email reminders enabled
  const eligibleUsers = new Map<string, { email: string; name: string }>();
  let totalUsersChecked = 0;
  const usersPerPage = 1000;
  let userPage = 1;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page: userPage,
      perPage: usersPerPage,
    });

    if (error) {
      return jsonResponse(
        { error: `Failed to list users: ${error.message}` },
        500
      );
    }

    const users = data?.users ?? [];
    totalUsersChecked += users.length;

    for (const user of users) {
      const remindersEnabled = user.user_metadata?.email_reminders !== false;
      if (remindersEnabled && user.email) {
        const rawName =
          typeof user.user_metadata?.name === "string"
            ? user.user_metadata.name.trim()
            : "";
        eligibleUsers.set(user.id, {
          email: user.email,
          name: rawName || "there",
        });
      }
    }

    if (users.length < usersPerPage) break;
    userPage += 1;
  }

  if (eligibleUsers.size === 0) {
    return jsonResponse({
      totalUsersChecked,
      eligibleUsers: 0,
      usersWithIncompleteTasks: 0,
      emailsSent: 0,
      failedCount: 0,
      errors: [],
    });
  }

  // 2. Fetch all incomplete tasks (paginated) ordered by position
  const allTasks: TaskRow[] = [];
  const taskPageSize = 1000;
  let fromIndex = 0;

  while (true) {
    const { data, error } = await supabase
      .from("tasks")
      .select("id, user_id, title, quadrant, position")
      .eq("is_completed", false)
      .order("position", { ascending: true })
      .range(fromIndex, fromIndex + taskPageSize - 1);

    if (error) {
      return jsonResponse(
        { error: `Failed to fetch incomplete tasks: ${error.message}` },
        500
      );
    }

    const batch = (data ?? []) as TaskRow[];
    allTasks.push(...batch);

    if (batch.length < taskPageSize) break;
    fromIndex += taskPageSize;
  }

  // 3. Group incomplete tasks by eligible user and quadrant
  const tasksByUser = new Map<string, GroupedTasks>();

  for (const task of allTasks) {
    if (!eligibleUsers.has(task.user_id)) continue;

    let groups = tasksByUser.get(task.user_id);
    if (!groups) {
      groups = {
        most_important: [],
        less_important: [],
        can_skip: [],
      };
      tasksByUser.set(task.user_id, groups);
    }

    if (
      task.quadrant === "most_important" ||
      task.quadrant === "less_important" ||
      task.quadrant === "can_skip"
    ) {
      groups[task.quadrant].push(task);
    }
  }

  // 4. Send emails via Resend only to users with at least 1 incomplete task
  let emailsSent = 0;
  let usersWithIncompleteTasks = 0;
  const errors: ReminderError[] = [];

  for (const [userId, groups] of tasksByUser.entries()) {
    const totalPending =
      groups.most_important.length +
      groups.less_important.length +
      groups.can_skip.length;

    if (totalPending === 0) continue;

    const user = eligibleUsers.get(userId);
    if (!user) continue;

    // Gentle pacing to stay within Resend free tier rate limit (2 req/sec)
    if (usersWithIncompleteTasks > 0) {
      await delay(550);
    }
    usersWithIncompleteTasks += 1;

    const subject = `Hey ${user.name}, your daily tasks are pending for today!`;
    const html = buildReminderHtml(user.name, groups, totalPending, appUrl);
    const text = buildReminderText(user.name, groups, totalPending, appUrl);

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [user.email],
          subject,
          html,
          text,
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        errors.push({
          userId,
          email: user.email,
          error: `Resend API ${response.status}: ${errorBody}`,
        });
        continue;
      }

      emailsSent += 1;
    } catch (err) {
      errors.push({
        userId,
        email: user.email,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return jsonResponse({
    totalUsersChecked,
    eligibleUsers: eligibleUsers.size,
    usersWithIncompleteTasks,
    emailsSent,
    failedCount: errors.length,
    errors,
  });
});
